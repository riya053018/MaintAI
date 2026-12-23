from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.alert import Alert
from app.schemas.alert_schema import (
    AlertCreate,
    AlertSeverity,
    AlertStatus,
    AlertStatusUpdate,
)
from app.services.common import get_machine_or_404, paginate_query


def list_alerts(
    db: Session,
    machine_id: Optional[int] = None,
    severity: Optional[AlertSeverity] = None,
    alert_status: Optional[AlertStatus] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(Alert)

    if machine_id is not None:
        query = query.filter(Alert.machine_id == machine_id)
    if severity is not None:
        query = query.filter(Alert.severity == severity.value)
    if alert_status is not None:
        query = query.filter(Alert.status == alert_status.value)
    if start_date is not None:
        query = query.filter(Alert.created_at >= start_date)
    if end_date is not None:
        query = query.filter(Alert.created_at <= end_date)

    query = query.order_by(Alert.created_at.desc(), Alert.id.desc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_alert_or_404(db: Session, alert_id: int) -> Alert:
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert with id {alert_id} not found.",
        )
    return alert


def create_alert_record(db: Session, payload: AlertCreate) -> Alert:
    get_machine_or_404(db, payload.machine_id)

    resolved_at = (
        datetime.now(timezone.utc).replace(tzinfo=None)
        if payload.status == AlertStatus.resolved
        else None
    )
    alert = Alert(
        machine_id=payload.machine_id,
        alert_type=payload.alert_type.strip(),
        severity=payload.severity.value,
        message=payload.message.strip(),
        status=payload.status.value,
        resolved_at=resolved_at,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


def update_alert_status(
    db: Session, alert_id: int, payload: AlertStatusUpdate
) -> Alert:
    alert = get_alert_or_404(db, alert_id)
    alert.status = payload.status.value
    if payload.status == AlertStatus.resolved:
        alert.resolved_at = datetime.now(timezone.utc).replace(tzinfo=None)
    else:
        alert.resolved_at = None
    db.commit()
    db.refresh(alert)
    return alert
