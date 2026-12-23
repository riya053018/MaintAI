"""Chronological LSTM sequence construction for single and batch RUL inference."""

from typing import List

import numpy as np
import pandas as pd

from ml.inference.config import get_inference_logger

logger = get_inference_logger(__name__)


def build_engine_sequence(
    df: pd.DataFrame,
    feature_columns: List[str],
    seq_length: int,
) -> np.ndarray:
    """Construct a single-engine (1, seq_length, num_features) tensor.

    - Groups/verifies single `engine_id` to prevent crossing engine boundaries.
    - Sorts by `time_in_cycles` ascending.
    - Selects the latest `seq_length` cycles.
    - If fewer than `seq_length` cycles are available, left-pads with the engine's
      earliest available reading (matching Phase 8 `create_test_final_sequences`).
    """
    if df.empty:
        raise ValueError("Cannot build sequence from an empty DataFrame.")

    unique_engines = df["engine_id"].unique()
    if len(unique_engines) != 1:
        raise ValueError(
            f"Sequence builder requires exactly one engine_id, got {list(unique_engines)}."
        )

    sorted_df = df.sort_values("time_in_cycles", ascending=True)
    values = sorted_df[feature_columns].to_numpy(dtype=np.float32)

    if len(values) < seq_length:
        pad_count = seq_length - len(values)
        logger.info(
            "Engine %s has %d cycles (< seq_length=%d); left-padding with earliest reading.",
            unique_engines[0],
            len(values),
            seq_length,
        )
        seq = np.vstack([np.repeat(values[:1], pad_count, axis=0), values])
    else:
        seq = values[-seq_length:]

    expected_shape = (1, seq_length, len(feature_columns))
    result = seq[np.newaxis, ...].astype(np.float32)
    if result.shape != expected_shape:
        raise ValueError(f"Constructed sequence shape {result.shape} != expected {expected_shape}.")
    return result
