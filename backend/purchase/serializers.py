from rest_framework import serializers

from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseOrderSerializer(serializers.ModelSerializer):

    class Meta:
        model = PurchaseOrder
        fields = [
            "id",
            "company",
            "vendor",
            "order_date",
            "status",
            "total_amount",
            "created_at",
        ]

        read_only_fields = [
    "id",
    "company",
    "status",
    "total_amount",
    "created_at",
]

    def validate(self, attrs):

        request = self.context.get("request")
        profile = getattr(request.user, "userprofile", None) if request else None

        if not profile or not profile.company:
            raise serializers.ValidationError(
                "Your user profile does not have an associated company."
            )

        company = profile.company

        vendor = attrs.get(
            "vendor",
            self.instance.vendor if self.instance else None
        )

        if vendor and vendor.company_id != company.id:
            raise serializers.ValidationError({
                "vendor": "Vendor must belong to your company."
            })

        return attrs


class PurchaseOrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = PurchaseOrderItem

        fields = [
            "id",
            "purchase_order",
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

        order = attrs.get(
            "purchase_order",
            getattr(self.instance, "purchase_order", None)
        )

        if order and order.status != "PENDING":
            raise serializers.ValidationError(
                "Purchase order items can only be modified while the order is pending."
            )

        # Keep your existing validation below.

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
            self.instance
            and (
                order != self.instance.purchase_order
                or product != self.instance.product
            )
        ):
            raise serializers.ValidationError(
                "You cannot change the purchase order or product of an existing item."
            )

        if (
            order
            and product
            and order.company_id != product.company_id
        ):
            raise serializers.ValidationError(
                "Product and purchase order must belong to the same company."
            )

        return attrs

    def create(self, validated_data):
        product = validated_data["product"]
        validated_data["unit_price"] = product.price

        return super().create(validated_data)