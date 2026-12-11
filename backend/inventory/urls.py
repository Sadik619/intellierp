from rest_framework.routers import DefaultRouter

from .views import (
    ProductViewSet,
    WarehouseViewSet,
    WarehouseStockViewSet,
    StockMovementViewSet,
    InventoryDashboardView
)
from django.urls import path
from .views import InventoryDemandForecastView
router = DefaultRouter()

# router.register("products", ProductViewSet)
router.register(
    "products",
    ProductViewSet,
    basename="product"
)

router.register(
    "warehouses",
    WarehouseViewSet,
    basename="warehouse"
)

router.register(
    "warehouse-stocks",
    WarehouseStockViewSet,
    basename="warehouse-stock"
)

router.register(
    "stock-movements",
    StockMovementViewSet,
    basename="stock-movement"
)  

urlpatterns = [
    path(
        "inventory-dashboard/",
        InventoryDashboardView.as_view(),
        name="inventory-dashboard"
    ),
    path(
        "inventory-demand-forecast/",
        InventoryDemandForecastView.as_view(),
        name="inventory-demand-forecast"
    ),
] + router.urls
