from django.db import transaction
from django.db.models import F

from inventory.models import WarehouseStock, StockMovement


class StockService:

    @staticmethod
    @transaction.atomic
    def create_movement(validated_data):

        product = validated_data["product"]
        warehouse = validated_data["warehouse"]
        movement_type = validated_data["movement_type"]
        quantity = validated_data["quantity"]

        stock, created = WarehouseStock.objects.get_or_create(
            product=product,
            warehouse=warehouse,
            defaults={"quantity": 0}
        )

        # Lock the stock row during the transaction
        stock = WarehouseStock.objects.select_for_update().get(
            pk=stock.pk
        )

        if movement_type == "IN":
            stock.quantity += quantity

        elif movement_type == "OUT":
            if stock.quantity < quantity:
                raise ValueError("Insufficient stock available.")

            stock.quantity -= quantity

        elif movement_type == "ADJUSTMENT":
            new_quantity = stock.quantity + quantity

            if new_quantity < 0:
                raise ValueError("Stock cannot become negative.")

            stock.quantity = new_quantity

        stock.save(update_fields=["quantity", "updated_at"])

        movement = StockMovement.objects.create(
            **validated_data
        )

        return movement