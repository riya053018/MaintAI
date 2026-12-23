from sklearn.linear_model import LogisticRegression
import pytest

from ml.src.explain_failure import (
    PHASE10_METRICS_DIR,
    PHASE10_PLOTS_DIR,
    _create_tree_explainer,
    explain_single_prediction,
    generate_global_shap_outputs,
)
from ml.src.predict_failure import predict_machine_failure

SAMPLE_INPUT = {
    "Type": "L",
    "Air temperature [K]": 298.9,
    "Process temperature [K]": 309.1,
    "Rotational speed [rpm]": 1350,
    "Torque [Nm]": 58.2,
    "Tool wear [min]": 215,
}


def test_global_shap_outputs_generated():
    result = generate_global_shap_outputs()
    assert result["test_samples"] == 2000
    assert len(result["top_features"]) == 8  # 3 one-hot Type + 5 numeric features
    assert (PHASE10_PLOTS_DIR / "shap_summary_plot.png").exists()
    assert (PHASE10_PLOTS_DIR / "shap_bar_plot.png").exists()
    assert (PHASE10_METRICS_DIR / "global_shap_importance.json").exists()


def test_local_shap_matches_prediction():
    pred = predict_machine_failure(SAMPLE_INPUT)
    exp = explain_single_prediction(SAMPLE_INPUT)
    assert exp["failure_probability"] == pred["failure_probability"]
    assert exp["failure_prediction"] == pred["failure_prediction"]
    assert len(exp["feature_contributions"]) == 8
    assert all("shap_value" in c and "impact_direction" in c for c in exp["feature_contributions"])


def test_unsupported_model_type_raises_value_error():
    with pytest.raises(ValueError, match="Unsupported classifier type"):
        _create_tree_explainer(LogisticRegression())


def test_invalid_input_rejected_in_shap():
    bad = dict(SAMPLE_INPUT)
    del bad["Torque [Nm]"]
    with pytest.raises(ValueError, match="Missing required sensor features"):
        explain_single_prediction(bad)
