"""Reusable RUL prediction script supporting LSTM and Random Forest Regressor."""

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd

from ml.src.train_rul_models import LSTM_RUL_DIR, RF_RUL_DIR


def predict_engine_rul(
    engine_id: int,
    readings: List[Dict[str, Any]],
    model_type: str = "LSTM",
) -> Dict[str, Any]:
    """Predict Remaining Useful Life (cycles) from chronological engine sensor readings."""
    if not readings:
        raise ValueError("At least one chronological sensor reading is required.")

    df = pd.DataFrame(readings)
    if "time_in_cycles" in df.columns:
        df = df.sort_values("time_in_cycles")

    if model_type.upper() == "LSTM":
        model_path = LSTM_RUL_DIR / "model.keras"
        scaler_path = LSTM_RUL_DIR / "scaler.joblib"
        meta_path = LSTM_RUL_DIR / "metadata.json"
        if not model_path.exists() or not scaler_path.exists() or not meta_path.exists():
            raise FileNotFoundError("Saved LSTM RUL artifacts not found. Run train_rul_models.py first.")

        import tensorflow as tf

        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
        feature_cols: List[str] = metadata["feature_columns"]
        seq_length: int = int(metadata["seq_length"])

        missing = [c for c in feature_cols if c not in df.columns]
        if missing:
            raise ValueError(f"Missing required C-MAPSS features for LSTM: {missing}")

        scaler = joblib.load(scaler_path)
        scaled_vals = scaler.transform(df[feature_cols]).astype(np.float32)
        if len(scaled_vals) < seq_length:
            pad_count = seq_length - len(scaled_vals)
            seq = np.vstack([np.repeat(scaled_vals[:1], pad_count, axis=0), scaled_vals])
        else:
            seq = scaled_vals[-seq_length:]

        model = tf.keras.models.load_model(model_path)
        pred_rul = float(np.clip(model.predict(seq[np.newaxis, ...], verbose=0)[0, 0], 0.0, None))
        return {
            "engine_id": int(engine_id),
            "predicted_rul_cycles": round(pred_rul, 2),
            "model_name": metadata.get("model_name", "LSTM"),
            "dataset": metadata.get("dataset", "NASA C-MAPSS FD001"),
        }

    if model_type.lower() in ("random_forest", "random forest", "rf"):
        model_path = RF_RUL_DIR / "model.joblib"
        meta_path = RF_RUL_DIR / "metadata.json"
        if not model_path.exists() or not meta_path.exists():
            raise FileNotFoundError("Saved Random Forest RUL artifacts not found. Run train_rul_models.py first.")

        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
        feature_cols = metadata["feature_columns"]
        missing = [c for c in feature_cols if c not in df.columns]
        if missing:
            raise ValueError(f"Missing required C-MAPSS features for Random Forest: {missing}")

        pipeline = joblib.load(model_path)
        latest_row = df[feature_cols].iloc[[-1]]
        pred_rul = float(np.clip(pipeline.predict(latest_row)[0], 0.0, None))
        return {
            "engine_id": int(engine_id),
            "predicted_rul_cycles": round(pred_rul, 2),
            "model_name": metadata.get("model_name", "Random Forest Regressor"),
            "dataset": metadata.get("dataset", "NASA C-MAPSS FD001"),
        }

    raise ValueError(f"Unsupported model_type '{model_type}'. Choose 'LSTM' or 'Random Forest'.")
