from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.anomaly import Anomaly
from app.models.sensor_reading import SensorReading
from app.schemas.anomaly_schema import (
    AnomalyCreate,
    AnomalySeverity,
    AnomalyStatus,
    AnomalyStatusUpdate,
)
from app.services.common import get_machine_or_404, paginate_query


def list_anomalies(
    db: Session,
    machine_id: Optional[int] = None,
    severity: Optional[AnomalySeverity] = None,
    anomaly_status: Optional[AnomalyStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(Anomaly)

    if machine_id is not None:
        query = query.filter(Anomaly.machine_id == machine_id)
    if severity is not None:
        query = query.filter(Anomaly.severity == severity.value)
    if anomaly_status is not None:
        query = query.filter(Anomaly.status == anomaly_status.value)

    query = query.order_by(Anomaly.detected_at.desc(), Anomaly.id.desc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_anomaly_or_404(db: Session, anomaly_id: int) -> Anomaly:
    anomaly = db.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
    if anomaly is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Anomaly with id {anomaly_id} not found.",
        )
    return anomaly


def create_anomaly_record(db: Session, payload: AnomalyCreate) -> Anomaly:
    get_machine_or_404(db, payload.machine_id)

    if payload.sensor_reading_id is not None:
        reading = (
            db.query(SensorReading)
            .filter(SensorReading.id == payload.sensor_reading_id)
            .first()
        )
        if reading is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Sensor reading with id {payload.sensor_reading_id} not found.",
            )

    anomaly = Anomaly(
        machine_id=payload.machine_id,
        sensor_reading_id=payload.sensor_reading_id,
        anomaly_score=payload.anomaly_score,
        severity=payload.severity.value,
        description=payload.description.strip(),
        status=payload.status.value,
    )
    db.add(anomaly)
    db.commit()
    db.refresh(anomaly)
    return anomaly


def update_anomaly_status(
    db: Session, anomaly_id: int, payload: AnomalyStatusUpdate
) -> Anomaly:
    anomaly = get_anomaly_or_404(db, anomaly_id)
    anomaly.status = payload.status.value
    db.commit()
    db.refresh(anomaly)
    return anomaly
