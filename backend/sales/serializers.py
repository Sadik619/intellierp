import uuid

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from rest_framework import serializers

from inventory.models import Warehouse

from .models import (
    Customer,
    SalesOrder,
    SalesOrderItem,
    Shipment,
    ShipmentItem,
    ShipmentTracking,
)

from sales.services.order_fulfillment_service import (
    OrderFulfillmentService,
)
class CustomerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Customer
        fields = [
            "id",
            "company",
            "name",
            "email",
            "phone",
            "address",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "company",
            "created_at",
        ]

class SalesOrderSerializer(serializers.ModelSerializer):

    class Meta:
        model = SalesOrder

        fields = [
            "id",
            "customer",
            "order_date",
            "status",
            "total_amount",
        ]

        read_only_fields = ["id"]

from rest_framework import serializers
from .models import SalesOrderItem


class SalesOrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = SalesOrderItem

        fields = [
            "id",
            "sales_order",
            "product",
            "quantity",
            "unit_price",
            "subtotal",
        ]

        read_only_fields = [
            "id",
            "unit_price",
            "subtotal",
        ]

    def validate(self, attrs):
        sales_order = attrs.get(
            "sales_order",
            getattr(self.instance, "sales_order", None)
        )

        product = attrs.get(
            "product",
            getattr(self.instance, "product", None)
        )

        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", None)
        )

        if quantity is not None and quantity <= 0:
            raise serializers.ValidationError({
                "quantity": "Quantity must be greater than zero."
            })

        if (
            sales_order
            and product
            and sales_order.customer.company_id != product.company_id
        ):
            raise serializers.ValidationError(
                "The product and sales order must belong to the same company."
            )

        return attrs

    def create(self, validated_data):
        product = validated_data["product"]

        validated_data["unit_price"] = product.price

        return super().create(validated_data)

class ShipmentTrackingSerializer(serializers.ModelSerializer):

    class Meta:
        model = ShipmentTracking
        fields = [
            "id",
            "status",
            "location",
            "remarks",
            "updated_at",
        ]
        read_only_fields = fields

class ShipmentSerializer(serializers.ModelSerializer):

    tracking_history = ShipmentTrackingSerializer(
        many=True,
        read_only=True
    )

    tracking_location = serializers.CharField(
        required=False,
        write_only=True,
        allow_blank=True
    )

    tracking_remarks = serializers.CharField(
        required=False,
        write_only=True,
        allow_blank=True
    )
    STATUS_TRANSITIONS = {
    "BOOKED": ["CANCELLED"],
    "PICKED_UP": ["IN_TRANSIT", "CANCELLED"],
    "IN_TRANSIT": ["OUT_FOR_DELIVERY", "CANCELLED"],
    "OUT_FOR_DELIVERY": ["DELIVERED", "CANCELLED"],
    "DELIVERED": [],
    "CANCELLED": [],
}
    class Meta:
        model = Shipment
        fields = "__all__"

        read_only_fields = [
            "id",
            "tracking_number",
            "shipment_date",
            "created_at",
            "delivered_at",
        ]

    
    def validate(self, attrs):

        shipment = attrs.get(
            "shipment",
            getattr(self.instance, "shipment", None)
        )

        order_item = attrs.get(
            "sales_order_item",
            getattr(self.instance, "sales_order_item", None)
        )

        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", None)
        )

        # Prevent changing shipment after allocation
        if self.instance and "shipment" in attrs:
            if attrs["shipment"].id != self.instance.shipment_id:
                raise serializers.ValidationError({
                    "shipment": "You cannot change the shipment after allocation."
                })

        # Prevent changing sales order item after allocation
        if self.instance and "sales_order_item" in attrs:
            if (
                attrs["sales_order_item"].id
                != self.instance.sales_order_item_id
            ):
                raise serializers.ValidationError({
                    "sales_order_item":
                    "You cannot change the sales order item after allocation."
                })

        # Validate quantity
        if quantity is not None and quantity <= 0:
            raise serializers.ValidationError({
                "quantity": "Quantity must be greater than zero."
            })

        if not shipment or not order_item:
            return attrs

        # Validate order relationship
        if shipment.sales_order_id != order_item.sales_order_id:
            raise serializers.ValidationError({
                "sales_order_item":
                "Sales order item must belong to the shipment's sales order."
            })

        # Only BOOKED shipments can be modified
        if shipment.status != "BOOKED":
            raise serializers.ValidationError({
                "shipment":
                "Shipment items can only be modified while shipment is BOOKED."
            })

        # Calculate existing allocations
        allocated = ShipmentItem.objects.filter(
            sales_order_item=order_item
        )

        if self.instance:
            allocated = allocated.exclude(pk=self.instance.pk)

        already_allocated = (
            allocated.aggregate(total=Sum("quantity"))["total"] or 0
        )

        total_quantity = already_allocated + (quantity or 0)

        if total_quantity > order_item.quantity:
            raise serializers.ValidationError({
                "quantity": (
                    f"Ordered quantity: {order_item.quantity}. "
                    f"Already allocated: {already_allocated}. "
                    f"Maximum available: "
                    f"{order_item.quantity - already_allocated}."
                )
            })

        return attrs


    @transaction.atomic
    def create(self, validated_data):
        location = validated_data.pop("tracking_location", "")
        remarks = validated_data.pop(
            "tracking_remarks",
            "Shipment booked successfully."
        )

        # Lock the sales order to prevent concurrent allocations.
        sales_order = SalesOrder.objects.select_for_update().get(
            pk=validated_data["sales_order"].pk
        )

        # Only confirmed or partially fulfilled orders can be shipped.
        if sales_order.status not in ["CONFIRMED", "PARTIALLY_FULFILLED"]:
            raise serializers.ValidationError({
                "sales_order": (
                    "Only confirmed or partially fulfilled sales orders "
                    "can be shipped."
                )
            })

        order_items = list(
            SalesOrderItem.objects.select_for_update().filter(
                sales_order=sales_order
            )
        )

        if not order_items:
            raise serializers.ValidationError({
                "sales_order": "This sales order has no products."
            })

        items_to_allocate = []

        for order_item in order_items:
            already_allocated = (
                ShipmentItem.objects.filter(
                    sales_order_item=order_item
                )
                .exclude(shipment__status="CANCELLED")
                .aggregate(total=Sum("quantity"))["total"] or 0
            )

            remaining_quantity = order_item.quantity - already_allocated

            if remaining_quantity > 0:
                items_to_allocate.append(
                    ShipmentItem(
                        sales_order_item=order_item,
                        quantity=remaining_quantity
                    )
                )

        if not items_to_allocate:
            raise serializers.ValidationError({
                "sales_order": (
                    "All items in this sales order have already been allocated "
                    "to shipments."
                )
            })

        validated_data["sales_order"] = sales_order
        validated_data["tracking_number"] = (
            "INT" + uuid.uuid4().hex[:12].upper()
        )

        # Create shipment.
        shipment = super().create(validated_data)

        # Automatically allocate the remaining order quantities.
        for item in items_to_allocate:
            item.shipment = shipment

        ShipmentItem.objects.bulk_create(items_to_allocate)

        # Create initial tracking event.
        ShipmentTracking.objects.create(
            shipment=shipment,
            status=shipment.status,
            location=location or shipment.origin,
            remarks=remarks
        )

        return shipment

    @transaction.atomic
    def update(self, instance, validated_data):

        location = validated_data.pop(
            "tracking_location", ""
        )

        remarks = validated_data.pop(
            "tracking_remarks", ""
        )

        old_status = instance.status
        new_status = validated_data.get("status", old_status)

        if new_status == "DELIVERED" and old_status != "DELIVERED":
            validated_data["delivered_at"] = timezone.now()

        shipment = super().update(instance, validated_data)

        if new_status != old_status:
            ShipmentTracking.objects.create(
                shipment=shipment,
                status=new_status,
                location=location,
                remarks=remarks or f"Shipment status changed to {new_status}."
            )
            # Recalculate sales order fulfillment
            OrderFulfillmentService.update_order_status(
            shipment.sales_order_id
        )

        return shipment

class ShipmentItemSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="sales_order_item.product.name",
        read_only=True
    )

    class Meta:
        model = ShipmentItem

        fields = [
            "id",
            "shipment",
            "sales_order_item",
            "product_name",
            "quantity",
        ]

        read_only_fields = ["id", "product_name"]

    def validate(self, attrs):
        shipment = attrs.get(
            "shipment",
            getattr(self.instance, "shipment", None)
        )

        order_item = attrs.get(
            "sales_order_item",
            getattr(self.instance, "sales_order_item", None)
        )

        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", None)
        )

        if not shipment or not order_item:
            raise serializers.ValidationError(
                "Shipment and sales order item are required."
            )

        if quantity is None or quantity <= 0:
            raise serializers.ValidationError({
                "quantity": "Quantity must be greater than zero."
            })

        if self.instance:
            if (
                "shipment" in attrs
                and attrs["shipment"].id != self.instance.shipment_id
            ):
                raise serializers.ValidationError({
                    "shipment": "You cannot change the shipment after allocation."
                })

            if (
                "sales_order_item" in attrs
                and attrs["sales_order_item"].id
                != self.instance.sales_order_item_id
            ):
                raise serializers.ValidationError({
                    "sales_order_item": (
                        "You cannot change the sales order item after allocation."
                    )
                })

        if shipment.status != "BOOKED":
            raise serializers.ValidationError({
                "shipment": (
                    "Shipment items can only be modified while shipment is BOOKED."
                )
            })

        if shipment.sales_order_id != order_item.sales_order_id:
            raise serializers.ValidationError({
                "sales_order_item": (
                    "Sales order item must belong to the shipment's sales order."
                )
            })

        allocated = ShipmentItem.objects.filter(
            sales_order_item=order_item
        ).exclude(
            shipment__status="CANCELLED"
        )

        if self.instance:
            allocated = allocated.exclude(pk=self.instance.pk)

        already_allocated = (
            allocated.aggregate(total=Sum("quantity"))["total"] or 0
        )

        if already_allocated + quantity > order_item.quantity:
            raise serializers.ValidationError({
                "quantity": (
                    f"Ordered quantity: {order_item.quantity}. "
                    f"Already allocated: {already_allocated}. "
                    f"Maximum available: "
                    f"{order_item.quantity - already_allocated}."
                )
            })

        return attrs