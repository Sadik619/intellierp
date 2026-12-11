
from django.db.models import Count, Q
from django.utils import timezone

from sales.models import Shipment


class ShipmentDashboardService:

    @staticmethod
    def get_dashboard(company_id):
        today = timezone.localdate()

        shipments = Shipment.objects.filter(
            sales_order__customer__company_id=company_id
        )

        summary = shipments.aggregate(
            total_shipments=Count("id"),

            booked_shipments=Count(
                "id",
                filter=Q(status="BOOKED")
            ),

            picked_up_shipments=Count(
                "id",
                filter=Q(status="PICKED_UP")
            ),

            in_transit_shipments=Count(
                "id",
                filter=Q(status="IN_TRANSIT")
            ),

            out_for_delivery_shipments=Count(
                "id",
                filter=Q(status="OUT_FOR_DELIVERY")
            ),

            delivered_shipments=Count(
                "id",
                filter=Q(status="DELIVERED")
            ),

            cancelled_shipments=Count(
                "id",
                filter=Q(status="CANCELLED")
            ),

            overdue_shipments=Count(
                "id",
                filter=(
                    Q(expected_delivery_date__lt=today)
                    & ~Q(status__in=["DELIVERED", "CANCELLED"])
                )
            ),
        )

        # Exclude cancelled shipments from the completion calculation.
        eligible_shipments = (
            summary["total_shipments"]
            - summary["cancelled_shipments"]
        )

        if eligible_shipments > 0:
            completion_percentage = round(
                (
                    summary["delivered_shipments"]
                    / eligible_shipments
                ) * 100,
                2
            )
        else:
            completion_percentage = 0

        summary["delivery_completion_percentage"] = (
            completion_percentage
        )

        return summary
