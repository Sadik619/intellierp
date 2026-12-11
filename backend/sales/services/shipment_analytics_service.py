
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth

from sales.models import Shipment


class ShipmentAnalyticsService:

    @staticmethod
    def get_monthly_analytics(company_id, year):
        shipments = Shipment.objects.filter(
            sales_order__customer__company_id=company_id,
            shipment_date__year=year
        )

        monthly_data = (
            shipments
            .annotate(month=TruncMonth("shipment_date"))
            .values("month")
            .annotate(
                total_shipments=Count("id"),

                delivered_shipments=Count(
                    "id",
                    filter=Q(status="DELIVERED")
                ),

                cancelled_shipments=Count(
                    "id",
                    filter=Q(status="CANCELLED")
                ),

                in_progress_shipments=Count(
                    "id",
                    filter=Q(
                        status__in=[
                            "BOOKED",
                            "PICKED_UP",
                            "IN_TRANSIT",
                            "OUT_FOR_DELIVERY"
                        ]
                    )
                )
            )
            .order_by("month")
        )

        results = []

        for data in monthly_data:
            eligible = (
                data["total_shipments"]
                - data["cancelled_shipments"]
            )

            if eligible > 0:
                completion = round(
                    data["delivered_shipments"] / eligible * 100,
                    2
                )
            else:
                completion = 0

            results.append({
                "month": data["month"].strftime("%Y-%m"),
                "total_shipments": data["total_shipments"],
                "delivered_shipments": data["delivered_shipments"],
                "cancelled_shipments": data["cancelled_shipments"],
                "in_progress_shipments": data["in_progress_shipments"],
                "delivery_completion_percentage": completion
            })

        return results
