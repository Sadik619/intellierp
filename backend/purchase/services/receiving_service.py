from django.db import transaction
from django.db.models import F

from purchase.models import PurchaseOrder
from inventory.models import Warehouse, WarehouseStock, StockMovement


from django.db import transaction
from django.db.models import F

from purchase.models import PurchaseOrder
from inventory.models import Warehouse, WarehouseStock, StockMovement


class PurchaseReceivingService:

    @staticmethod
    @transaction.atomic
    def receive_purchase_order(purchase_order_id, warehouse_id):

        # Lock the purchase order to prevent simultaneous receiving.
        purchase_order = (
            PurchaseOrder.objects
            .select_for_update()
            .get(id=purchase_order_id)
        )

        warehouse = Warehouse.objects.get(id=warehouse_id)

        # 1. Validate company ownership.
        if purchase_order.company_id != warehouse.company_id:
            raise ValueError(
                "Warehouse and purchase order must belong to the same company."
            )

        # 2. Validate purchase order status.
        if purchase_order.status == "RECEIVED":
            raise ValueError(
                "This purchase order has already been received."
            )

        if purchase_order.status == "CANCELLED":
            raise ValueError(
                "Cancelled purchase orders cannot be received."
            )

        if purchase_order.status != "CONFIRMED":
            raise ValueError(
                "Only confirmed purchase orders can be received."
            )

        # 3. Get all purchase order items.
        items = list(
            purchase_order.items.select_related("product").all()
        )

        if not items:
            raise ValueError("Purchase order has no items.")

        # 4. Validate that all products belong to this company.
        for item in items:
            if item.product.company_id != purchase_order.company_id:
                raise ValueError(
                    f"Product '{item.product.name}' does not belong "
                    "to the purchase order company."
                )

        # 5. Update warehouse stock and create stock movements.
        for item in items:

            stock, created = WarehouseStock.objects.get_or_create(
                product=item.product,
                warehouse=warehouse,
                defaults={"quantity": 0}
            )

            # Lock the stock row before updating it.
            WarehouseStock.objects.select_for_update().get(
                pk=stock.pk
            )

            WarehouseStock.objects.filter(pk=stock.pk).update(
                quantity=F("quantity") + item.quantity
            )

            # 6. Record the stock movement.
            StockMovement.objects.create(
                product=item.product,
                warehouse=warehouse,
                movement_type="IN",
                quantity=item.quantity,
                reference=f"PO-{purchase_order.id}",
                notes="Purchase order received"
            )

        # 7. Mark the purchase order as received.
        purchase_order.status = "RECEIVED"
        purchase_order.save(update_fields=["status"])

        return purchase_order
