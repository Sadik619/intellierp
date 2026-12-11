
import numpy as np
import pandas as pd
from pathlib import Path


def generate_shipment_dataset():
    rng = np.random.default_rng(42)

    total_records = 300

    # Generate shipment information
    distance_km = rng.integers(30, 1201, total_records)

    shipment_month = rng.integers(1, 13, total_records)

    shipment_weekday = rng.integers(0, 7, total_records)

    # Expected delivery duration
    expected_delivery_days = (
        np.ceil(distance_km / 300)
        + rng.integers(0, 2, total_records)
    ).astype(int)

    expected_delivery_days = np.maximum(
        expected_delivery_days, 1
    )

    # Simulate actual delivery duration
    actual_delivery_days = (
        np.ceil(
            distance_km / 250
            + rng.normal(0, 0.8, total_records)
        )
    ).astype(int)

    actual_delivery_days = np.maximum(
        actual_delivery_days, 1
    )

    # 0 = On time, 1 = Delayed
    is_delayed = (
        actual_delivery_days > expected_delivery_days
    ).astype(int)

    dataset = pd.DataFrame({
        "distance_km": distance_km,
        "expected_delivery_days": expected_delivery_days,
        "shipment_month": shipment_month,
        "shipment_weekday": shipment_weekday,
        "actual_delivery_days": actual_delivery_days,
        "is_delayed": is_delayed,
        "record_source": "SYNTHETIC"
    })

    output_path = (
        Path(__file__).resolve().parent
        / "shipment_training_synthetic.csv"
    )

    dataset.to_csv(output_path, index=False)

    print("Shipment dataset generated successfully.")
    print("Total records:", len(dataset))
    print("\nDelay distribution:")
    print(dataset["is_delayed"].value_counts().sort_index())
    print("\nDataset preview:")
    print(dataset.head())
    print("\nSaved to:", output_path)


if __name__ == "__main__":
    generate_shipment_dataset()
