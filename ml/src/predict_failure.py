"""Reusable inference module for Phase 6 machine failure prediction."""

import math
from typing import Any, Dict

import pandas as pd

from ml.preprocessing.prepare_data import FEATURE_COLUMNS, NUMERIC_FEATURES
from ml.src.model_utils import (
    DEFAULT_THRESHOLD,
    classify_risk_level,
    load_best_model_and_metadata,
)

VALID_TYPES = {"L", "M", "H"}


def validate_sensor_input(sensor_data: Dict[str, Any]) -> pd.DataFrame:
    """Validate and order sensor input fields into a single-row DataFrame."""
    if not isinstance(sensor_data, dict):
        raise ValueError("Sensor input must be a dictionary of feature values.")

    missing = [col for col in FEATURE_COLUMNS if col not in sensor_data]
    if missing:
        raise ValueError(f"Missing required sensor features: {missing}")

    machine_type = str(sensor_data["Type"]).strip().upper()
    if machine_type not in VALID_TYPES:
        raise ValueError(
            f"Invalid 'Type' value '{sensor_data['Type']}'. Expected one of {sorted(VALID_TYPES)}."
        )

    cleaned: Dict[str, Any] = {"Type": machine_type}
    for col in NUMERIC_FEATURES:
        raw_val = sensor_data[col]
        if raw_val is None or isinstance(raw_val, bool):
            raise ValueError(f"Feature '{col}' must be a valid number, got {raw_val!r}.")
        try:
            num_val = float(raw_val)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"Feature '{col}' must be numeric, got {raw_val!r}.") from exc

        if math.isnan(num_val) or math.isinf(num_val):
            raise ValueError(f"Feature '{col}' cannot be NaN or infinite.")
        if num_val < 0:
            raise ValueError(f"Feature '{col}' cannot be negative (got {num_val}).")
        cleaned[col] = num_val

    return pd.DataFrame([cleaned], columns=FEATURE_COLUMNS)


def predict_machine_failure(sensor_data: Dict[str, Any]) -> Dict[str, Any]:
    """Predict machine failure probability and risk tier using the saved best pipeline."""
    input_df = validate_sensor_input(sensor_data)
    pipeline, metadata = load_best_model_and_metadata()

    threshold = float(metadata.get("threshold", DEFAULT_THRESHOLD))
    model_name = str(metadata.get("best_model_name", "Best Failure Model"))

    prob = float(pipeline.predict_proba(input_df)[0, 1])
    prediction = int(prob >= threshold)
    risk_level = classify_risk_level(prob)

    return {
        "failure_prediction": prediction,
        "failure_probability": round(prob, 4),
        "risk_level": risk_level,
        "model_name": model_name,
        "threshold_used": threshold,
        "disclaimer": (
            "Model-based risk category trained on synthetic AI4I 2020 data; "
            "not a guaranteed failure prediction."
        ),
    }


if __name__ == "__main__":
    sample_input = {
        "Type": "L",
        "Air temperature [K]": 298.9,
        "Process temperature [K]": 309.1,
        "Rotational speed [rpm]": 1350,
        "Torque [Nm]": 58.2,
        "Tool wear [min]": 215,
    }
    print(predict_machine_failure(sample_input))
