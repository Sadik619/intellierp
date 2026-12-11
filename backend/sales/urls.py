
from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import ShipmentItemViewSet
from .views import (
    CustomerViewSet,
    SalesDashboardView,
    SalesForecastEvaluationView,
    SalesForecastView,
    SalesOrderViewSet,
    SalesOrderItemViewSet,
    ShipmentViewSet,
    ShipmentTrackingView,
)
from django.urls import include, path
from .views import ShipmentDispatchView
from .views import ShipmentAnalyticsView
from .views import ShipmentDelayPredictionView
router = DefaultRouter()
from .views import ShipmentDashboardView    
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    CustomerViewSet,
    SalesOrderViewSet,
    SalesOrderItemViewSet,
    ShipmentViewSet,
    ShipmentItemViewSet,
    ShipmentDelayPredictionView,
    ShipmentDispatchView,
    ShipmentDashboardView,
    ShipmentAnalyticsView,
    ShipmentTrackingView,
)
router.register(
    "customers",
    CustomerViewSet,
    basename="customer"
)

router.register(
    "sales-orders",
    SalesOrderViewSet,
    basename="sales-order"
)

router.register(
    "sales-order-items",
    SalesOrderItemViewSet,
    basename="sales-order-item"
)

router.register(
    "shipments",
    ShipmentViewSet,
    basename="shipment"
)
router.register(
    "shipment-items",
    ShipmentItemViewSet,
    basename="shipment-item"
)

urlpatterns = [
    path(
        "sales-forecast/",
        SalesForecastView.as_view(),
        name="sales-forecast"
    ),
    path(
        "sales-forecast-evaluation/",
        SalesForecastEvaluationView.as_view(),
        name="sales-forecast-evaluation"
    ),
    path(
        "sales-dashboard/",
        SalesDashboardView.as_view(),
        name="sales-dashboard"
    ),
    path(
        "shipments/track/<str:tracking_number>/",
        ShipmentTrackingView.as_view(),
        name="shipment-tracking"
    ),  
    path(
        "shipments/<int:shipment_id>/dispatch/",
        ShipmentDispatchView.as_view(),
        name="shipment-dispatch"
    ),
    path(
    "shipment-dashboard/",
    ShipmentDashboardView.as_view(),
    name="shipment-dashboard"
),
path(
    "shipment-analytics/",
    ShipmentAnalyticsView.as_view(),
    name="shipment-analytics"
),
path(
    "shipments/<int:shipment_id>/delay-prediction/",
    ShipmentDelayPredictionView.as_view(),
    name="shipment-delay-prediction"
),

    # Shipment AI delay prediction
    path(
        "shipments/<int:shipment_id>/delay-prediction/",
        ShipmentDelayPredictionView.as_view(),
        name="shipment-delay-prediction"
    ),

    # Existing API routes
    path("", include(router.urls)),

    # Keep your other existing paths here

# path("leads/", include("sales.leads.urls")),
] + router.urls
