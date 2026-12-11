from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    VendorProductViewSet,
    VendorPurchaseHistoryView,
    VendorViewSet,
    VendorIntelligenceView
)
from django.urls import path
from .views import VendorRecommendationView
router = DefaultRouter()

router.register(
    "vendors",
    VendorViewSet,
    basename="vendor"
)
router.register(
    "vendor-products",
    VendorProductViewSet,
    basename="vendor-product"
)
urlpatterns = [
    path(
        "vendors/intelligence/",
        VendorIntelligenceView.as_view(),
        name="vendor-intelligence"
    ),
    path(
    "vendors/<int:vendor_id>/purchase-history/",
    VendorPurchaseHistoryView.as_view(),
    name="vendor-purchase-history"
),
path(
        "vendor-recommendations/",
        VendorRecommendationView.as_view(),
        name="vendor-recommendations"
    ),
    path(
    "vendor-recommendation-insights/",
    VendorRecommendationView.as_view(),
    name="vendor-recommendation-insights"
),
] + router.urls
