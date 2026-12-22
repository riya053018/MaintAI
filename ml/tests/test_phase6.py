from pathlib import Path

import pytest

from ml.src.model_utils import BEST_MODEL_PATH, load_best_model_and_metadata
from ml.src.predict_failure import predict_machine_failure


SAMPLE_HIGH_RISK = {
    "Type": "L",
    "Air temperature [K]": 298.9,
    "Process temperature [K]": 309.1,
    "Rotational speed [rpm]": 1350,
    "Torque [Nm]": 58.2,
    "Tool wear [min]": 215,
}


def test_best_model_loads_cleanly():
    pipeline, metadata = load_best_model_and_metadata()
    assert pipeline is not None
    assert "best_model_name" in metadata
    assert 0.0 < float(metadata["threshold"]) < 1.0


def test_missing_model_raises_file_not_found(tmp_path):
    missing_path = tmp_path / "nonexistent.joblib"
    with pytest.raises(FileNotFoundError):
        load_best_model_and_metadata(model_path=missing_path)


def test_valid_prediction_output_structure():
    assert BEST_MODEL_PATH.exists()
    result = predict_machine_failure(SAMPLE_HIGH_RISK)
    assert result["failure_prediction"] in (0, 1)
    assert 0.0 <= result["failure_probability"] <= 1.0
    assert result["risk_level"] in ("Low", "Medium", "High")
    assert result["model_name"]
    assert "threshold_used" in result


def test_consistent_feature_order_produces_identical_result():
    reordered = {
        "Tool wear [min]": 215,
        "Torque [Nm]": 58.2,
        "Rotational speed [rpm]": 1350,
        "Process temperature [K]": 309.1,
        "Air temperature [K]": 298.9,
        "Type": "L",
    }
    res1 = predict_machine_failure(SAMPLE_HIGH_RISK)
    res2 = predict_machine_failure(reordered)
    assert res1["failure_probability"] == res2["failure_probability"]
    assert res1["failure_prediction"] == res2["failure_prediction"]


def test_missing_feature_raises_value_error():
    incomplete = dict(SAMPLE_HIGH_RISK)
    del incomplete["Torque [Nm]"]
    with pytest.raises(ValueError, match="Missing required sensor features"):
        predict_machine_failure(incomplete)


def test_invalid_inputs_raise_value_error():
    bad_type = {**SAMPLE_HIGH_RISK, "Type": "Z"}
    with pytest.raises(ValueError, match="Invalid 'Type'"):
        predict_machine_failure(bad_type)

    negative_torque = {**SAMPLE_HIGH_RISK, "Torque [Nm]": -5.0}
    with pytest.raises(ValueError, match="cannot be negative"):
        predict_machine_failure(negative_torque)

    non_numeric = {**SAMPLE_HIGH_RISK, "Tool wear [min]": "abc"}
    with pytest.raises(ValueError, match="must be numeric"):
        predict_machine_failure(non_numeric)
