"""Reusable inference script for Phase 7 Isolation Forest anomaly detection."""

import json
import math
from pathlib import Path
from typing import Any, Dict, List

import joblib
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ANOMALY_MODEL_DIR = PROJECT_ROOT / "ml" / "models" / "anomaly_detection"
ANOMALY_MODEL_PATH = ANOMALY_MODEL_DIR / "isolation_forest.joblib"
ANOMALY_METADATA_PATH = ANOMALY_MODEL_DIR / "metadata.json"

ANOMALY_FEATURES: List[str] = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]


def load_anomaly_model_and_metadata(
    model_path: Path = ANOMALY_MODEL_PATH,
    metadata_path: Path = ANOMALY_METADATA_PATH,
):
    """Load saved Isolation Forest pipeline and metadata."""
    if not model_path.exists():
        raise FileNotFoundError(
            f"Anomaly model not found at '{model_path}'. "
            "Run 'python -m ml.src.train_anomaly_model' first."
        )
    pipeline = joblib.load(model_path)
    metadata: Dict[str, Any] = {}
    if metadata_path.exists():
        with open(metadata_path, "r", encoding="utf-8") as fh:
            metadata = json.load(fh)
    return pipeline, metadata


def validate_anomaly_input(sensor_data: Dict[str, Any]) -> pd.DataFrame:
    """Validate required sensor features for anomaly detection."""
    if not isinstance(sensor_data, dict):
        raise ValueError("Sensor input must be a dictionary.")

    missing = [col for col in ANOMALY_FEATURES if col not in sensor_data]
    if missing:
        raise ValueError(f"Missing required sensor features: {missing}")

    cleaned: Dict[str, float] = {}
    for col in ANOMALY_FEATURES:
        raw_val = sensor_data[col]
        if raw_val is None or isinstance(raw_val, bool):
            raise ValueError(f"Feature '{col}' must be numeric, got {raw_val!r}.")
        try:
            num_val = float(raw_val)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"Feature '{col}' must be numeric, got {raw_val!r}.") from exc

        if math.isnan(num_val) or math.isinf(num_val):
            raise ValueError(f"Feature '{col}' cannot be NaN or infinite.")
        if num_val < 0:
            raise ValueError(f"Feature '{col}' cannot be negative (got {num_val}).")
        cleaned[col] = num_val

    return pd.DataFrame([cleaned], columns=ANOMALY_FEATURES)


def detect_sensor_anomaly(sensor_data: Dict[str, Any]) -> Dict[str, Any]:
    """Predict whether a sensor reading is Normal or Anomalous using Isolation Forest."""
    input_df = validate_anomaly_input(sensor_data)
    pipeline, metadata = load_anomaly_model_and_metadata()

    raw_pred = int(pipeline.predict(input_df)[0])
    score = float(pipeline.decision_function(input_df)[0])
    anomaly_detected = raw_pred == -1

    return {
        "anomaly_detected": anomaly_detected,
        "status": "Anomalous" if anomaly_detected else "Normal",
        "anomaly_score": round(score, 4),
        "score_interpretation": (
            "IsolationForest decision_function: values < 0 indicate Anomalous outliers; "
            "values >= 0 indicate Normal inliers."
        ),
        "model_name": metadata.get("model_name", "Isolation Forest"),
    }


if __name__ == "__main__":
    sample_anomalous = {
        "Air temperature [K]": 304.2,
        "Process temperature [K]": 313.8,
        "Rotational speed [rpm]": 1120,
        "Torque [Nm]": 72.5,
        "Tool wear [min]": 235,
    }
    print(detect_sensor_anomaly(sample_anomalous))
