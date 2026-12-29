from rest_framework import viewsets

from .models import Vendor
from .serializers import VendorSerializer
from django.db.models import Count, Sum, Q, Value, DecimalField
from django.db.models.functions import Coalesce

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import VendorProduct
from .serializers import VendorProductSerializer
from users.models import Company
from rest_framework import viewsets, serializers
from rest_framework.permissions import IsAuthenticated

from .services.vendor_recommendation_service import (
    VendorRecommendationService
)

from users.models import Company
from purchase.models import PurchaseOrder
from .models import Vendor
from vendors.services.vendor_recommendation_service import (
    VendorRecommendationService,
)
from rest_framework.permissions import IsAuthenticated
from users.permissions import (
    IsAdminOrReadOnly,
)

from users.permissions import RolePermission
class VendorViewSet(viewsets.ModelViewSet):

    serializer_class = VendorSerializer
    permission_classes = [
        RolePermission
    ]

    def get_queryset(self):
        profile = getattr(self.request.user, "userprofile", None)

        if not profile or not profile.company:
            return Vendor.objects.none()

        return Vendor.objects.filter(
            company=profile.company
        ).order_by("-id")

    def perform_create(self, serializer):
        serializer.save(
            company=self.request.user.userprofile.company
        )

from rest_framework.permissions import IsAuthenticated

class VendorIntelligenceView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):

        # company_id = request.query_params.get("company_id")
        profile = getattr(request.user, "userprofile", None)

        if not profile or not profile.company:
            return Response(
                {"error": "Company profile not found."},
                status=status.HTTP_403_FORBIDDEN
            )

        company = profile.company
        # if not company_id:
        #     return Response(
        #         {"error": "company_id is required."},
        #         status=status.HTTP_400_BAD_REQUEST
        #     )

        # try:
        #     company = Company.objects.get(id=company_id)

        # except (Company.DoesNotExist, ValueError):
        #     return Response(
        #         {"error": "Invalid company ID."},
        #         status=status.HTTP_404_NOT_FOUND
        #     )

        vendors = Vendor.objects.filter(
            company=company
        ).annotate(

            total_orders=Count("purchase_orders"),

            total_purchase_amount=Coalesce(
                Sum("purchase_orders__total_amount"),
                Value(0),
                output_field=DecimalField(
                    max_digits=16,
                    decimal_places=2
                )
            ),

            received_orders=Count(
                "purchase_orders",
                filter=Q(purchase_orders__status="RECEIVED")
            ),

            pending_orders=Count(
                "purchase_orders",
                filter=Q(purchase_orders__status="PENDING")
            ),

            cancelled_orders=Count(
                "purchase_orders",
                filter=Q(purchase_orders__status="CANCELLED")
            )

        ).order_by("-total_purchase_amount")

        results = []

        for vendor in vendors:

            results.append({
                "vendor_id": vendor.id,
                "vendor_name": vendor.name,
                "email": vendor.email,
                "phone": vendor.phone,
                "total_orders": vendor.total_orders,
                "total_purchase_amount": str(
                    vendor.total_purchase_amount
                ),
                "received_orders": vendor.received_orders,
                "pending_orders": vendor.pending_orders,
                "cancelled_orders": vendor.cancelled_orders
            })

        return Response({
            "company": company.name,
            "total_vendors": len(results),
            "vendors": results
        })
class VendorPurchaseHistoryView(APIView):

    def get(self, request, vendor_id):

        try:
            vendor = Vendor.objects.get(id=vendor_id)

        except Vendor.DoesNotExist:
            return Response(
                {"error": "Vendor not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        purchase_orders = PurchaseOrder.objects.filter(
            vendor=vendor,
            company=vendor.company
        ).order_by("-order_date")

        results = []

        for order in purchase_orders:

            results.append({
                "purchase_order_id": order.id,
                "order_date": order.order_date,
                "status": order.status,
                "total_amount": str(order.total_amount)
            })

        return Response({
            "vendor_id": vendor.id,
            "vendor_name": vendor.name,
            "total_orders": len(results),
            "purchase_history": results
        })

class VendorRecommendationView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")

        if not company_id:
            return Response(
                {"error": "company_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company_id = int(company_id)

            if company_id <= 0:
                raise ValueError

            recommendations = (
                VendorRecommendationService.get_recommendations(
                    company_id
                )
            )

            return Response(
                {
                    "company_id": company_id,
                    "total_vendors": len(recommendations),
                    "recommendations": recommendations
                },
                status=status.HTTP_200_OK
            )

        except ValueError:
            return Response(
                {"error": "company_id must be a positive integer."},
                status=status.HTTP_400_BAD_REQUEST
            )


class VendorProductViewSet(viewsets.ModelViewSet):

    serializer_class = VendorProductSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        profile = getattr(
            self.request.user,
            "userprofile",
            None
        )

        if not profile or not profile.company:
            return VendorProduct.objects.none()

        return (
            VendorProduct.objects
            .filter(vendor__company=profile.company)
            .select_related("vendor", "product")
            .order_by("-id")
        )

    def perform_create(self, serializer):

        profile = getattr(
            self.request.user,
            "userprofile",
            None
        )

        if not profile or not profile.company:
            raise serializers.ValidationError(
                "Your user profile has no associated company."
            )

        vendor = serializer.validated_data["vendor"]
        product = serializer.validated_data["product"]

        if vendor.company_id != profile.company_id:
            raise serializers.ValidationError(
                "You cannot select another company's vendor."
            )

        if product.company_id != profile.company_id:
            raise serializers.ValidationError(
                "You cannot select another company's product."
            )

        serializer.save()