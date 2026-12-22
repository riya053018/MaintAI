from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.sensor_schema import (
    PaginatedSensorReadingsResponse,
    SensorReadingCreate,
    SensorReadingResponse,
)
from app.services import sensor_service
from app.services.common import get_machine_or_404
from app.utils.auth_deps import require_authenticated

router = APIRouter(
    prefix="/api/sensors",
    tags=["Sensors"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedSensorReadingsResponse, summary="List sensor readings")
def get_sensor_readings(
    machine_id: Optional[int] = Query(None, gt=0),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve sensor readings with optional machine and date-range filters."""
    return sensor_service.list_sensor_readings(
        db=db,
        machine_id=machine_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.post(
    "",
    response_model=SensorReadingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Store a sensor reading",
)
def create_sensor_reading(
    payload: SensorReadingCreate,
    db: Session = Depends(get_db),
):
    """Store a validated sensor reading for an existing machine."""
    return sensor_service.create_sensor_reading(db, payload)


@router.get(
    "/machine/{machine_id}",
    response_model=PaginatedSensorReadingsResponse,
    summary="Get sensor readings for a machine",
)
def get_machine_sensor_readings(
    machine_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve paginated sensor readings for a specific machine."""
    get_machine_or_404(db, machine_id)
    return sensor_service.list_sensor_readings(
        db=db, machine_id=machine_id, page=page, page_size=page_size
    )


@router.get(
    "/machine/{machine_id}/latest",
    response_model=SensorReadingResponse,
    summary="Get latest sensor reading for a machine",
)
def get_latest_machine_sensor_reading(
    machine_id: int,
    db: Session = Depends(get_db),
):
    """Retrieve the most recent sensor reading recorded for a specific machine."""
    return sensor_service.get_latest_machine_reading(db, machine_id)


@router.get(
    "/machine/{machine_id}/history",
    response_model=PaginatedSensorReadingsResponse,
    summary="Get historical sensor readings for a machine",
)
def get_machine_sensor_history(
    machine_id: int,
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Retrieve historical sensor readings for a machine with date filters and pagination."""
    get_machine_or_404(db, machine_id)
    return sensor_service.list_sensor_readings(
        db=db,
        machine_id=machine_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{reading_id}",
    response_model=SensorReadingResponse,
    summary="Get a single sensor reading",
)
def get_sensor_reading(reading_id: int, db: Session = Depends(get_db)):
    """Retrieve a single sensor reading by ID."""
    return sensor_service.get_sensor_reading_or_404(db, reading_id)
