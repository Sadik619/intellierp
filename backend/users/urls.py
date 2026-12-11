
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import CompanyViewSet, CurrentUserAPIView, MicrosoftLoginAPIView

router = DefaultRouter()

router.register(
    r"companies",
    CompanyViewSet,
    basename="company"
)

urlpatterns = [
    path("auth/microsoft/", MicrosoftLoginAPIView.as_view(), name="microsoft-login"),
    path("", include(router.urls)),
    path("users/me/", CurrentUserAPIView.as_view(), name="current-user"),
    
]
