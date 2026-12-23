import json
from pathlib import Path

import joblib
import numpy as np
import pytest
from sklearn.preprocessing import StandardScaler

from ml.inference.config import DEFAULT_MODEL_PATH
from ml.inference.input_validator import validate_engine_readings
from ml.inference.model_loader import clear_model_cache, load_rul_artifacts
from ml.inference.preprocessing import apply_saved_scaler
from ml.inference.rul_predictor import RULPredictor
from ml.inference.sequence_builder import build_engine_sequence

FEATURE_COLS = ["operational_setting_1", "sensor_1", "sensor_2"]
SEQ_LEN = 30


def _make_engine_readings(engine_id: int = 101, num_cycles: int = 35):
    rows = []
    for c in range(1, num_cycles + 1):
        row = {
            "engine_id": engine_id,
            "time_in_cycles": c,
            "operational_setting_1": 0.01 * c,
            "operational_setting_2": 0.0,
            "operational_setting_3": 100.0,
        }
        for s in range(1, 22):
            row[f"sensor_{s}"] = float(100.0 + s + 0.1 * c)
        rows.append(row)
    return rows


@pytest.fixture(scope="module")
def fixture_artifacts(tmp_path_factory):
    """Create a controlled Keras LSTM + StandardScaler + metadata fixture for unit tests."""
    import tensorflow as tf

    tmp_dir = tmp_path_factory.mktemp("lstm_fixture")
    rng = np.random.default_rng(42)
    X_fit = rng.normal(loc=100.0, scale=5.0, size=(50, len(FEATURE_COLS)))
    scaler = StandardScaler().fit(X_fit)
    scaler_path = tmp_dir / "scaler.joblib"
    joblib.dump(scaler, scaler_path)

    model = tf.keras.Sequential(
        [
            tf.keras.layers.Input(shape=(SEQ_LEN, len(FEATURE_COLS))),
            tf.keras.layers.LSTM(8),
            tf.keras.layers.Dense(1),
        ]
    )
    model_path = tmp_dir / "model.keras"
    model.save(model_path)

    meta = {
        "model_name": "LSTM",
        "model_version": "1.0.0-test",
        "dataset": "NASA C-MAPSS FD001",
        "feature_columns": FEATURE_COLS,
        "seq_length": SEQ_LEN,
        "rul_cap": 125,
    }
    meta_path = tmp_dir / "metadata.json"
    meta_path.write_text(json.dumps(meta), encoding="utf-8")

    return model_path, scaler_path, meta_path


def test_01_02_03_load_model_scaler_metadata(fixture_artifacts):
    clear_model_cache()
    m_path, s_path, meta_path = fixture_artifacts
    artifacts = load_rul_artifacts(
        model_path=m_path, scaler_path=s_path, metadata_path=meta_path, use_cache=False
    )
    assert artifacts.model is not None
    assert artifacts.scaler is not None
    assert artifacts.seq_length == SEQ_LEN
    assert artifacts.feature_columns == FEATURE_COLS
    assert artifacts.model_version == "1.0.0-test"


def test_04_valid_engine_input(fixture_artifacts):
    readings = _make_engine_readings(engine_id=101, num_cycles=35)
    df = validate_engine_readings(readings, FEATURE_COLS)
    assert len(df) == 35
    assert int(df["engine_id"].iloc[0]) == 101


def test_05_missing_sensor_values():
    readings = _make_engine_readings(101, 5)
    del readings[2]["sensor_1"]
    with pytest.raises(ValueError, match="missing required"):
        validate_engine_readings(readings, FEATURE_COLS)

    readings2 = _make_engine_readings(101, 5)
    readings2[1]["sensor_2"] = None
    with pytest.raises(ValueError, match="Invalid value"):
        validate_engine_readings(readings2, FEATURE_COLS)


def test_06_invalid_numeric_values():
    readings = _make_engine_readings(101, 5)
    readings[0]["sensor_1"] = "not-a-number"
    with pytest.raises(ValueError, match="Non-numeric"):
        validate_engine_readings(readings, FEATURE_COLS)


def test_07_infinite_and_nan_values():
    readings = _make_engine_readings(101, 5)
    readings[0]["sensor_1"] = float("inf")
    with pytest.raises(ValueError, match="infinite"):
        validate_engine_readings(readings, FEATURE_COLS)

    readings2 = _make_engine_readings(101, 5)
    readings2[0]["sensor_2"] = float("nan")
    with pytest.raises(ValueError, match="Missing or infinite"):
        validate_engine_readings(readings2, FEATURE_COLS)


def test_08_incorrect_feature_count(fixture_artifacts):
    _, s_path, _ = fixture_artifacts
    scaler = joblib.load(s_path)
    readings = _make_engine_readings(101, 5)
    df = validate_engine_readings(readings, FEATURE_COLS)
    with pytest.raises(ValueError, match="Feature count mismatch"):
        apply_saved_scaler(df, scaler, ["operational_setting_1", "sensor_1"])


