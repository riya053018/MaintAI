import numpy as np
import pandas as pd
import pytest

from ml.src.rul_data import (
    CMAPSS_COLUMNS,
    add_training_rul_labels,
    create_engine_sequences,
    get_missing_cmapss_files,
    load_cmapss_subset,
    split_engines_train_val,
)


def _make_synthetic_unit_test_df():
    """Create a small in-memory DataFrame strictly for unit-testing RUL math & sequence boundaries."""
    rows = []
    for engine_id, max_cycle in [(1, 150), (2, 80), (3, 40), (4, 20)]:
        for cycle in range(1, max_cycle + 1):
            row = {
                "unit_number": engine_id,
                "time_in_cycles": cycle,
                "operational_setting_1": 0.0,
                "operational_setting_2": 0.0,
                "operational_setting_3": 100.0,
            }
            for s in range(1, 22):
                # Encode engine_id * 1000 + cycle so boundary crossing is immediately detectable
                row[f"sensor_{s}"] = float(engine_id * 1000 + cycle)
            rows.append(row)
    return pd.DataFrame(rows, columns=CMAPSS_COLUMNS)


def test_rul_label_calculation_and_cap():
    df = _make_synthetic_unit_test_df()
    labeled = add_training_rul_labels(df, rul_cap=125)
    eng1 = labeled[labeled["unit_number"] == 1].sort_values("time_in_cycles")
    assert eng1.iloc[0]["RUL"] == 125.0  # 149 capped at 125
    assert eng1.iloc[-1]["RUL"] == 0.0


def test_engine_wise_splitting_has_zero_overlap():
    df = _make_synthetic_unit_test_df()
    tr, va = split_engines_train_val(df, val_size=0.25, random_state=42)
    tr_ids = set(tr["unit_number"].unique())
    va_ids = set(va["unit_number"].unique())
    assert len(tr_ids & va_ids) == 0
    assert tr_ids | va_ids == {1, 2, 3, 4}


def test_sequence_generation_never_crosses_engine_boundaries():
    df = add_training_rul_labels(_make_synthetic_unit_test_df(), rul_cap=125)
    seqs, targets = create_engine_sequences(df, ["sensor_1"], seq_length=30)
    assert seqs.shape[1] == 30
    assert seqs.shape[2] == 1
    assert len(seqs) == len(targets)

    # Every window must contain readings from exactly one engine_id (thousands digit)
    for window in seqs:
        engine_markers = np.floor(window[:, 0] / 1000.0)
        assert len(np.unique(engine_markers)) == 1


def test_missing_nasa_files_raises_clear_error(tmp_path):
    with pytest.raises(FileNotFoundError, match="Missing NASA C-MAPSS files"):
        load_cmapss_subset("FD001", data_dir=tmp_path)


def test_nasa_files_status_check():
    missing = get_missing_cmapss_files("FD001")
    if not missing:
        tr, te, rul = load_cmapss_subset("FD001")
        assert len(tr) > 0 and len(te) > 0 and len(rul) > 0
