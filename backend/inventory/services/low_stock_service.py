from inventory.models import WarehouseStock
from django.db import models

class LowStockService:

    @staticmethod
    def get_low_stock():

        stocks = WarehouseStock.objects.select_related(
            "product",
            "warehouse"
        ).filter(
            quantity__lte=models.F("reorder_level")
        ).order_by("quantity")

        result = []

        for stock in stocks:

            reorder_quantity = max(
                stock.target_stock - stock.quantity,
                0
            )

            result.append({
                "product_id": stock.product.id,
                "product_name": stock.product.name,
                "sku": stock.product.sku,
                "warehouse_id": stock.warehouse.id,
                "warehouse_name": stock.warehouse.name,
                "available_quantity": stock.quantity,
                "reorder_level": stock.reorder_level,
                "target_stock": stock.target_stock,
                "suggested_reorder_quantity": reorder_quantity,
            })

        return result