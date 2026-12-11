
from itertools import product

from django.db import transaction
from django.db.models import F

from sales.models import Shipment, ShipmentItem, ShipmentTracking
from inventory.models import WarehouseStock, StockMovement
from sales.services.order_fulfillment_service import OrderFulfillmentService


class ShipmentDispatchService:

    @staticmethod
    @transaction.atomic
    def dispatch_shipment(shipment_id):

        # 1. Lock shipment to prevent concurrent dispatch
        try:
            shipment = (
                Shipment.objects
                .select_for_update()
                .select_related(
                    "sales_order__customer",
                    "warehouse"
                )
                .get(id=shipment_id)
            )
        except Shipment.DoesNotExist:
            raise ValueError("Shipment not found.")

        # 2. Validate shipment status
        if shipment.status != "BOOKED":
            raise ValueError(
                f"Cannot dispatch shipment with status {shipment.status}."
            )

        # 3. Prevent duplicate stock movements
        movement_reference = f"SHIP-{shipment.id}"

        if StockMovement.objects.filter(
            reference=movement_reference,
            movement_type="OUT"
        ).exists():
            raise ValueError(
                "Stock movement already exists for this shipment."
            )

        # 4. Get shipment items
        items = list(
            ShipmentItem.objects
            .filter(shipment=shipment)
            .select_related(
                "sales_order_item__product"
            )
        )

        if not items:
            raise ValueError(
                "Shipment has no allocated items."
            )

        # 5. Validate company ownership
        if (
            shipment.sales_order.customer.company_id
            != shipment.warehouse.company_id
        ):
            raise ValueError(
                "Shipment warehouse and sales order "
                "must belong to the same company."
            )

        # 6. Process each shipment item
        if not items:
            raise ValueError(
                "Shipment has no allocated items."
            )
        for item in items:

            product = item.sales_order_item.product
            required_quantity = item.quantity
            if product.company_id != shipment.warehouse.company_id:
                raise ValueError(
                    f"Product {product.name} does not belong to "
                    "the shipment's company."
                )
            if required_quantity <= 0:
                raise ValueError(
                    f"Invalid shipment quantity for {product.name}."
                )

            # Lock warehouse stock
            stock = (
                WarehouseStock.objects
                .select_for_update()
                .filter(
                    product=product,
                    warehouse=shipment.warehouse
                )
                .first()
            )

            if not stock:
                raise ValueError(
                    f"No warehouse stock found for {product.name}."
                )

            # 7. Deduct stock safely
            updated = WarehouseStock.objects.filter(
                id=stock.id,
                quantity__gte=required_quantity
            ).update(
                quantity=F("quantity") - required_quantity
            )

            if updated == 0:
                raise ValueError(
                    f"Insufficient stock for {product.name}. "
                    f"Available: {stock.quantity}, "
                    f"Required: {required_quantity}."
                )

            # 8. Create stock movement
            StockMovement.objects.create(
                product=product,
                warehouse=shipment.warehouse,
                movement_type="OUT",
                quantity=required_quantity,
                reference=movement_reference,
                notes=(
                    f"Shipment dispatched. "
                    f"Tracking: {shipment.tracking_number}"
                )
            )

        # 9. Update shipment status
        shipment.status = "PICKED_UP"
        shipment.save(
            update_fields=["status"]
        )

        # 10. Create tracking history
        ShipmentTracking.objects.create(
            shipment=shipment,
            status="PICKED_UP",
            location=shipment.origin,
            remarks=(
                "Shipment picked up and dispatched from warehouse."
            )
        )

        # 11. Update sales order fulfillment status
        OrderFulfillmentService.update_order_status(
            shipment.sales_order_id
        )

        return shipment
