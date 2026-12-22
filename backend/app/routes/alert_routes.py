from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.alert_schema import (
    AlertCreate,
    AlertResponse,
    AlertSeverity,
    AlertStatus,
    AlertStatusUpdate,
    PaginatedAlertsResponse,
)
from app.services import alert_service
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/alerts",
    tags=["Alerts"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedAlertsResponse, summary="List alerts")
def get_alerts(
    machine_id: Optional[int] = Query(None, gt=0),
    severity: Optional[AlertSeverity] = Query(None),
    alert_status: Optional[AlertStatus] = Query(None, alias="status"),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve alerts with optional severity, status, machine, and date filters."""
    return alert_service.list_alerts(
        db=db,
        machine_id=machine_id,
        severity=severity,
        alert_status=alert_status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.get("/{alert_id}", response_model=AlertResponse, summary="Get alert by ID")
def get_alert(alert_id: int, db: Session = Depends(get_db)):
    """Retrieve a single alert record by ID."""
    return alert_service.get_alert_or_404(db, alert_id)


@router.post(
    "",
    response_model=AlertResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create an alert record",
)
def create_alert(payload: AlertCreate, db: Session = Depends(get_db)):
    """Store a supplied alert record for an existing machine."""
    return alert_service.create_alert_record(db, payload)


@router.patch(
    "/{alert_id}/status",
    response_model=AlertResponse,
    summary="Update alert status",
)
def update_alert_status(
    alert_id: int,
    payload: AlertStatusUpdate,
    db: Session = Depends(get_db),
):
    """Update an alert's status (open, acknowledged, resolved)."""
    return alert_service.update_alert_status(db, alert_id, payload)
