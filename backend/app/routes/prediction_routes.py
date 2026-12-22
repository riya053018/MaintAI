from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.prediction_schema import (
    PaginatedPredictionsResponse,
    PredictionCreate,
    PredictionResponse,
    RiskCategory,
)
from app.services import prediction_service
from app.services.common import get_machine_or_404
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/predictions",
    tags=["Predictions"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedPredictionsResponse, summary="List prediction records")
def get_predictions(
    machine_id: Optional[int] = Query(None, gt=0),
    prediction_type: Optional[str] = Query(None, max_length=80),
    risk_category: Optional[RiskCategory] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve stored prediction history records with filters and pagination."""
    return prediction_service.list_predictions(
        db=db,
        machine_id=machine_id,
        prediction_type=prediction_type,
        risk_category=risk_category,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/machine/{machine_id}",
    response_model=PaginatedPredictionsResponse,
    summary="List predictions for a machine",
)
def get_machine_predictions(
    machine_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve prediction history records for a specific machine."""
    get_machine_or_404(db, machine_id)
    return prediction_service.list_predictions(
        db=db, machine_id=machine_id, page=page, page_size=page_size
    )


@router.get("/{prediction_id}", response_model=PredictionResponse, summary="Get prediction by ID")
def get_prediction(prediction_id: int, db: Session = Depends(get_db)):
    """Retrieve a single prediction record by ID."""
    return prediction_service.get_prediction_or_404(db, prediction_id)


@router.post(
    "",
    response_model=PredictionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Store a prediction record",
)
def create_prediction(payload: PredictionCreate, db: Session = Depends(get_db)):
    """Store a supplied, validated prediction record (development/testing only; no ML inference)."""
    return prediction_service.create_prediction_record(db, payload)
