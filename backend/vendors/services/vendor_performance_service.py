
from django.db.models import Count, Sum, Avg, Q
from django.db.models.functions import Coalesce
from django.db.models import DecimalField

from vendors.models import Vendor


class VendorPerformanceService:

    @staticmethod
    def get_vendor_performance(company_id):

        vendors = (
            Vendor.objects
            .filter(company_id=company_id)
            .annotate(
                total_purchase_orders=Count(
                    "purchase_orders",
                    distinct=True
                ),

                received_orders=Count(
                    "purchase_orders",
                    filter=Q(purchase_orders__status="RECEIVED"),
                    distinct=True
                ),

                pending_orders=Count(
                    "purchase_orders",
                    filter=Q(purchase_orders__status="PENDING"),
                    distinct=True
                ),

                confirmed_orders=Count(
                    "purchase_orders",
                    filter=Q(purchase_orders__status="CONFIRMED"),
                    distinct=True
                ),

                cancelled_orders=Count(
                    "purchase_orders",
                    filter=Q(purchase_orders__status="CANCELLED"),
                    distinct=True
                ),

                received_purchase_value=Coalesce(
                    Sum(
                        "purchase_orders__total_amount",
                        filter=Q(purchase_orders__status="RECEIVED")
                    ),
                    0,
                    output_field=DecimalField(
                        max_digits=14,
                        decimal_places=2
                    )
                ),

                average_received_order_value=Avg(
                    "purchase_orders__total_amount",
                    filter=Q(purchase_orders__status="RECEIVED")
                )
            )
            .order_by("-received_purchase_value")
        )

        results = []

        for vendor in vendors:
            results.append({
                "vendor_id": vendor.id,
                "vendor_name": vendor.name,
                "total_purchase_orders": vendor.total_purchase_orders,
                "received_orders": vendor.received_orders,
                "pending_orders": vendor.pending_orders,
                "confirmed_orders": vendor.confirmed_orders,
                "cancelled_orders": vendor.cancelled_orders,
                "received_purchase_value": (
                    float(vendor.received_purchase_value)
                ),
                "average_received_order_value": (
                    float(vendor.average_received_order_value)
                    if vendor.average_received_order_value is not None
                    else 0
                )
            })

        return results
