
from sales.services.sales_forecasting_service import (
    SalesForecastingService
)


class SalesDashboardService:

    @staticmethod
    def get_dashboard(company_id, forecast_months=3):

        result = SalesForecastingService.forecast_sales(
    company_id=company_id,
    forecast_months=forecast_months
)

        if result.get("message") and not result.get("historical_sales"):
            return result

        historical = result.get("historical_sales", [])
        forecast = result.get("forecast", [])

        if not historical:
            return {
                "message": result.get(
                    "message",
                    "Historical sales data not available."
                ),
                "historical_months": result.get(
                    "historical_months", 0
                )
            }

        total_revenue = sum(
            item["actual_revenue"] for item in historical
        )

        average_revenue = total_revenue / len(historical)

        latest_month = historical[-1]
        latest_revenue = latest_month["actual_revenue"]

        growth_percentage = None

        if len(historical) >= 2:
            previous_revenue = historical[-2]["actual_revenue"]

            if previous_revenue != 0:
                growth_percentage = (
                    (latest_revenue - previous_revenue)
                    / previous_revenue
                ) * 100

        total_predicted_revenue = sum(
            item["predicted_revenue"] for item in forecast
        )

        selected_model = result.get("selected_model")

        model_comparison = result.get("model_comparison", {})
        model_metrics = model_comparison.get(selected_model, {}) if selected_model else {}

        return {
            "summary": {
                "total_historical_revenue": round(total_revenue, 2),
                "average_monthly_revenue": round(average_revenue, 2),
                "latest_month": latest_month["month"],
                "latest_month_revenue": round(latest_revenue, 2),
                "revenue_growth_percentage": (
                    round(growth_percentage, 2)
                    if growth_percentage is not None else None
                ),
                "total_predicted_revenue": round(
                    total_predicted_revenue, 2
                )
            },
            "selected_model": selected_model,
            "model_metrics": model_metrics,
            "historical_months": result.get("historical_months"),
            "forecast_message": result.get("message"),
            "historical_sales": historical,
            "forecast": forecast
        }
