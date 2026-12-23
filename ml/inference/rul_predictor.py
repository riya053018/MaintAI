"""Production RULPredictor service for single-engine and batch LSTM RUL inference."""

from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np

from ml.inference.config import get_inference_logger
from ml.inference.input_validator import validate_engine_readings
from ml.inference.model_loader import LoadedRULArtifacts, load_rul_artifacts
from ml.inference.preprocessing import apply_saved_scaler
from ml.inference.sequence_builder import build_engine_sequence

logger = get_inference_logger(__name__)


class RULPredictor:
    """Reusable production predictor wrapping the Phase 8 LSTM RUL model and scaler."""

    def __init__(
        self,
        version: Optional[str] = None,
        model_path: Optional[Path] = None,
        scaler_path: Optional[Path] = None,
        metadata_path: Optional[Path] = None,
        artifacts: Optional[LoadedRULArtifacts] = None,
    ) -> None:
        self.artifacts = artifacts or load_rul_artifacts(
            version=version,
            model_path=model_path,
            scaler_path=scaler_path,
            metadata_path=metadata_path,
        )

    def predict_single(
        self,
        readings: List[Dict[str, Any]],
        require_chronological: bool = True,
    ) -> Dict[str, Any]:
        """Validate, preprocess, sequence, and predict RUL for a single engine."""
        df = validate_engine_readings(
            readings=readings,
            expected_feature_columns=self.artifacts.feature_columns,
            require_chronological=require_chronological,
        )
        engine_id = int(df["engine_id"].iloc[0])

        scaled_df = apply_saved_scaler(
            df=df,
            scaler=self.artifacts.scaler,
            feature_columns=self.artifacts.feature_columns,
        )
        seq = build_engine_sequence(
            df=scaled_df,
            feature_columns=self.artifacts.feature_columns,
            seq_length=self.artifacts.seq_length,
        )

        raw_pred = float(
            np.asarray(self.artifacts.model.predict(seq, verbose=0)).reshape(-1)[0]
        )
        predicted_rul = float(np.clip(raw_pred, 0.0, None))

        result = {
            "engine_id": engine_id,
            "predicted_rul_cycles": round(predicted_rul, 2),
            "model_name": self.artifacts.metadata.get("model_name", "LSTM"),
            "model_version": self.artifacts.model_version,
            "dataset": self.artifacts.metadata.get("dataset", "NASA C-MAPSS FD001"),
            "sequence_length": self.artifacts.seq_length,
            "rul_cap_used_in_training": self.artifacts.metadata.get("rul_cap", 125),
            "status": "success",
            "note": (
                "Estimated Remaining Useful Life in operating cycles "
                "(not guaranteed remaining lifetime in hours or days)."
            ),
        }
        logger.info(
            "Single-engine RUL prediction succeeded | engine_id=%d | predicted_rul_cycles=%.2f",
            engine_id,
            result["predicted_rul_cycles"],
        )
        return result

    def predict_batch(
        self,
        engine_histories: List[List[Dict[str, Any]]],
        require_chronological: bool = True,
    ) -> Dict[str, Any]:
        """Predict RUL independently for multiple engine histories, isolating invalid inputs."""
        if not isinstance(engine_histories, list):
            raise ValueError("engine_histories must be a list of per-engine reading lists.")

        predictions: List[Dict[str, Any]] = []
        errors: List[Dict[str, Any]] = []

        for idx, history in enumerate(engine_histories):
            engine_hint = None
            if isinstance(history, list) and history and isinstance(history[0], dict):
                engine_hint = history[0].get("engine_id")

            try:
                res = self.predict_single(
                    readings=history,
                    require_chronological=require_chronological,
                )
                predictions.append(res)
            except Exception as exc:
                logger.warning(
                    "Batch item %d (engine_id=%s) failed validation/inference: %s",
                    idx,
                    engine_hint,
                    exc,
                )
                errors.append(
                    {
                        "batch_index": idx,
                        "engine_id": engine_hint,
                        "status": "error",
                        "error": str(exc),
                    }
                )

        return {
            "total_submitted": len(engine_histories),
            "succeeded": len(predictions),
            "failed": len(errors),
            "predictions": predictions,
            "errors": errors,
        }
