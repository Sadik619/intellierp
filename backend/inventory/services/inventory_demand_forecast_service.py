
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestRegressor

from inventory.models import StockMovement


class InventoryDemandForecastService:

    @staticmethod
    def forecast_demand(company_id, product_id, warehouse_id=None,
                        forecast_months=3):

        movements = StockMovement.objects.filter(
            product__company_id=company_id,
            movement_type="OUT"
        )

        movements = movements.filter(
            product_id=product_id
        )

        if warehouse_id is not None:
            movements = movements.filter(
                warehouse_id=warehouse_id
            )

        movements = movements.values(
            "movement_date",
            "quantity"
        )

        df = pd.DataFrame(list(movements))

        if df.empty:
            return {
                "message": "No historical stock dispatch data found.",
                "forecast": []
            }

        df["movement_date"] = pd.to_datetime(
            df["movement_date"]
        )

        monthly_demand = (
            df.set_index("movement_date")
            .resample("MS")["quantity"]
            .sum()
        )

        monthly_demand = monthly_demand.asfreq(
            "MS", fill_value=0
        )

        if len(monthly_demand) < 6:
            return {
                "message": "At least 6 months of historical data required.",
                "historical_months": len(monthly_demand),
                "forecast": []
            }

        data = pd.DataFrame({
            "demand": monthly_demand.values
        })

        data["time_index"] = np.arange(len(data))

        months = monthly_demand.index.month

        data["month_sin"] = np.sin(
            2 * np.pi * months / 12
        )

        data["month_cos"] = np.cos(
            2 * np.pi * months / 12
        )

        features = [
            "time_index",
            "month_sin",
            "month_cos"
        ]

        X = data[features]
        y = data["demand"]

        model = RandomForestRegressor(
            n_estimators=200,
            max_depth=5,
            min_samples_leaf=2,
            random_state=42
        )

        model.fit(X, y)

        future_dates = pd.date_range(
            start=monthly_demand.index[-1]
            + pd.offsets.MonthBegin(1),
            periods=forecast_months,
            freq="MS"
        )

        future_data = pd.DataFrame({
            "time_index": np.arange(
                len(data),
                len(data) + forecast_months
            ),
            "month_sin": np.sin(
                2 * np.pi * future_dates.month / 12
            ),
            "month_cos": np.cos(
                2 * np.pi * future_dates.month / 12
            )
        })

        predictions = model.predict(
            future_data[features]
        )

        forecast = []

        for date, prediction in zip(
            future_dates, predictions
        ):
            forecast.append({
                "month": date.strftime("%Y-%m"),
                "predicted_demand": max(
                    round(float(prediction)), 0
                )
            })

        return {
            "product_id": product_id,
            "warehouse_id": warehouse_id,
            "historical_months": len(monthly_demand),
            "forecast_months": forecast_months,
            "historical_demand": [
                {
                    "month": date.strftime("%Y-%m"),
                    "actual_demand": int(quantity)
                }
                for date, quantity in monthly_demand.items()
            ],
            "forecast": forecast
        }
