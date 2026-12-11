from django.db import transaction
from django.db.models import F

from sales.models import SalesOrder
from inventory.models import (
    Warehouse,
    WarehouseStock,
    StockMovement
)


class SalesFulfillmentService:

    @staticmethod
    @transaction.atomic
    def fulfill_sales_order(sales_order_id, warehouse_id):

        sales_order = SalesOrder.objects.select_for_update().get(
            id=sales_order_id
        )

        warehouse = Warehouse.objects.get(id=warehouse_id)

        # Validate company
        if sales_order.customer.company_id != warehouse.company_id:
            raise ValueError(
                "Warehouse and sales order must belong to the same company."
            )

        # Prevent duplicate dispatch
        if sales_order.status == "COMPLETED":
            raise ValueError(
                "This sales order has already been dispatched."
            )

        if sales_order.status == "CANCELLED":
            raise ValueError(
                "Cancelled sales orders cannot be dispatched."
            )

        items = list(
            sales_order.items.select_related("product").all()
        )

        if not items:
            raise ValueError("Sales order has no items.")

        for item in items:

            stock = WarehouseStock.objects.select_for_update().filter(
                product=item.product,
                warehouse=warehouse
            ).first()

            if not stock:
                raise ValueError(
                    f"No stock found for {item.product.name}."
                )

            if stock.quantity < item.quantity:
                raise ValueError(
                    f"Insufficient stock for {item.product.name}. "
                    f"Available: {stock.quantity}, "
                    f"Required: {item.quantity}."
                )

            stock.quantity = F("quantity") - item.quantity
            stock.save(update_fields=["quantity", "updated_at"])

            StockMovement.objects.create(
                product=item.product,
                warehouse=warehouse,
                movement_type="OUT",
                quantity=item.quantity,
                reference=f"SO-{sales_order.id}",
                notes="Sales order dispatched"
            )

        sales_order.status = "COMPLETED"
        sales_order.save(update_fields=["status"])

        return sales_order
