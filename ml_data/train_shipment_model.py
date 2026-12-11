
import pandas as pd
import joblib

from pathlib import Path

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)


class ShipmentDelayModel:

    def __init__(self):
        self.base_dir = Path(__file__).resolve().parent

        self.dataset_path = (
            self.base_dir / "shipment_training_synthetic.csv"
        )

        self.model_path = (
            self.base_dir / "shipment_delay_model.pkl"
        )

        self.feature_columns = [
            "distance_km",
            "expected_delivery_days",
            "shipment_month",
            "shipment_weekday"
        ]

    def load_dataset(self):
        if not self.dataset_path.exists():
            raise FileNotFoundError(
                f"Dataset not found: {self.dataset_path}"
            )

        df = pd.read_csv(self.dataset_path)

        required_columns = (
            self.feature_columns
            + ["is_delayed"]
        )

        missing = set(required_columns) - set(df.columns)

        if missing:
            raise ValueError(
                f"Missing dataset columns: {missing}"
            )

        if df["is_delayed"].nunique() < 2:
            raise ValueError(
                "Dataset must contain both on-time and delayed records."
            )

        return df

    def train(self):

        df = self.load_dataset()

        # Input features
        X = df[self.feature_columns]

        # Target
        y = df["is_delayed"]

        # Split dataset: 80% training, 20% testing
        X_train, X_test, y_train, y_test = train_test_split(
            X,
            y,
            test_size=0.20,
            random_state=42,
            stratify=y
        )

        print("Training records:", len(X_train))
        print("Testing records:", len(X_test))

        # Create Random Forest model
        model = RandomForestClassifier(
            n_estimators=200,
            max_depth=6,
            min_samples_leaf=2,
            random_state=42,
            class_weight="balanced"
        )

        # Train the model
        model.fit(X_train, y_train)

        # Predict test records
        predictions = model.predict(X_test)

        # Evaluate model
        accuracy = accuracy_score(
            y_test,
            predictions
        )

        print("\nModel Accuracy:", round(accuracy * 100, 2), "%")

        print("\nClassification Report:")
        print(
            classification_report(
                y_test,
                predictions,
                labels=[0, 1],
                target_names=["On Time", "Delayed"],
                zero_division=0
            )
        )

        print("\nConfusion Matrix:")
        print(
            confusion_matrix(
                y_test,
                predictions,
                labels=[0, 1]
            )
        )

        # Save model and feature information
        joblib.dump(
            {
                "model": model,
                "features": self.feature_columns
            },
            self.model_path
        )

        print("\nModel saved successfully:")
        print(self.model_path)


if __name__ == "__main__":
    trainer = ShipmentDelayModel()
    trainer.train()
