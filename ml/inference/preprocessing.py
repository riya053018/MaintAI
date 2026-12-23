"""Inference-only feature preprocessing using the saved Phase 8 scaler."""

from typing import Any, List

import numpy as np
import pandas as pd

from ml.inference.config import get_inference_logger

logger = get_inference_logger(__name__)


def apply_saved_scaler(
    df: pd.DataFrame,
    scaler: Any,
    feature_columns: List[str],
) -> pd.DataFrame:
    """Apply the pre-fitted Phase 8 scaler without refitting or altering feature order."""
    missing = [col for col in feature_columns if col not in df.columns]
    if missing:
        raise ValueError(f"Missing feature columns for preprocessing: {missing}")

    ordered_df = df[feature_columns]
    expected_n = getattr(scaler, "n_features_in_", len(feature_columns))
    if ordered_df.shape[1] != int(expected_n):
        raise ValueError(
            f"Feature count mismatch: input has {ordered_df.shape[1]} features, "
            f"scaler expects {expected_n}."
        )

    try:
        scaled_array = scaler.transform(ordered_df)
    except Exception as exc:
        logger.error("Scaler transform failed: %s", exc)
        raise ValueError("Failed to apply saved preprocessing scaler to input features.") from exc

    if scaled_array.ndim != 2 or scaled_array.shape != ordered_df.shape:
        raise ValueError(
            f"Unexpected transformed shape {scaled_array.shape}; expected {ordered_df.shape}."
        )

    if np.isnan(scaled_array).any() or np.isinf(scaled_array).any():
        raise ValueError("Transformed features contain NaN or infinite values.")

    result = df.copy()
    result[feature_columns] = scaled_array.astype(np.float32)
    return result
