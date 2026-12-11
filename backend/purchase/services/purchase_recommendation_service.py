
from inventory.models import WarehouseStock, Product, Warehouse

from inventory.services.inventory_demand_forecast_service import (
    InventoryDemandForecastService
)


class PurchaseRecommendationService:

    @staticmethod
    def get_recommendation(
        company_id,
        product_id,
        warehouse_id,
        forecast_months=3
    ):

        # 1. Validate product and warehouse
        product = Product.objects.get(
            id=product_id,
            company_id=company_id
        )

        warehouse = Warehouse.objects.get(
            id=warehouse_id,
            company_id=company_id
        )

        # 2. Get current warehouse stock
        stock = WarehouseStock.objects.filter(
            product=product,
            warehouse=warehouse
        ).first()

        if stock is None:
            return {
                "message": "No stock record found for this product and warehouse.",
                "recommended_purchase_quantity": 0
            }

        # 3. Get AI demand forecast
        forecast_result = (
            InventoryDemandForecastService.forecast_demand(
                company_id=company_id,
                product_id=product_id,
                warehouse_id=warehouse_id,
                forecast_months=forecast_months
            )
        )

        if forecast_result.get("message"):
            return forecast_result

        forecast = forecast_result.get("forecast", [])

        if not forecast:
            return {
                "message": "Demand forecast is not available."
            }

        # 4. Calculate predicted demand
        predicted_demand = sum(
            item["predicted_demand"]
            for item in forecast
        )

        # 5. Calculate required stock
        safety_stock = stock.reorder_level

        required_stock = max(
            stock.target_stock,
            predicted_demand + safety_stock
        )

        # 6. Calculate purchase quantity
        purchase_quantity = max(
            required_stock - stock.quantity,
            0
        )

        # 7. Return recommendation
        return {
            "company_id": company_id,
            "product_id": product.id,
            "product_name": product.name,
            "warehouse_id": warehouse.id,
            "warehouse_name": warehouse.name,
            "current_stock": stock.quantity,
            "reorder_level": stock.reorder_level,
            "target_stock": stock.target_stock,
            "predicted_demand": predicted_demand,
            "safety_stock": safety_stock,
            "required_stock": required_stock,
            "recommended_purchase_quantity": purchase_quantity,
            "forecast": forecast
        }
