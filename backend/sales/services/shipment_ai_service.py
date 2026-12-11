
import os
import httpx

from django.utils import timezone


class ShipmentAIService:

    AI_API_URL = os.getenv(
        "AI_API_URL",
        "http://127.0.0.1:8001"
    )

    @classmethod
    def predict_delay(cls, shipment):

        if not shipment.distance_km:
            raise ValueError(
                "Shipment distance is required for AI prediction."
            )

        if not shipment.expected_delivery_date:
            raise ValueError(
                "Expected delivery date is required."
            )

        local_shipment_date = timezone.localtime(
            shipment.shipment_date
        ).date()

        expected_days = (
            shipment.expected_delivery_date
            - local_shipment_date
        ).days

        if expected_days <= 0:
            raise ValueError(
                "Expected delivery date must be after shipment date."
            )

        shipment_datetime = timezone.localtime(
            shipment.shipment_date
        )

        payload = {
            "distance_km": float(shipment.distance_km),
            "expected_delivery_days": expected_days,
            "shipment_month": shipment_datetime.month,
            "shipment_weekday": shipment_datetime.weekday()
        }

        try:
            response = httpx.post(
                f"{cls.AI_API_URL}/predict-shipment-delay/",
                json=payload,
                timeout=10.0
            )

            response.raise_for_status()

            return response.json()

        except httpx.TimeoutException:
            raise RuntimeError(
                "AI service request timed out."
            )

        except httpx.HTTPStatusError as error:
            raise RuntimeError(
                f"AI service returned HTTP "
                f"{error.response.status_code}."
            )

        except httpx.RequestError:
            raise RuntimeError(
                "Unable to connect to the AI service."
            )
