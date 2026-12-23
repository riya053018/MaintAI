"""Version-aware model, scaler, and metadata loader for Phase 9 LSTM RUL inference."""

from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib

from ml.inference.config import (
    DEFAULT_METADATA_PATH,
    DEFAULT_MODEL_PATH,
    DEFAULT_SCALER_PATH,
    LSTM_MODELS_DIR,
    get_inference_logger,
)

logger = get_inference_logger(__name__)


@dataclass
class LoadedRULArtifacts:
    """Container holding the loaded Keras model, scaler, and validated metadata."""

    model: Any
    scaler: Any
    metadata: Dict[str, Any]
    feature_columns: List[str]
    seq_length: int
    model_version: str


_ARTIFACT_CACHE: Dict[str, LoadedRULArtifacts] = {}


def clear_model_cache() -> None:
    """Clear the in-memory artifact cache (useful for testing)."""
    _ARTIFACT_CACHE.clear()


def resolve_version_paths(version: Optional[str] = None) -> tuple[Path, Path, Path]:
    """Resolve model, scaler, and metadata paths for default or versioned directories."""
    if not version:
        return DEFAULT_MODEL_PATH, DEFAULT_SCALER_PATH, DEFAULT_METADATA_PATH

    version_dir = LSTM_MODELS_DIR / version
    return (
        version_dir / "model.keras",
        version_dir / "scaler.joblib",
        version_dir / "metadata.json",
    )


def load_rul_artifacts(
    version: Optional[str] = None,
    model_path: Optional[Path] = None,
    scaler_path: Optional[Path] = None,
    metadata_path: Optional[Path] = None,
    use_cache: bool = True,
) -> LoadedRULArtifacts:
    """Load and validate the saved Phase 8 LSTM model, scaler, and metadata."""
    default_m, default_s, default_meta = resolve_version_paths(version)
    m_path = Path(model_path) if model_path is not None else default_m
    s_path = Path(scaler_path) if scaler_path is not None else default_s
    meta_path = Path(metadata_path) if metadata_path is not None else default_meta

    cache_key = f"{m_path}|{s_path}|{meta_path}"
    if use_cache and cache_key in _ARTIFACT_CACHE:
        return _ARTIFACT_CACHE[cache_key]

    missing = [str(p) for p in (m_path, s_path, meta_path) if not p.exists()]
    if missing:
        msg = (
            f"Missing required LSTM RUL artifact(s): {missing}. "
            "Ensure Phase 8 training has completed with NASA C-MAPSS data."
        )
        logger.error(msg)
        raise FileNotFoundError(msg)

    try:
        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
    except Exception as exc:
        logger.error("Failed to parse LSTM metadata file '%s': %s", meta_path, exc)
        raise ValueError(f"Corrupted metadata file at '{meta_path}'.") from exc

    feature_columns = metadata.get("feature_columns")
    seq_length = metadata.get("seq_length")
    if not isinstance(feature_columns, list) or not feature_columns:
        raise ValueError("Metadata is missing a valid 'feature_columns' list.")
    if not isinstance(seq_length, int) or seq_length <= 0:
        raise ValueError("Metadata is missing a valid positive integer 'seq_length'.")

    try:
        scaler = joblib.load(s_path)
    except Exception as exc:
        logger.error("Failed to load scaler '%s': %s", s_path, exc)
        raise ValueError(f"Corrupted or unreadable scaler file at '{s_path}'.") from exc

    # Verify scaler feature count compatibility
    n_scaler_features = getattr(scaler, "n_features_in_", None)
    if n_scaler_features is not None and int(n_scaler_features) != len(feature_columns):
        raise ValueError(
            f"Scaler expects {n_scaler_features} features, but metadata lists {len(feature_columns)}."
        )

    try:
        import tensorflow as tf

        model = tf.keras.models.load_model(m_path)
    except Exception as exc:
        logger.error("Failed to load Keras LSTM model '%s': %s", m_path, exc)
        raise ValueError(f"Corrupted or incompatible Keras model at '{m_path}'.") from exc

    # Verify model input shape compatibility: (None, seq_length, num_features)
    input_shape = getattr(model, "input_shape", None)
    if input_shape and len(input_shape) == 3:
        expected_seq, expected_feat = input_shape[1], input_shape[2]
        if expected_seq is not None and int(expected_seq) != seq_length:
            raise ValueError(
                f"Model expects sequence length {expected_seq}, but metadata specifies {seq_length}."
            )
        if expected_feat is not None and int(expected_feat) != len(feature_columns):
            raise ValueError(
                f"Model expects {expected_feat} features, but metadata specifies {len(feature_columns)}."
            )

    artifacts = LoadedRULArtifacts(
        model=model,
        scaler=scaler,
        metadata=metadata,
        feature_columns=feature_columns,
        seq_length=seq_length,
        model_version=str(metadata.get("model_version", "1.0.0")),
    )

    if use_cache:
        _ARTIFACT_CACHE[cache_key] = artifacts

    logger.info(
        "Loaded LSTM RUL artifacts (version=%s, seq_length=%d, features=%d)",
        artifacts.model_version,
        artifacts.seq_length,
        len(artifacts.feature_columns),
    )
    return artifacts
