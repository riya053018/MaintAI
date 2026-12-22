import pytest

from ml.src.detect_anomaly import (
    detect_sensor_anomaly,
    load_anomaly_model_and_metadata,
)

SAMPLE_ANOMALOUS = {
    "Air temperature [K]": 304.2,
    "Process temperature [K]": 313.8,
    "Rotational speed [rpm]": 1120,
    "Torque [Nm]": 72.5,
    "Tool wear [min]": 235,
}

SAMPLE_NORMAL = {
    "Air temperature [K]": 298.5,
    "Process temperature [K]": 309.0,
    "Rotational speed [rpm]": 1500,
    "Torque [Nm]": 40.0,
    "Tool wear [min]": 50,
}


def test_anomaly_model_loads():
    pipeline, metadata = load_anomaly_model_and_metadata()
    assert pipeline is not None
    assert metadata.get("model_name") == "Isolation Forest"


def test_valid_sensor_input_normal_and_anomalous():
    res_norm = detect_sensor_anomaly(SAMPLE_NORMAL)
    assert res_norm["status"] in ("Normal", "Anomalous")
    assert isinstance(res_norm["anomaly_detected"], bool)
    assert isinstance(res_norm["anomaly_score"], float)

    res_anom = detect_sensor_anomaly(SAMPLE_ANOMALOUS)
    assert res_anom["status"] in ("Normal", "Anomalous")
    assert isinstance(res_anom["anomaly_score"], float)


def test_missing_sensor_feature_raises_value_error():
    incomplete = dict(SAMPLE_NORMAL)
    del incomplete["Torque [Nm]"]
    with pytest.raises(ValueError, match="Missing required sensor features"):
        detect_sensor_anomaly(incomplete)


def test_invalid_sensor_values_raise_value_error():
    with pytest.raises(ValueError, match="cannot be negative"):
        detect_sensor_anomaly({**SAMPLE_NORMAL, "Tool wear [min]": -1})

    with pytest.raises(ValueError, match="must be numeric"):
        detect_sensor_anomaly({**SAMPLE_NORMAL, "Torque [Nm]": "bad"})
