
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

from inventory.models import StockMovement


class InventoryForecastEvaluationService:

    @staticmethod
    def evaluate_demand(company_id, product_id, warehouse_id=None):

        movements = StockMovement.objects.filter(
            product__company_id=company_id,
            product_id=product_id,
            movement_type="OUT"
        )

        if warehouse_id:
            movements = movements.filter(
                warehouse_id=warehouse_id
            )

        df = pd.DataFrame(
            list(movements.values("movement_date", "quantity"))
        )

        if df.empty:
            return {
                "message": "No stock movement data found."
            }

        df["movement_date"] = pd.to_datetime(df["movement_date"])

        monthly = (
            df.set_index("movement_date")
            .resample("MS")["quantity"]
            .sum()
        )

        monthly = monthly.asfreq("MS", fill_value=0)

        if len(monthly) < 6:
            return {
                "message": "At least 6 months of historical data required.",
                "historical_months": len(monthly)
            }

        data = pd.DataFrame({
            "demand": monthly.values
        })

        data["time_index"] = np.arange(len(data))

        months = monthly.index.month

        data["month_sin"] = np.sin(2 * np.pi * months / 12)
        data["month_cos"] = np.cos(2 * np.pi * months / 12)

        features = ["time_index", "month_sin", "month_cos"]

        X = data[features]
        y = data["demand"]

        split_index = int(len(data) * 0.8)

        X_train = X.iloc[:split_index]
        X_test = X.iloc[split_index:]

        y_train = y.iloc[:split_index]
        y_test = y.iloc[split_index:]

        if len(X_test) == 0:
            return {"message": "Not enough test data."}

        model = RandomForestRegressor(
            n_estimators=200,
            max_depth=5,
            min_samples_leaf=2,
            random_state=42
        )

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        mae = mean_absolute_error(y_test, predictions) # mean absolute error

        rmse = np.sqrt(
            mean_squared_error(y_test, predictions) # root mean squared error
        )

        actual = y_test.to_numpy()
        nonzero = actual != 0

        mape = None # mean absolute percentage error

        if nonzero.any():
            mape = np.mean(
                np.abs(
                    (actual[nonzero] - predictions[nonzero])
                    / actual[nonzero]
                )
            ) * 100

        return {
            "product_id": product_id,
            "historical_months": len(monthly),
            "training_months": len(X_train),
            "testing_months": len(X_test),
            "evaluation": {
                "mae": round(float(mae), 2),
                "rmse": round(float(rmse), 2),
                "mape_percentage": (
                    round(float(mape), 2)
                    if mape is not None else None
                )
            },
            "actual_vs_predicted": [
                {
                    "actual": round(float(actual_value), 2),
                    "predicted": round(float(predicted_value), 2)
                }
                for actual_value, predicted_value
                in zip(actual, predictions)
            ]
        }
