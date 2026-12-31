
from django.shortcuts import get_object_or_404

from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import (
    Customer,
    SalesOrder,
    SalesOrderItem,
    Shipment,
    ShipmentItem,
)

from .serializers import (
    CustomerSerializer,
    SalesOrderSerializer,
    SalesOrderItemSerializer,
    ShipmentSerializer,
    ShipmentItemSerializer,
)
from users.permissions import (
    IsEmployeeOrAdmin,
    IsAdminOrReadOnly,
)
from inventory.models import Warehouse
from users.permissions import RolePermission
from .services.fulfillment_service import SalesFulfillmentService
from .services.sales_forecasting_service import SalesForecastingService
from .services.forecast_evaluation_service import ForecastEvaluationService
from .services.sales_dashboard_service import SalesDashboardService
from .services.shipment_dispatch_service import ShipmentDispatchService
from .services.shipment_dashboard_service import ShipmentDashboardService
from .services.shipment_analytics_service import ShipmentAnalyticsService
from .services.shipment_ai_service import ShipmentAIService


# ==========================================================
# CUSTOMER MANAGEMENT
# ==========================================================

class CustomerViewSet(viewsets.ModelViewSet):

    serializer_class = CustomerSerializer
    permission_classes = [
        RolePermission
    ]

    def get_queryset(self):
        company = self.request.user.userprofile.company

        return Customer.objects.filter(
            company=company
        ).select_related(
            "company"
        ).order_by("-id")

    def perform_create(self, serializer):
        company = self.request.user.userprofile.company

        serializer.save(company=company)


# ==========================================================
# SALES ORDER MANAGEMENT
# ==========================================================

