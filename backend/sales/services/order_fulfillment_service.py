
from django.db import transaction
from django.db.models import Sum

from sales.models import SalesOrder, ShipmentItem


class OrderFulfillmentService:

    @staticmethod
    @transaction.atomic
    def update_order_status(sales_order_id):

        # 1. Get and lock sales order
        try:
            sales_order = (
                SalesOrder.objects
                .select_for_update()
                .get(id=sales_order_id)
            )
        except SalesOrder.DoesNotExist:
            raise ValueError("Sales order not found.")

        # 2. Preserve cancelled status
        if sales_order.status == "CANCELLED":
            return sales_order

        # 3. Get all order items
        order_items = list(sales_order.items.all())

        if not order_items:
            return sales_order

        all_items_delivered = True
        has_dispatched_items = False

        # 4. Check each order item separately
        for order_item in order_items:

            # Calculate delivered quantity
            delivered_quantity = (
                ShipmentItem.objects.filter(
                    sales_order_item=order_item,
                    shipment__status="DELIVERED"
                ).aggregate(
                    total=Sum("quantity")
                )["total"] or 0
            )

            # Calculate dispatched quantity
            dispatched_quantity = (
                ShipmentItem.objects.filter(
                    sales_order_item=order_item,
                    shipment__status__in=[
                        "PICKED_UP",
                        "IN_TRANSIT",
                        "OUT_FOR_DELIVERY",
                        "DELIVERED",
                    ]
                ).aggregate(
                    total=Sum("quantity")
                )["total"] or 0
            )

            # Check whether any quantity has been dispatched
            if dispatched_quantity > 0:
                has_dispatched_items = True

            # Check whether this order item is fully delivered
            if delivered_quantity < order_item.quantity:
                all_items_delivered = False

        # 5. Determine sales order status
        if all_items_delivered:
            new_status = "COMPLETED"

        elif has_dispatched_items:
            new_status = "PARTIALLY_FULFILLED"

        else:
            # Preserve the existing order status
            return sales_order

        # 6. Save updated status
        if sales_order.status != new_status:
            sales_order.status = new_status
            sales_order.save(update_fields=["status"])

        return sales_order
