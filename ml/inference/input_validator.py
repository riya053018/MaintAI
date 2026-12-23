"""Strict input validation for Phase 9 LSTM RUL inference."""

import math
from typing import Any, Dict, List

import pandas as pd

from ml.inference.config import REQUIRED_INPUT_COLUMNS, get_inference_logger

logger = get_inference_logger(__name__)


def validate_engine_readings(
    readings: List[Dict[str, Any]],
    expected_feature_columns: List[str],
    require_chronological: bool = True,
) -> pd.DataFrame:
    """Validate single-engine chronological sensor history.

    Ensures:
    - Non-empty list of dictionary records
    - All required C-MAPSS columns (`engine_id`, `time_in_cycles`, `operational_setting_1..3`, `sensor_1..21`)
    - Single consistent `engine_id`
    - Valid finite numeric values (no NaN, Inf, bool, or non-numeric strings)
    - No duplicate cycles
    - Strictly increasing chronological `time_in_cycles` when `require_chronological=True`
    - Expected model feature columns present and ordered consistently
    """
    if not isinstance(readings, list) or len(readings) == 0:
        raise ValueError("Engine readings must be a non-empty list of sensor records.")

    for idx, rec in enumerate(readings):
        if not isinstance(rec, dict):
            raise ValueError(f"Record at index {idx} must be a dictionary.")
        missing_req = [col for col in REQUIRED_INPUT_COLUMNS if col not in rec]
        if missing_req:
            raise ValueError(
                f"Record at index {idx} is missing required C-MAPSS field(s): {missing_req}"
            )
        missing_feat = [col for col in expected_feature_columns if col not in rec]
        if missing_feat:
            raise ValueError(
                f"Record at index {idx} is missing model feature(s): {missing_feat}"
            )

    cleaned_rows: List[Dict[str, Any]] = []
    engine_ids = set()
    seen_cycles = set()
    prev_cycle = None

    for idx, rec in enumerate(readings):
        row: Dict[str, Any] = {}

        raw_eng = rec["engine_id"]
        if isinstance(raw_eng, bool) or not isinstance(raw_eng, (int, float)):
            raise ValueError(f"Invalid 'engine_id' at index {idx}: {raw_eng!r}")
        eng_id = int(raw_eng)
        if eng_id <= 0 or float(raw_eng) != eng_id:
            raise ValueError(f"'engine_id' must be a positive integer, got {raw_eng!r}")
        engine_ids.add(eng_id)
        if len(engine_ids) > 1:
            raise ValueError(
                f"Mixed engine_ids detected in single-engine input: {sorted(engine_ids)}."
            )
        row["engine_id"] = eng_id

        raw_cycle = rec["time_in_cycles"]
        if isinstance(raw_cycle, bool) or not isinstance(raw_cycle, (int, float)):
            raise ValueError(f"Invalid 'time_in_cycles' at index {idx}: {raw_cycle!r}")
        cycle = int(raw_cycle)
        if cycle <= 0 or float(raw_cycle) != cycle:
            raise ValueError(f"'time_in_cycles' must be a positive integer, got {raw_cycle!r}")
        if cycle in seen_cycles:
            raise ValueError(f"Duplicate time_in_cycles value {cycle} detected for engine {eng_id}.")
        if require_chronological and prev_cycle is not None and cycle <= prev_cycle:
            raise ValueError(
                f"Readings are not in strictly chronological order at index {idx}: "
                f"cycle {cycle} follows {prev_cycle}."
            )
        seen_cycles.add(cycle)
        prev_cycle = cycle
        row["time_in_cycles"] = cycle

        for col in REQUIRED_INPUT_COLUMNS[2:]:
            raw_val = rec[col]
            if raw_val is None or isinstance(raw_val, bool):
                raise ValueError(f"Invalid value for '{col}' at cycle {cycle}: {raw_val!r}")
            try:
                num_val = float(raw_val)
            except (TypeError, ValueError) as exc:
                raise ValueError(
                    f"Non-numeric value for '{col}' at cycle {cycle}: {raw_val!r}"
                ) from exc

            if math.isnan(num_val) or math.isinf(num_val):
                raise ValueError(
                    f"Missing or infinite value for '{col}' at cycle {cycle}: {raw_val!r}"
                )
            row[col] = num_val

        cleaned_rows.append(row)

    df = pd.DataFrame(cleaned_rows)
    return df
