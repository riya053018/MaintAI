from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.anomaly_schema import (
    AnomalyCreate,
    AnomalyResponse,
    AnomalySeverity,
    AnomalyStatus,
    AnomalyStatusUpdate,
    PaginatedAnomaliesResponse,
)
from app.services import anomaly_service
from app.services.common import get_machine_or_404
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/anomalies",
    tags=["Anomalies"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedAnomaliesResponse, summary="List anomalies")
def get_anomalies(
    machine_id: Optional[int] = Query(None, gt=0),
    severity: Optional[AnomalySeverity] = Query(None),
    anomaly_status: Optional[AnomalyStatus] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve anomaly records with optional machine, severity, and status filters."""
    return anomaly_service.list_anomalies(
        db=db,
        machine_id=machine_id,
        severity=severity,
        anomaly_status=anomaly_status,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/machine/{machine_id}",
    response_model=PaginatedAnomaliesResponse,
    summary="List anomalies for a machine",
)
def get_machine_anomalies(
    machine_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve anomaly records for a specific machine."""
    get_machine_or_404(db, machine_id)
    return anomaly_service.list_anomalies(
        db=db, machine_id=machine_id, page=page, page_size=page_size
    )


@router.get("/{anomaly_id}", response_model=AnomalyResponse, summary="Get anomaly by ID")
def get_anomaly(anomaly_id: int, db: Session = Depends(get_db)):
    """Retrieve a single anomaly record by ID."""
    return anomaly_service.get_anomaly_or_404(db, anomaly_id)


@router.post(
    "",
    response_model=AnomalyResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Store an anomaly record",
)
def create_anomaly(payload: AnomalyCreate, db: Session = Depends(get_db)):
    """Store a supplied anomaly record (Isolation Forest detection will be added in ML phases)."""
    return anomaly_service.create_anomaly_record(db, payload)


@router.patch(
    "/{anomaly_id}/status",
    response_model=AnomalyResponse,
    summary="Update anomaly status",
)
def update_anomaly_status(
    anomaly_id: int,
    payload: AnomalyStatusUpdate,
    db: Session = Depends(get_db),
):
    """Update the workflow status of an anomaly record."""
    return anomaly_service.update_anomaly_status(db, anomaly_id, payload)
