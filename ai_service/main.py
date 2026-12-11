
from pathlib import Path

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field


app = FastAPI(
    title="IntelliERP Shipment AI API",
    description="Shipment delay prediction using Random Forest",
    version="1.0.0"
)


# Locate the trained model in the project root.
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    BASE_DIR
    / "ml_data"
    / "shipment_delay_model.pkl"
)


class ShipmentPredictionRequest(BaseModel):

    distance_km: float = Field(gt=0, le=20000)

    expected_delivery_days: int = Field(gt=0, le=365)

    shipment_month: int = Field(ge=1, le=12)

    shipment_weekday: int = Field(ge=0, le=6)


class ShipmentPredictionResponse(BaseModel):

    prediction: str

    is_delayed: int

    delay_probability: float

    model_type: str

    data_warning: str


def load_model():

    if not MODEL_PATH.exists():
        raise HTTPException(
            status_code=503,
            detail=(
                "Trained model not found. "
                "Run the shipment model training script first."
            )
        )

    try:
        return joblib.load(MODEL_PATH)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to load model: {str(error)}"
        )


@app.get("/")
def home():

    return {
        "message": "Welcome to IntelliERP Shipment AI API",
        "model": "RandomForestClassifier",
        "status": "running"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_file_exists": MODEL_PATH.exists()
    }


@app.post(
    "/predict-shipment-delay/",
    response_model=ShipmentPredictionResponse
)
def predict_shipment_delay(
    request: ShipmentPredictionRequest
):

    bundle = load_model()

    model = bundle["model"]
    feature_columns = bundle["features"]

    input_data = pd.DataFrame(
        [[
            request.distance_km,
            request.expected_delivery_days,
            request.shipment_month,
            request.shipment_weekday
        ]],
        columns=[
            "distance_km",
            "expected_delivery_days",
            "shipment_month",
            "shipment_weekday"
        ]
    )

    # Keep the same feature order used during training.
    input_data = input_data[feature_columns]

    prediction = int(model.predict(input_data)[0])

    probabilities = model.predict_proba(input_data)[0]

    delayed_index = list(model.classes_).index(1)

    delay_probability = round(
        float(probabilities[delayed_index]) * 100,
        2
    )

    return {
        "prediction": (
            "Delayed" if prediction == 1 else "On Time"
        ),
        "is_delayed": prediction,
        "delay_probability": delay_probability,
        "model_type": "RandomForestClassifier",
        "data_warning": (
            "Demonstration model trained on synthetic data. "
            "Not validated for real-world logistics decisions."
        )
    }
