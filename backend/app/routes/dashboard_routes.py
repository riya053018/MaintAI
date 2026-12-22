from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.alert_schema import AlertResponse
from app.schemas.dashboard_schema import (
    DashboardSummaryResponse,
    MachineStatusItem,
    RecentActivityItem,
)
from app.services import dashboard_service
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"],
    dependencies=[Depends(require_authenticated)],
)


@router.get(
    "/summary",
    response_model=DashboardSummaryResponse,
    summary="Get dashboard summary statistics",
)
def get_summary(db: Session = Depends(get_db)):
    """Return actual database-derived fleet, alert, maintenance, and prediction counts."""
    return dashboard_service.get_dashboard_summary(db)


@router.get(
    "/recent-alerts",
    response_model=List[AlertResponse],
    summary="Get recent alerts",
)
def get_recent_alerts(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Return the most recent alert records from the database."""
    return dashboard_service.get_recent_alerts(db, limit=limit)


@router.get(
    "/machine-status",
    response_model=List[MachineStatusItem],
    summary="Get machine status overview",
)
def get_machine_status(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return machine-wise operational status information from the database."""
    return dashboard_service.get_machine_status_overview(db, limit=limit)


@router.get(
    "/recent-activity",
    response_model=List[RecentActivityItem],
    summary="Get recent platform activity",
)
def get_recent_activity(
    limit: int = Query(15, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Return recent database activity across alerts, predictions, anomalies, and maintenance."""
    return dashboard_service.get_recent_activity(db, limit=limit)
