from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import PurchaseRecommendationView
from .views import (
    PurchaseOrderViewSet,
    PurchaseOrderItemViewSet
)

router = DefaultRouter()

router.register(
    "purchase-orders",
    PurchaseOrderViewSet,
    basename="purchase-order"
)

router.register(
    "purchase-order-items",
    PurchaseOrderItemViewSet,
    basename="purchase-order-item"
)
urlpatterns = [
    path(
        "purchase-recommendations/",
        PurchaseRecommendationView.as_view(),
        name="purchase-recommendations"
    ),
] + router.urls
# urlpatterns = router.urls
