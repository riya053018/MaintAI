from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.sensor_reading import SensorReading
from app.schemas.sensor_schema import SensorReadingCreate
from app.services.common import get_machine_or_404, paginate_query


def list_sensor_readings(
    db: Session,
    machine_id: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(SensorReading)

    if machine_id is not None:
        query = query.filter(SensorReading.machine_id == machine_id)
    if start_date is not None:
        query = query.filter(SensorReading.recorded_at >= start_date)
    if end_date is not None:
        query = query.filter(SensorReading.recorded_at <= end_date)

    query = query.order_by(SensorReading.recorded_at.desc(), SensorReading.id.desc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_sensor_reading_or_404(db: Session, reading_id: int) -> SensorReading:
    reading = db.query(SensorReading).filter(SensorReading.id == reading_id).first()
    if reading is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor reading with id {reading_id} not found.",
        )
    return reading


def create_sensor_reading(db: Session, payload: SensorReadingCreate) -> SensorReading:
    get_machine_or_404(db, payload.machine_id)

    reading = SensorReading(
        machine_id=payload.machine_id,
        air_temperature=payload.air_temperature,
        process_temperature=payload.process_temperature,
        rotational_speed=payload.rotational_speed,
        torque=payload.torque,
        tool_wear=payload.tool_wear,
        vibration=payload.vibration,
        recorded_at=payload.recorded_at or datetime.now(timezone.utc).replace(tzinfo=None),
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return reading


def get_latest_machine_reading(db: Session, machine_id: int) -> SensorReading:
    get_machine_or_404(db, machine_id)
    reading = (
        db.query(SensorReading)
        .filter(SensorReading.machine_id == machine_id)
        .order_by(SensorReading.recorded_at.desc(), SensorReading.id.desc())
        .first()
    )
    if reading is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No sensor readings found for machine {machine_id}.",
        )
    return reading
