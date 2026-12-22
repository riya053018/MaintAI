from datetime import datetime
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.prediction import Prediction
from app.schemas.prediction_schema import PredictionCreate, RiskCategory
from app.services.common import get_machine_or_404, paginate_query


def list_predictions(
    db: Session,
    machine_id: Optional[int] = None,
    prediction_type: Optional[str] = None,
    risk_category: Optional[RiskCategory] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(Prediction)

    if machine_id is not None:
        query = query.filter(Prediction.machine_id == machine_id)
    if prediction_type and prediction_type.strip():
        query = query.filter(Prediction.prediction_type == prediction_type.strip())
    if risk_category is not None:
        query = query.filter(Prediction.risk_category == risk_category.value)
    if start_date is not None:
        query = query.filter(Prediction.created_at >= start_date)
    if end_date is not None:
        query = query.filter(Prediction.created_at <= end_date)

    query = query.order_by(Prediction.created_at.desc(), Prediction.id.desc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_prediction_or_404(db: Session, prediction_id: int) -> Prediction:
    prediction = db.query(Prediction).filter(Prediction.id == prediction_id).first()
    if prediction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction with id {prediction_id} not found.",
        )
    return prediction


def create_prediction_record(db: Session, payload: PredictionCreate) -> Prediction:
    """Store a supplied, validated prediction record (no ML calculation in Phase 3)."""
    get_machine_or_404(db, payload.machine_id)

    prediction = Prediction(
        machine_id=payload.machine_id,
        prediction_type=payload.prediction_type.strip(),
        predicted_result=payload.predicted_result.strip(),
        failure_probability=payload.failure_probability,
        risk_category=payload.risk_category.value,
        model_name=payload.model_name.strip(),
        model_version=payload.model_version.strip(),
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    return prediction
