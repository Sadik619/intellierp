from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from .models import Product
from .serializers import ProductSerializer
from .models import Warehouse
from .serializers import WarehouseSerializer
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.core.cache import cache
from users.models import Company
from .models import Product
from .services.inventory_demand_forecast_service import (
    InventoryDemandForecastService
)
from .services.cache_service import InventoryCacheService
from .services.low_stock_service import LowStockService
# from .services.receiving_service import PurchaseReceivingService
from django.db.models import Sum, F, DecimalField
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import (
    Product,
    Warehouse,
    WarehouseStock,
    StockMovement
)
from users.models import Company
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Product
from .serializers import ProductSerializer


# class ProductViewSet(viewsets.ModelViewSet):

#     serializer_class = ProductSerializer
#     permission_classes = [IsAuthenticated]

#     def get_queryset(self):
#         company = self.request.user.userprofile.company

#         return Product.objects.filter(
#             company=company
#         ).order_by("-id")

#     def perform_create(self, serializer):
#         company = self.request.user.userprofile.company
#         serializer.save(company=company)

from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from .models import StockMovement, WarehouseStock
from .serializers import (
    StockMovementSerializer,
    WarehouseStockSerializer
)

class ProductViewSet(viewsets.ModelViewSet):

    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        company = self.request.user.userprofile.company

        return Product.objects.filter(
            company=company
        ).order_by("-id")

    def list(self, request, *args, **kwargs):

        company_id = request.user.userprofile.company_id

        cached_data = InventoryCacheService.get_products(
            company_id
        )

        if cached_data is not None:
            print("PRODUCT CACHE HIT")
            return Response(cached_data)

        print("PRODUCT CACHE MISS")

        response = super().list(request, *args, **kwargs)

        InventoryCacheService.set_products(
            company_id,
            response.data
        )
        return response

    def perform_create(self, serializer):
        company = self.request.user.userprofile.company

        serializer.save(company=company)

        InventoryCacheService.invalidate_products(company.id)

    def perform_update(self, serializer):
        company_id = serializer.instance.company_id

        serializer.save()

        InventoryCacheService.invalidate_products(company_id)

    def perform_destroy(self, instance):
        company_id = instance.company_id

        instance.delete()

        InventoryCacheService.invalidate_products(company_id)

class WarehouseViewSet(viewsets.ModelViewSet):

    serializer_class = WarehouseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = getattr(self.request.user, "userprofile", None)

        if not profile or not profile.company:
            return Warehouse.objects.none()

        return Warehouse.objects.filter(
            company=profile.company
        ).order_by("-id")

    def perform_create(self, serializer):
        serializer.save(
            company=self.request.user.userprofile.company
        )


class WarehouseStockViewSet(viewsets.ReadOnlyModelViewSet):

    queryset = WarehouseStock.objects.select_related(
        "product", "warehouse"
    ).all().order_by("-id")

    serializer_class = WarehouseStockSerializer
    permission_classes = [AllowAny]
    @action(
    detail=False,
    methods=["get"],
    url_path="low-stock"
)
    def low_stock(self, request):

        data = LowStockService.get_low_stock()

        return Response({
            "count": len(data),
            "results": data
        })

class StockMovementViewSet(viewsets.ModelViewSet):

    queryset = StockMovement.objects.select_related(
        "product", "warehouse"
    ).all().order_by("-id")

    serializer_class = StockMovementSerializer
    permission_classes = [AllowAny]

    http_method_names = ["get", "post", "head", "options"]
class InventoryDashboardView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")

        if not company_id:
            return Response(
                {"error": "company_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company = Company.objects.get(id=company_id)

        except (Company.DoesNotExist, ValueError):
            return Response(
                {"error": "Invalid company ID."},
                status=status.HTTP_404_NOT_FOUND
            )

        products = Product.objects.filter(company=company)

        warehouses = Warehouse.objects.filter(company=company)

        stocks = WarehouseStock.objects.filter(
            product__company=company,
            warehouse__company=company
        )

        movements = StockMovement.objects.filter(
            product__company=company,
            warehouse__company=company
        )

        # Total stock quantity
        total_stock = stocks.aggregate(
            total=Sum("quantity")
        )["total"] or 0

        # Total inventory value
        inventory_value = stocks.aggregate(
            total=Sum(
                F("quantity") * F("product__price"),
                output_field=DecimalField(
                    max_digits=20,
                    decimal_places=2
                )
            )
        )["total"] or 0

        # Low stock count
        low_stock_count = stocks.filter(
            quantity__lte=F("reorder_level")
        ).count()

        # Recent stock movements
        recent_movements = movements.select_related(
            "product",
            "warehouse"
        ).order_by("-movement_date")[:5]

        movement_data = []

        for movement in recent_movements:

            movement_data.append({
                "id": movement.id,
                "product": movement.product.name,
                "warehouse": movement.warehouse.name,
                "movement_type": movement.movement_type,
                "quantity": movement.quantity,
                "reference": movement.reference,
                "movement_date": movement.movement_date
            })

        return Response({
            "company": company.name,

            "summary": {
                "total_products": products.count(),
                "total_warehouses": warehouses.count(),
                "total_stock_quantity": total_stock,
                "low_stock_count": low_stock_count,
                "total_inventory_value": inventory_value
            },

            "recent_movements": movement_data
        })


class InventoryDemandForecastView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")
        product_id = request.query_params.get("product_id")
        warehouse_id = request.query_params.get("warehouse_id")

        forecast_months = request.query_params.get(
            "forecast_months", 3
        )

        if not company_id or not product_id:
            return Response(
                {"error": "company_id and product_id are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company = Company.objects.get(id=company_id)

            product = Product.objects.get(
                id=product_id,
                company=company
            )

            forecast_months = int(forecast_months)

            if not 1 <= forecast_months <= 12:
                raise ValueError("forecast_months must be between 1 and 12.")

            if warehouse_id:
                warehouse_id = int(warehouse_id)

                from .models import Warehouse

                Warehouse.objects.get(
                    id=warehouse_id,
                    company=company
                )

            result = InventoryDemandForecastService.forecast_demand(
                company_id=company.id,
                product_id=product.id,
                warehouse_id=warehouse_id,
                forecast_months=forecast_months
            )

            return Response(result)

        except Company.DoesNotExist:
            return Response(
                {"error": "Company not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Product.DoesNotExist:
            return Response(
                {"error": "Product not found for this company."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
