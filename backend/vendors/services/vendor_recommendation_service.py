
from vendors.services.vendor_performance_service import (
    VendorPerformanceService,
)


class VendorRecommendationService:

    @staticmethod
    def get_recommendations(company_id):

        vendors = VendorPerformanceService.get_vendor_performance(
            company_id
        )

        recommendations = []

        for vendor in vendors:

            total_orders = vendor["total_purchase_orders"]
            received_orders = vendor["received_orders"]

            if total_orders > 0:
                completion_rate = round(
                    (received_orders / total_orders) * 100,
                    2
                )
            else:
                completion_rate = 0

            # Avoid recommending vendors with insufficient history.
            if total_orders == 0:
                recommendation = "INSUFFICIENT_HISTORY"

            elif total_orders < 3:
                recommendation = "LIMITED_HISTORY"

            elif completion_rate >= 80:
                recommendation = "RECOMMENDED"

            elif completion_rate >= 50:
                recommendation = "MODERATE"

            else:
                recommendation = "REVIEW_REQUIRED"

            recommendations.append({
                **vendor,
                "received_order_rate": completion_rate,
                "recommendation": recommendation
            })

        # Rank vendors using completion rate, order count,
        # and received purchase value.
        recommendations.sort(
            key=lambda item: (
                item["received_order_rate"],
                item["received_orders"],
                item["received_purchase_value"]
            ),
            reverse=True
        )

        for rank, vendor in enumerate(recommendations, start=1):
            vendor["rank"] = rank

        return recommendations
