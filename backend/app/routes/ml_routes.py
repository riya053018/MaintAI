import json
from pathlib import Path
import sys
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

# Ensure project root (D:\projects\p2) is on sys.path so ml.* packages resolve when run from backend/
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.database.connection import get_db
from app.models.anomaly import Anomaly
from app.models.prediction import Prediction
from app.schemas.ml_schema import (
    AnomalyDetectionRequest,
    AnomalyDetectionResponse,
    FailurePredictionRequest,
    FailurePredictionResponse,
)
from app.services.common import get_machine_or_404
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/ml",
    tags=["Machine Learning & XAI"],
    dependencies=[Depends(require_authenticated)],
)


def _to_kelvin(temp_value: float) -> float:
    """Convert Celsius inputs (< 150) to Kelvin for AI4I 2020 models."""
    return temp_value + 273.15 if temp_value < 150.0 else temp_value


@router.post(
    "/predict-failure",
    response_model=FailurePredictionResponse,
    summary="Run real XGBoost failure prediction + SHAP explanation",
)
def predict_failure(
    payload: FailurePredictionRequest,
    db: Session = Depends(get_db),
):
    from ml.src.explain_failure import explain_single_prediction

    if payload.machine_id is not None:
        get_machine_or_404(db, payload.machine_id)

    sensor_input = {
        "Type": payload.machine_type,
        "Air temperature [K]": payload.air_temperature,
        "Process temperature [K]": payload.process_temperature,
        "Rotational speed [rpm]": payload.rotational_speed,
        "Torque [Nm]": payload.torque,
        "Tool wear [min]": payload.tool_wear,
    }

    try:
        result = explain_single_prediction(sensor_input)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    saved_id = None
    if payload.save_record and payload.machine_id is not None:
        risk_map = {"Low": "low", "Medium": "medium", "High": "critical"}
        pred_row = Prediction(
            machine_id=payload.machine_id,
            prediction_type="failure_classification",
            predicted_result=(
                "Failure Predicted" if result["failure_prediction"] == 1 else "Normal Operation"
            ),
            failure_probability=result["failure_probability"],
            risk_category=risk_map.get(result["risk_level"], "medium"),
            model_name=result["model_name"],
            model_version="phase6-ai4i",
        )
        db.add(pred_row)
        db.commit()
        db.refresh(pred_row)
        saved_id = pred_row.id

    return FailurePredictionResponse(
        failure_prediction=result["failure_prediction"],
        failure_probability=result["failure_probability"],
        risk_level=result["risk_level"],
        model_name=result["model_name"],
        threshold_used=result["threshold_used"],
        shap_base_value=result["shap_base_value"],
        shap_output_space=result["shap_output_space"],
        feature_contributions=result["feature_contributions"],
        saved_prediction_id=saved_id,
        disclaimer=(
            "Model-based prediction trained on synthetic AI4I 2020 data; "
            "not a guaranteed failure prediction."
        ),
    )


@router.post(
    "/detect-anomaly",
    response_model=AnomalyDetectionResponse,
    summary="Run real Isolation Forest anomaly detection",
)
def detect_anomaly(
    payload: AnomalyDetectionRequest,
    db: Session = Depends(get_db),
):
    from ml.src.detect_anomaly import detect_sensor_anomaly

    if payload.machine_id is not None:
        get_machine_or_404(db, payload.machine_id)

    sensor_input = {
        "Air temperature [K]": _to_kelvin(payload.air_temperature),
        "Process temperature [K]": _to_kelvin(payload.process_temperature),
        "Rotational speed [rpm]": payload.rotational_speed,
        "Torque [Nm]": payload.torque,
        "Tool wear [min]": payload.tool_wear,
    }

    try:
        result = detect_sensor_anomaly(sensor_input)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    saved_id = None
    if payload.save_record and payload.machine_id is not None and result["anomaly_detected"]:
        severity = "critical" if result["anomaly_score"] < -0.1 else "high"
        anom_row = Anomaly(
            machine_id=payload.machine_id,
            anomaly_score=result["anomaly_score"],
            severity=severity,
            description=(
                f"Isolation Forest flagged anomalous reading (score={result['anomaly_score']})."
            ),
            status="open",
        )
        db.add(anom_row)
        db.commit()
        db.refresh(anom_row)
        saved_id = anom_row.id

    return AnomalyDetectionResponse(
        anomaly_detected=result["anomaly_detected"],
        status=result["status"],
        anomaly_score=result["anomaly_score"],
        score_interpretation=result["score_interpretation"],
        model_name=result["model_name"],
        saved_anomaly_id=saved_id,
    )


@router.get("/explainability/global", summary="Get global SHAP feature importance")
def get_global_explainability() -> Dict[str, Any]:
    path = PROJECT_ROOT / "ml" / "outputs" / "phase10" / "metrics" / "global_shap_importance.json"
    if not path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Global SHAP metrics not generated yet. Run python -m ml.src.explain_failure.",
        )
    return json.loads(path.read_text(encoding="utf-8"))


@router.get("/model-performance", summary="Get real evaluation metrics for all trained ML models")
def get_model_performance() -> Dict[str, Any]:
    phase6_path = PROJECT_ROOT / "ml" / "outputs" / "phase6" / "metrics" / "evaluation_metrics.json"
    phase6_best_path = PROJECT_ROOT / "ml" / "models" / "failure_prediction" / "best_model_metadata.json"
    phase7_path = PROJECT_ROOT / "ml" / "outputs" / "phase7" / "metrics" / "anomaly_metrics.json"
    phase8_path = PROJECT_ROOT / "ml" / "outputs" / "phase8" / "metrics" / "rul_metrics_FD001.json"

    return {
        "failure_classification": {
            "status": "trained" if phase6_path.exists() else "pending",
            "models": json.loads(phase6_path.read_text(encoding="utf-8")) if phase6_path.exists() else None,
            "best_model": json.loads(phase6_best_path.read_text(encoding="utf-8")) if phase6_best_path.exists() else None,
        },
        "anomaly_detection": {
            "status": "trained" if phase7_path.exists() else "pending",
            "metrics": json.loads(phase7_path.read_text(encoding="utf-8")) if phase7_path.exists() else None,
        },
        "rul_estimation": {
            "status": "trained" if phase8_path.exists() else "blocked_missing_nasa_cmapss",
            "metrics": json.loads(phase8_path.read_text(encoding="utf-8")) if phase8_path.exists() else None,
        },
    }
