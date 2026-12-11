from rest_framework import serializers

from .models import StockMovement, WarehouseStock
from .services.stock_service import StockService
from rest_framework import serializers
from .models import Product
from .models import Warehouse

class ProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product

        fields = [
            "id",
            "company",
            "name",
            "sku",
            "price",
            "quantity",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "company",
            "created_at",
        ]

class WarehouseSerializer(serializers.ModelSerializer):

    class Meta:
        model = Warehouse

        fields = [
            "id",
            "company",
            "name",
            "location",
        ]

        read_only_fields = [
            "id",
            "company",
        ]


class StockMovementSerializer(serializers.ModelSerializer):

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "product",
            "warehouse",
            "movement_type",
            "quantity",
            "reference",
            "notes",
            "movement_date",
        ]
        read_only_fields = ["id", "movement_date"]

    def validate(self, data):

        product = data["product"]
        warehouse = data["warehouse"]
        movement_type = data["movement_type"]
        quantity = data["quantity"]

        if product.company_id != warehouse.company_id:
            raise serializers.ValidationError(
                "Product and warehouse must belong to the same company."
            )

        if quantity == 0:
            raise serializers.ValidationError(
                "Quantity cannot be zero."
            )

        if movement_type in ["IN", "OUT"] and quantity < 0:
            raise serializers.ValidationError(
                "Stock IN and OUT quantities must be positive."
            )

        return data

    def create(self, validated_data):

        try:
            return StockService.create_movement(validated_data)

        except ValueError as error:
            raise serializers.ValidationError({
                "quantity": str(error)
            })

class WarehouseStockSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    warehouse_name = serializers.CharField(
        source="warehouse.name",
        read_only=True
    )

    class Meta:
        model = WarehouseStock

        fields = [
            "id",
            "product",
            "product_name",
            "warehouse",
            "warehouse_name",
            "quantity",
            "reorder_level",
            "target_stock",
            "updated_at",
        ]

        read_only_fields = ["id", "quantity", "updated_at"]