class SalesOrderViewSet(viewsets.ModelViewSet):

    serializer_class = SalesOrderSerializer
    permission_classes = [RolePermission]
    role_action_map = {
        "confirm": "confirm",
        "fulfill": "fulfill",
    }

    def get_queryset(self):
        company = self.request.user.userprofile.company

        return SalesOrder.objects.filter(
            customer__company=company
        ).select_related(
            "customer",
            "customer__company"
        ).order_by("-id")

    def perform_create(self, serializer):

        company = self.request.user.userprofile.company
        customer = serializer.validated_data["customer"]

        if customer.company_id != company.id:
            raise serializers.ValidationError(
                "You cannot create an order for another company's customer."
            )

        serializer.save()

    def perform_update(self, serializer):

        company = self.request.user.userprofile.company

        customer = serializer.validated_data.get(
            "customer",
            serializer.instance.customer
        )

        if customer.company_id != company.id:
            raise serializers.ValidationError(
                "You cannot assign an order to another company's customer."
            )

        serializer.save()

    @action(detail=True, methods=["post"], url_path="fulfill")
    def fulfill(self, request, pk=None):

        sales_order = self.get_object()
        warehouse_id = request.data.get("warehouse")

        if not warehouse_id:
            return Response(
                {"error": "Warehouse ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            warehouse = Warehouse.objects.get(
                id=warehouse_id,
                company=request.user.userprofile.company
            )

            fulfilled_order = SalesFulfillmentService.fulfill_sales_order(
                sales_order_id=sales_order.id,
                warehouse_id=warehouse.id
            )

            return Response({
                "message": "Sales order dispatched successfully.",
                "sales_order_id": fulfilled_order.id,
                "status": fulfilled_order.status
            })

        except Warehouse.DoesNotExist:
            return Response(
                {"error": "Warehouse not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except SalesOrder.DoesNotExist:
            return Response(
                {"error": "Sales order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )
    @action(detail=True, methods=["post"], url_path="confirm")
    def confirm(self, request, pk=None):
        sales_order = self.get_object()

        if sales_order.status != "PENDING":
            return Response(
                {
                    "error": (
                        "Only pending sales orders can be confirmed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not sales_order.items.exists():
            return Response(
                {"error": "Cannot confirm an order without items."},
                status=status.HTTP_400_BAD_REQUEST
            )

        sales_order.status = "CONFIRMED"
        sales_order.save(update_fields=["status"])

        return Response(
            {
                "message": "Sales order confirmed successfully.",
                "sales_order_id": sales_order.id,
                "status": sales_order.status
            },
            status=status.HTTP_200_OK
        )

# ==========================================================
# SALES ORDER ITEM MANAGEMENT
# ==========================================================

class SalesOrderItemViewSet(viewsets.ModelViewSet):

    serializer_class = SalesOrderItemSerializer
    permission_classes = [RolePermission]

    def get_queryset(self):
        company = self.request.user.userprofile.company

        return SalesOrderItem.objects.filter(
            sales_order__customer__company=company
        ).select_related(
            "sales_order",
            "product",
            "sales_order__customer"
        ).order_by("-id")

    def perform_create(self, serializer):

        company = self.request.user.userprofile.company

        sales_order = serializer.validated_data["sales_order"]
        product = serializer.validated_data["product"]

        if sales_order.customer.company_id != company.id:
            raise serializers.ValidationError(
                "This sales order does not belong to your company."
            )

        if product.company_id != company.id:
            raise serializers.ValidationError(
                "This product does not belong to your company."
            )

        serializer.save()

    def perform_update(self, serializer):

        company = self.request.user.userprofile.company

        sales_order = serializer.validated_data.get(
            "sales_order",
            serializer.instance.sales_order
        )

        product = serializer.validated_data.get(
            "product",
            serializer.instance.product
        )

        if sales_order.customer.company_id != company.id:
            raise serializers.ValidationError(
                "This sales order does not belong to your company."
            )

        if product.company_id != company.id:
            raise serializers.ValidationError(
                "This product does not belong to your company."
            )

        serializer.save()


# ==========================================================
# SALES FORECASTING
# ==========================================================

class SalesForecastView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"
    def get(self, request):

        company = request.user.userprofile.company

        forecast_months = request.query_params.get(
            "forecast_months", 3
        )

        try:
            forecast_months = int(forecast_months)

            if not 1 <= forecast_months <= 12:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {
                    "error": (
                        "forecast_months must be between 1 and 12."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        result = SalesForecastingService.forecast_sales(
            company_id=company.id,
            forecast_months=forecast_months
        )

        return Response({
            "company": company.name,
            "sales_forecasting": result
        })


# ==========================================================
# SALES FORECAST EVALUATION
# ==========================================================

class SalesForecastEvaluationView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"

    def get(self, request):

        company = request.user.userprofile.company

        result = ForecastEvaluationService.evaluate(
            company_id=company.id
        )

        return Response({
            "company": company.name,
            "evaluation": result
        })


# ==========================================================
# SALES DASHBOARD
# ==========================================================

class SalesDashboardView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"

    def get(self, request):

        company = request.user.userprofile.company

        forecast_months = request.query_params.get(
            "forecast_months", 3
        )

        try:
            forecast_months = int(forecast_months)

            if not 1 <= forecast_months <= 12:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {
                    "error": (
                        "forecast_months must be between 1 and 12."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        result = SalesDashboardService.get_dashboard(
            company_id=company.id,
            forecast_months=forecast_months
        )

        return Response({
            "company": company.name,
            "dashboard": result
        })


# ==========================================================
# SHIPMENT MANAGEMENT
# ==========================================================

class ShipmentViewSet(viewsets.ModelViewSet):

    serializer_class = ShipmentSerializer
    permission_classes = [
        RolePermission
    ]

    def get_queryset(self):

        company = self.request.user.userprofile.company

        return Shipment.objects.filter(
            warehouse__company=company,
            sales_order__customer__company=company
        ).select_related(
            "sales_order",
            "sales_order__customer",
            "warehouse"
        ).prefetch_related(
            "tracking_history"
        ).order_by("-id")

    def perform_create(self, serializer):

        company = self.request.user.userprofile.company

        sales_order = serializer.validated_data["sales_order"]
        warehouse = serializer.validated_data["warehouse"]

        if sales_order.customer.company_id != company.id:
            raise serializers.ValidationError(
                "Sales order does not belong to your company."
            )

        if warehouse.company_id != company.id:
            raise serializers.ValidationError(
                "Warehouse does not belong to your company."
            )

        serializer.save()


# ==========================================================
# SHIPMENT TRACKING
# ==========================================================

class ShipmentTrackingView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"
    def get(self, request, tracking_number):

        shipment = get_object_or_404(
            Shipment.objects.filter(
                warehouse__company=request.user.userprofile.company
            ).prefetch_related(
                "tracking_history"
            ),
            tracking_number=tracking_number
        )

        serializer = ShipmentSerializer(shipment)

        return Response(serializer.data)


# ==========================================================
# SHIPMENT ITEM MANAGEMENT
# ==========================================================

class ShipmentItemViewSet(viewsets.ModelViewSet):

    serializer_class = ShipmentItemSerializer
    permission_classes = [RolePermission]

    def get_queryset(self):

        company = self.request.user.userprofile.company

        return ShipmentItem.objects.filter(
            shipment__warehouse__company=company,
            shipment__sales_order__customer__company=company
        ).select_related(
            "shipment",
            "sales_order_item",
            "sales_order_item__product"
        ).order_by("-id")

    def perform_create(self, serializer):

        company = self.request.user.userprofile.company

        shipment = serializer.validated_data["shipment"]
        order_item = serializer.validated_data["sales_order_item"]

        if shipment.warehouse.company_id != company.id:
            raise serializers.ValidationError(
                "Shipment does not belong to your company."
            )

        if order_item.sales_order.customer.company_id != company.id:
            raise serializers.ValidationError(
                "Sales order item does not belong to your company."
            )

        if shipment.sales_order_id != order_item.sales_order_id:
            raise serializers.ValidationError(
                "Sales order item must belong to the shipment's sales order."
            )

        serializer.save()


# ==========================================================
# SHIPMENT DISPATCH
# ==========================================================

class ShipmentDispatchView(APIView):

    permission_classes = [RolePermission]
    role_action = "dispatch"

    def post(self, request, shipment_id):

        shipment = get_object_or_404(
            Shipment.objects.filter(
                warehouse__company=request.user.userprofile.company
            ),
            id=shipment_id
        )

        try:
            shipment = ShipmentDispatchService.dispatch_shipment(
                shipment.id
            )

            return Response(
                {
                    "message": "Shipment dispatched successfully.",
                    "shipment_id": shipment.id,
                    "tracking_number": shipment.tracking_number,
                    "status": shipment.status
                },
                status=status.HTTP_200_OK
            )

        except Shipment.DoesNotExist:
            return Response(
                {"error": "Shipment not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )


# ==========================================================
# SHIPMENT DASHBOARD
# ==========================================================

class ShipmentDashboardView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"

    def get(self, request):

        company = request.user.userprofile.company

        dashboard = ShipmentDashboardService.get_dashboard(
            company.id
        )

        return Response(
            dashboard,
            status=status.HTTP_200_OK
        )


# ==========================================================
# SHIPMENT ANALYTICS
# ==========================================================

class ShipmentAnalyticsView(APIView):

    permission_classes = [RolePermission]
    role_action = "read"

    def get(self, request):

        company = request.user.userprofile.company
        year = request.query_params.get("year")

        if not year:
            return Response(
                {"error": "year is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            year = int(year)

            if year < 2000 or year > 2100:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {
                    "error": (
                        "Provide a valid year between 2000 and 2100."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        analytics = ShipmentAnalyticsService.get_monthly_analytics(
            company_id=company.id,
            year=year
        )

        return Response(
            {
                "company_id": company.id,
                "year": year,
                "monthly_analytics": analytics
            },
            status=status.HTTP_200_OK
        )


# ==========================================================
# SHIPMENT AI DELAY PREDICTION
# ==========================================================

class ShipmentDelayPredictionView(APIView):

    permission_classes = [RolePermission]

    def get(self, request, shipment_id):

        shipment = get_object_or_404(
            Shipment.objects.filter(
                warehouse__company=request.user.userprofile.company
            ),
            id=shipment_id
        )

        if shipment.status in ["DELIVERED", "CANCELLED"]:
            return Response(
                {
                    "error": (
                        "Prediction is only available for active shipments."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            prediction = ShipmentAIService.predict_delay(
                shipment
            )

            return Response(
                {
                    "shipment_id": shipment.id,
                    "tracking_number": shipment.tracking_number,
                    "ai_prediction": prediction
                },
                status=status.HTTP_200_OK
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except RuntimeError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )