from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from purchase.models import PurchaseOrder, PurchaseOrderItem
from purchase.serializers import (
    PurchaseOrderSerializer,
    PurchaseOrderItemSerializer,
)
from purchase.services.receiving_service import PurchaseReceivingService
from purchase.services.purchase_recommendation_service import (
    PurchaseRecommendationService,
)

from inventory.models import Product, Warehouse
from inventory.models import WarehouseStock
from users.models import Company
class PurchaseOrderViewSet(viewsets.ModelViewSet):

    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = getattr(
            self.request.user,
            "userprofile",
            None
        )

        if not profile or not profile.company:
            return PurchaseOrder.objects.none()

        return PurchaseOrder.objects.filter(
            company=profile.company
        ).select_related(
            "company",
            "vendor"
        ).order_by("-id")

    def perform_create(self, serializer):
        serializer.save(
            company=self.request.user.userprofile.company
        )

    @action(detail=True, methods=["post"], url_path="confirm")
    @transaction.atomic
    def confirm(self, request, pk=None):

        purchase_order = get_object_or_404(
            self.get_queryset().select_for_update(),
            pk=pk
        )

        if purchase_order.status == "CONFIRMED":
            return Response(
                {"error": "This purchase order is already confirmed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if purchase_order.status in ["RECEIVED", "CANCELLED"]:
            return Response(
                {"error": "This purchase order cannot be confirmed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not purchase_order.items.exists():
            return Response(
                {"error": "Cannot confirm an empty purchase order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        purchase_order.status = "CONFIRMED"
        purchase_order.save(update_fields=["status"])

        return Response({
            "message": "Purchase order confirmed successfully.",
            "purchase_order_id": purchase_order.id,
            "status": purchase_order.status
        })
    
    @action(detail=True, methods=["post"], url_path="receive")
    def receive(self, request, pk=None):

        # get_object() uses the company-filtered get_queryset().
        purchase_order = self.get_object()

        warehouse_id = request.data.get("warehouse")

        if not warehouse_id:
            return Response(
                {"error": "Warehouse ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            received_order = PurchaseReceivingService.receive_purchase_order(
                purchase_order_id=purchase_order.id,
                warehouse_id=warehouse_id
            )

            return Response({
                "message": "Purchase order received successfully.",
                "purchase_order_id": received_order.id,
                "status": received_order.status
            })

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except (PurchaseOrder.DoesNotExist, Warehouse.DoesNotExist):
            return Response(
                {"error": "Purchase order or warehouse not found."},
                status=status.HTTP_404_NOT_FOUND
            )



class PurchaseOrderItemViewSet(viewsets.ModelViewSet):

    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = getattr(self.request.user, "userprofile", None)

        if not profile or not profile.company:
            return PurchaseOrderItem.objects.none()

        return (
            PurchaseOrderItem.objects
            .filter(purchase_order__company=profile.company)
            .select_related(
                "purchase_order",
                "product",
                "purchase_order__vendor"
            )
            .order_by("-id")
        )

class PurchaseRecommendationView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile = getattr(request.user, "userprofile", None)

        if not profile or not profile.company:
            return Response(
                {"error": "Company profile not found."},
                status=status.HTTP_403_FORBIDDEN
            )

        company = profile.company

        product_id = request.query_params.get("product_id")
        warehouse_id = request.query_params.get("warehouse_id")
        forecast_months = request.query_params.get(
            "forecast_months", 3
        )

        if not product_id or not warehouse_id:
            return Response(
                {"error": "product_id and warehouse_id are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            product = Product.objects.get(
                id=int(product_id),
                company=company
            )

            warehouse = Warehouse.objects.get(
                id=int(warehouse_id),
                company=company
            )

            result = PurchaseRecommendationService.get_recommendation(
                company_id=company.id,
                product_id=product.id,
                warehouse_id=warehouse.id,
                forecast_months=int(forecast_months)
            )

            return Response(result)

        except (Product.DoesNotExist, Warehouse.DoesNotExist):
            return Response(
                {"error": "Product or warehouse not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid input values."},
                status=status.HTTP_400_BAD_REQUEST
            )
