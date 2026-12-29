import numpy as np
import pandas as pd

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

from sales.models import SalesOrder


class SalesForecastingService:

    @staticmethod
    def get_models():

        return {
            "Linear Regression": LinearRegression(),

            "Random Forest": RandomForestRegressor(
                n_estimators=200,
                max_depth=5,
                min_samples_leaf=2,
                random_state=42
            )
        }

    @staticmethod
    def evaluate_model(model, X_train, y_train, X_test, y_test):

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        mae = mean_absolute_error(y_test, predictions)

        rmse = np.sqrt(
            mean_squared_error(y_test, predictions)
        )

        actual = y_test.to_numpy()
        nonzero = actual != 0

        if nonzero.any():
            mape = np.mean(
                np.abs(
                    (actual[nonzero] - predictions[nonzero])
                    / actual[nonzero]
                )
            ) * 100
        else:
            mape = None

        return {
            "mae": round(float(mae), 2),
            "rmse": round(float(rmse), 2),
            "mape_percentage": (
                round(float(mape), 2)
                if mape is not None else None
            )
        }

    @staticmethod
    def forecast_sales(company_id, forecast_months=3):

        # 1. Retrieve completed sales orders
        orders = SalesOrder.objects.filter(
            customer__company_id=company_id,
            status="COMPLETED"
        ).values(
            "order_date",
            "total_amount"
        )

        df = pd.DataFrame(list(orders))

        if df.empty:
            return {
                "message": "No completed sales orders found.",
                "forecast": []
            }

        df["order_date"] = pd.to_datetime(df["order_date"])

        df["total_amount"] = pd.to_numeric(
            df["total_amount"],
            errors="coerce"
        )

        df = df.dropna(
            subset=["order_date", "total_amount"]
        )

        # 2. Aggregate monthly revenue
        monthly_sales = (
            df.set_index("order_date")
            .resample("MS")["total_amount"]
            .sum()
        )

        monthly_sales = monthly_sales.asfreq(
            "MS",
            fill_value=0
        )
        if len(monthly_sales) < 12:

            historical = [
                {
                    "month": index.strftime("%Y-%m"),
                    "actual_revenue": float(amount)
                }
                for index, amount in monthly_sales.items()
            ]

            return {
                "message": "Insufficient historical data for forecasting.",
                "historical_months": len(monthly_sales),
                "historical_sales": historical,
                "forecast": [],
                "selected_model": None,
                "model_comparison": {}
            }


        # 3. Prepare machine learning features
        months = monthly_sales.index.month

        data = pd.DataFrame({
            "revenue": monthly_sales.values
        })

        data["time_index"] = np.arange(len(data))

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
        y = data["revenue"]

        # 4. Chronological 80:20 validation split
        split_index = int(len(data) * 0.8)

        X_train = X.iloc[:split_index]
        y_train = y.iloc[:split_index]

        X_test = X.iloc[split_index:]
        y_test = y.iloc[split_index:]

        # 5. Compare both models
        model_results = {}
        models = SalesForecastingService.get_models()

        for model_name, model in models.items():

            metrics = SalesForecastingService.evaluate_model(
                model,
                X_train,
                y_train,
                X_test,
                y_test
            )

            model_results[model_name] = metrics

        # 6. Select model with lowest validation MAE
        best_model_name = min(
            model_results,
            key=lambda name: model_results[name]["mae"]
        )

        # 7. Retrain selected model on all historical data
        best_model = SalesForecastingService.get_models()[
            best_model_name
        ]

        best_model.fit(X, y)

        # 8. Generate future dates
        future_dates = pd.date_range(
            start=monthly_sales.index[-1] + pd.offsets.MonthBegin(1),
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

        # 9. Predict future revenue
        predictions = best_model.predict(
            future_data[features]
        )

        forecast = []

        for date, prediction in zip(
            future_dates,
            predictions
        ):

            forecast.append({
                "month": date.strftime("%Y-%m"),
                "predicted_revenue": round(
                    max(float(prediction), 0), 2
                )
            })

        # 10. Historical sales response
        historical = []

        for date, revenue in monthly_sales.items():

            historical.append({
                "month": date.strftime("%Y-%m"),
                "actual_revenue": round(float(revenue), 2)
            })

        return {
            "historical_months": len(monthly_sales),
            "forecast_months": forecast_months,
            "selected_model": best_model_name,
            "model_comparison": model_results,
            "historical_sales": historical,
            "forecast": forecast
        }