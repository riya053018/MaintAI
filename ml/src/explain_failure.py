"""Phase 10 Explainable AI (SHAP) for the trained Phase 6 failure prediction model.

Uses shap.TreeExplainer on the exact trained classifier and ColumnTransformer
preprocessor saved in ml/models/failure_prediction/best_model.joblib.
Note: LSTM sequence explainability is not claimed or implemented here.
"""

import json
from pathlib import Path
from typing import Any, Dict, List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import shap

from ml.preprocessing.load_data import load_ai4i_data
from ml.preprocessing.prepare_data import split_dataset
from ml.src.model_utils import (
    DEFAULT_THRESHOLD,
    ML_ROOT,
    classify_risk_level,
    load_best_model_and_metadata,
)
from ml.src.predict_failure import validate_sensor_input

PHASE10_DIR = ML_ROOT / "outputs" / "phase10"
PHASE10_PLOTS_DIR = PHASE10_DIR / "plots"
PHASE10_METRICS_DIR = PHASE10_DIR / "metrics"


def _create_tree_explainer(classifier: Any) -> shap.TreeExplainer:
    """Initialize a SHAP TreeExplainer and reject unsupported model types."""
    supported = hasattr(classifier, "feature_importances_")
    if not supported:
        raise ValueError(
            f"Unsupported classifier type '{type(classifier).__name__}' for TreeExplainer. "
            "Only tree-based failure classifiers (XGBoost / Random Forest) are supported."
        )
    return shap.TreeExplainer(classifier)


def _extract_positive_class_shap(shap_vals: Any) -> np.ndarray:
    """Normalize SHAP output across binary TreeExplainer return formats to 2D (n_samples, n_features)."""
    arr = np.asarray(shap_vals)
    if arr.ndim == 3:
        # (n_samples, n_features, 2) -> positive class index 1
        return arr[:, :, 1]
    if isinstance(shap_vals, list) and len(shap_vals) == 2:
        return np.asarray(shap_vals[1])
    return arr


def generate_global_shap_outputs() -> Dict[str, Any]:
    """Compute global SHAP values on the Phase 6 test set and save plots and metrics."""
    PHASE10_PLOTS_DIR.mkdir(parents=True, exist_ok=True)
    PHASE10_METRICS_DIR.mkdir(parents=True, exist_ok=True)

    pipeline, metadata = load_best_model_and_metadata()
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]
    explainer = _create_tree_explainer(classifier)

    df = load_ai4i_data(verbose=False)
    _, X_test, _, _ = split_dataset(df, test_size=0.2, random_state=42)

    X_test_transformed = preprocessor.transform(X_test)
    feature_names = list(preprocessor.get_feature_names_out())

    raw_shap = explainer.shap_values(X_test_transformed)
    shap_matrix = _extract_positive_class_shap(raw_shap)

    mean_abs = np.mean(np.abs(shap_matrix), axis=0)
    importance_list = sorted(
        [
            {"feature": name, "mean_abs_shap": round(float(val), 6)}
            for name, val in zip(feature_names, mean_abs)
        ],
        key=lambda item: item["mean_abs_shap"],
        reverse=True,
    )

    with open(PHASE10_METRICS_DIR / "global_shap_importance.json", "w", encoding="utf-8") as fh:
        json.dump(
            {
                "model_name": metadata.get("best_model_name", type(classifier).__name__),
                "test_samples_evaluated": int(len(X_test)),
                "global_feature_importance": importance_list,
            },
            fh,
            indent=2,
        )

    # Summary beeswarm plot
    plt.figure(figsize=(8, 5))
    shap.summary_plot(
        shap_matrix,
        X_test_transformed,
        feature_names=feature_names,
        show=False,
    )
    plt.tight_layout()
    plt.savefig(PHASE10_PLOTS_DIR / "shap_summary_plot.png", dpi=150)
    plt.close()

    # Global bar plot
    plt.figure(figsize=(8, 5))
    shap.summary_plot(
        shap_matrix,
        X_test_transformed,
        feature_names=feature_names,
        plot_type="bar",
        show=False,
    )
    plt.tight_layout()
    plt.savefig(PHASE10_PLOTS_DIR / "shap_bar_plot.png", dpi=150)
    plt.close()

    return {
        "model_name": metadata.get("best_model_name", type(classifier).__name__),
        "test_samples": int(len(X_test)),
        "top_features": importance_list,
    }


def explain_single_prediction(sensor_data: Dict[str, Any]) -> Dict[str, Any]:
    """Compute local SHAP feature contributions for a single sensor snapshot."""
    input_df = validate_sensor_input(sensor_data)
    pipeline, metadata = load_best_model_and_metadata()

    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]
    explainer = _create_tree_explainer(classifier)

    X_transformed = preprocessor.transform(input_df)
    feature_names = list(preprocessor.get_feature_names_out())

    threshold = float(metadata.get("threshold", DEFAULT_THRESHOLD))
    prob = float(pipeline.predict_proba(input_df)[0, 1])
    prediction = int(prob >= threshold)

    raw_shap = explainer.shap_values(X_transformed)
    shap_row = _extract_positive_class_shap(raw_shap)[0]
    base_val = float(np.asarray(explainer.expected_value).reshape(-1)[0])

    contributions: List[Dict[str, Any]] = []
    for name, val in zip(feature_names, shap_row):
        sval = float(val)
        contributions.append(
            {
                "feature": name,
                "shap_value": round(sval, 6),
                "impact_direction": (
                    "increases_failure_risk" if sval >= 0 else "decreases_failure_risk"
                ),
            }
        )

    contributions.sort(key=lambda c: abs(c["shap_value"]), reverse=True)

    return {
        "model_name": metadata.get("best_model_name", type(classifier).__name__),
        "failure_prediction": prediction,
        "failure_probability": round(prob, 4),
        "risk_level": classify_risk_level(prob),
        "threshold_used": threshold,
        "shap_base_value": round(base_val, 6),
        "shap_output_space": "log-odds (raw margin)",
        "feature_contributions": contributions,
    }


if __name__ == "__main__":
    summary = generate_global_shap_outputs()
    print("Global SHAP summary:", summary)
    sample = {
        "Type": "L",
        "Air temperature [K]": 298.9,
        "Process temperature [K]": 309.1,
        "Rotational speed [rpm]": 1350,
        "Torque [Nm]": 58.2,
        "Tool wear [min]": 215,
    }
    print("Local SHAP explanation:", explain_single_prediction(sample))
