"""Shared paths, model persistence, and risk-tier utilities for Phase 6."""

import json
from pathlib import Path
from typing import Any, Dict, Tuple

import joblib

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ML_ROOT = PROJECT_ROOT / "ml"

MODELS_BASE_DIR = ML_ROOT / "models" / "failure_prediction"
BEST_MODEL_PATH = MODELS_BASE_DIR / "best_model.joblib"
BEST_METADATA_PATH = MODELS_BASE_DIR / "best_model_metadata.json"

PHASE6_OUTPUTS_DIR = ML_ROOT / "outputs" / "phase6"
METRICS_DIR = PHASE6_OUTPUTS_DIR / "metrics"
PLOTS_DIR = PHASE6_OUTPUTS_DIR / "plots"
REPORTS_DIR = PHASE6_OUTPUTS_DIR / "reports"

DEFAULT_THRESHOLD = 0.50


def ensure_phase6_dirs() -> None:
    """Create Phase 6 model and output directories if they do not exist."""
    for folder in [
        MODELS_BASE_DIR / "logistic_regression",
        MODELS_BASE_DIR / "random_forest",
        MODELS_BASE_DIR / "xgboost",
        METRICS_DIR,
        PLOTS_DIR,
        REPORTS_DIR,
    ]:
        folder.mkdir(parents=True, exist_ok=True)


def save_model_artifact(pipeline: Any, model_path: Path, metadata: Dict[str, Any]) -> None:
    """Persist a fitted scikit-learn Pipeline and its JSON metadata."""
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, model_path)
    meta_path = model_path.parent / "metadata.json"
    with open(meta_path, "w", encoding="utf-8") as fh:
        json.dump(metadata, fh, indent=2)


def load_best_model_and_metadata(
    model_path: Path = BEST_MODEL_PATH,
    metadata_path: Path = BEST_METADATA_PATH,
) -> Tuple[Any, Dict[str, Any]]:
    """Load the saved best model pipeline and its associated metadata."""
    if not model_path.exists():
        raise FileNotFoundError(
            f"Best model artifact not found at '{model_path}'. "
            "Run 'python -m ml.src.train_failure_models' first."
        )
    pipeline = joblib.load(model_path)
    metadata: Dict[str, Any] = {}
    if metadata_path.exists():
        with open(metadata_path, "r", encoding="utf-8") as fh:
            metadata = json.load(fh)
    return pipeline, metadata


def classify_risk_level(probability: float) -> str:
    """Map predicted failure probability to a documented risk tier.

    Note: These are model-based risk categories, not guaranteed failure predictions.
    - Low:    p < 0.30
    - Medium: 0.30 <= p < 0.65
    - High:   p >= 0.65
    """
    if probability < 0.30:
        return "Low"
    if probability < 0.65:
        return "Medium"
    return "High"