def test_09_incorrect_feature_ordering_is_normalized(fixture_artifacts):
    m_path, s_path, meta_path = fixture_artifacts
    predictor = RULPredictor(
        model_path=m_path, scaler_path=s_path, metadata_path=meta_path
    )
    readings = _make_engine_readings(101, 35)
    reordered = [dict(reversed(list(r.items()))) for r in readings]
    r1 = predictor.predict_single(readings)
    r2 = predictor.predict_single(reordered)
    assert r1["predicted_rul_cycles"] == pytest.approx(r2["predicted_rul_cycles"], abs=1e-4)


def test_10_duplicate_cycles():
    readings = _make_engine_readings(101, 5)
    readings[3]["time_in_cycles"] = 3
    with pytest.raises(ValueError, match="Duplicate time_in_cycles"):
        validate_engine_readings(readings, FEATURE_COLS)


def test_11_non_chronological_cycles():
    readings = _make_engine_readings(101, 5)
    readings[2]["time_in_cycles"], readings[3]["time_in_cycles"] = (
        readings[3]["time_in_cycles"],
        readings[2]["time_in_cycles"],
    )
    with pytest.raises(ValueError, match="chronological"):
        validate_engine_readings(readings, FEATURE_COLS)


def test_12_mixed_engine_ids():
    readings = _make_engine_readings(101, 5)
    readings[2]["engine_id"] = 202
    with pytest.raises(ValueError, match="Mixed engine_ids"):
        validate_engine_readings(readings, FEATURE_COLS)


def test_13_14_insufficient_sequence_length_and_shape(fixture_artifacts):
    _, s_path, _ = fixture_artifacts
    scaler = joblib.load(s_path)
    readings = _make_engine_readings(101, 10)  # 10 < SEQ_LEN=30
    df = validate_engine_readings(readings, FEATURE_COLS)
    scaled_df = apply_saved_scaler(df, scaler, FEATURE_COLS)
    seq = build_engine_sequence(scaled_df, FEATURE_COLS, SEQ_LEN)
    assert seq.shape == (1, SEQ_LEN, len(FEATURE_COLS))


def test_15_16_single_engine_non_negative_rul(fixture_artifacts):
    m_path, s_path, meta_path = fixture_artifacts
    predictor = RULPredictor(
        model_path=m_path, scaler_path=s_path, metadata_path=meta_path
    )
    res = predictor.predict_single(_make_engine_readings(101, 35))
    assert res["status"] == "success"
    assert res["engine_id"] == 101
    assert isinstance(res["predicted_rul_cycles"], float)
    assert res["predicted_rul_cycles"] >= 0.0


def test_17_18_batch_prediction_and_consistency(fixture_artifacts):
    m_path, s_path, meta_path = fixture_artifacts
    predictor = RULPredictor(
        model_path=m_path, scaler_path=s_path, metadata_path=meta_path
    )
    h1 = _make_engine_readings(101, 35)
    h2 = _make_engine_readings(102, 20)
    bad = _make_engine_readings(103, 5)
    bad[1]["sensor_1"] = float("nan")

    batch = predictor.predict_batch([h1, bad, h2])
    assert batch["total_submitted"] == 3
    assert batch["succeeded"] == 2
    assert batch["failed"] == 1
    assert batch["errors"][0]["engine_id"] == 103

    single1 = predictor.predict_single(h1)
    assert batch["predictions"][0]["predicted_rul_cycles"] == pytest.approx(
        single1["predicted_rul_cycles"], abs=1e-4
    )


def test_19_missing_model_file_handling(tmp_path):
    with pytest.raises(FileNotFoundError, match="Missing required LSTM RUL artifact"):
        load_rul_artifacts(
            model_path=tmp_path / "missing.keras",
            scaler_path=tmp_path / "missing.joblib",
            metadata_path=tmp_path / "missing.json",
            use_cache=False,
        )


def test_20_model_and_scaler_compatibility_mismatch(fixture_artifacts, tmp_path):
    m_path, s_path, _ = fixture_artifacts
    bad_meta = tmp_path / "bad_meta.json"
    bad_meta.write_text(
        json.dumps({"feature_columns": ["sensor_1"], "seq_length": SEQ_LEN}),
        encoding="utf-8",
    )
    with pytest.raises(ValueError, match="Scaler expects"):
        load_rul_artifacts(
            model_path=m_path, scaler_path=s_path, metadata_path=bad_meta, use_cache=False
        )


@pytest.mark.skipif(
    not DEFAULT_MODEL_PATH.exists(),
    reason="Phase 8 LSTM model.keras not yet trained (NASA C-MAPSS files missing).",
)
def test_integration_real_phase8_artifacts():
    artifacts = load_rul_artifacts(use_cache=False)
    assert artifacts.model is not None
