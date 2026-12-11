import numpy as np
import pandas as pd

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

from sales.models import SalesOrder


class ForecastEvaluationService:

    @staticmethod
    def evaluate(company_id):

        orders = SalesOrder.objects.filter(
            customer__company_id=company_id,
            status="COMPLETED"
        ).values(
            "order_date",
            "total_amount"
        )

        df = pd.DataFrame(list(orders))

        if df.empty:
            return {"message": "No sales data available."}

        df["order_date"] = pd.to_datetime(df["order_date"])
        df["total_amount"] = pd.to_numeric(
            df["total_amount"], errors="coerce"
        )

        df = df.dropna(
            subset=["order_date", "total_amount"]
        )

        monthly_sales = (
            df.set_index("order_date")
            .resample("MS")["total_amount"]
            .sum()
        )

        if len(monthly_sales) < 12:
            return {
                "message": "At least 12 months are required."
            }

        data = pd.DataFrame({
            "revenue": monthly_sales.values
        })

        months = monthly_sales.index.month

        data["time_index"] = np.arange(len(data))
        data["month_sin"] = np.sin(2 * np.pi * months / 12)
        data["month_cos"] = np.cos(2 * np.pi * months / 12)

        features = [
            "time_index",
            "month_sin",
            "month_cos"
        ]

        # Chronological 80:20 split
        split_index = int(len(data) * 0.8)

        train = data.iloc[:split_index]
        test = data.iloc[split_index:]

        X_train = train[features]
        y_train = train["revenue"]

        X_test = test[features]
        y_test = test["revenue"]

        # Define models
        models = {
            "Linear Regression": LinearRegression(),

            "Random Forest": RandomForestRegressor(
                n_estimators=200,
                max_depth=5,
                min_samples_leaf=2,
                random_state=42
            )
        }

        comparison = {}

        for model_name, model in models.items():

            model.fit(X_train, y_train)

            predictions = model.predict(X_test)

            mae = mean_absolute_error(
                y_test, predictions
            )

            rmse = np.sqrt(
                mean_squared_error(y_test, predictions)
            )

            actual_values = y_test.to_numpy()

            nonzero = actual_values != 0

            if nonzero.any():
                mape = np.mean(
                    np.abs(
                        (
                            actual_values[nonzero]
                            - predictions[nonzero]
                        ) / actual_values[nonzero]
                    )
                ) * 100
            else:
                mape = None

            comparison[model_name] = {
                "mae": round(float(mae), 2),
                "rmse": round(float(rmse), 2),
                "mape_percentage": (
                    round(float(mape), 2)
                    if mape is not None else None
                ),
                "predictions": [
                    {
                        "month": date.strftime("%Y-%m"),
                        "actual_revenue": round(float(actual), 2),
                        "predicted_revenue": round(
                            max(float(predicted), 0), 2
                        )
                    }
                    for date, actual, predicted in zip(
                        monthly_sales.index[split_index:],
                        y_test,
                        predictions
                    )
                ]
            }

        # Select model with lowest MAE
        best_model = min(
            comparison,
            key=lambda name: comparison[name]["mae"]
        )

        return {
            "training_months": len(train),
            "testing_months": len(test),
            "model_comparison": comparison,
            "best_model_by_mae": best_model
        }