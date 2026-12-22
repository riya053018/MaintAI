from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.maintenance_schema import (
    MaintenanceCreate,
    MaintenancePriority,
    MaintenanceResponse,
    MaintenanceStatus,
    MaintenanceStatusUpdate,
    MaintenanceUpdate,
    PaginatedMaintenanceResponse,
)
from app.services import maintenance_service
from app.utils.auth_deps import require_admin, require_authenticated

router = APIRouter(
    prefix="/api/maintenance",
    tags=["Maintenance"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedMaintenanceResponse, summary="List maintenance records")
def get_maintenance_records(
    machine_id: Optional[int] = Query(None, gt=0),
    priority: Optional[MaintenancePriority] = Query(None),
    record_status: Optional[MaintenanceStatus] = Query(None, alias="status"),
    due_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Retrieve maintenance records with optional machine, priority, status, and due date filters."""
    return maintenance_service.list_maintenance_records(
        db=db,
        machine_id=machine_id,
        priority=priority,
        record_status=record_status,
        due_date=due_date,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{maintenance_id}",
    response_model=MaintenanceResponse,
    summary="Get maintenance record by ID",
)
def get_maintenance_record(maintenance_id: int, db: Session = Depends(get_db)):
    """Retrieve a single maintenance record by ID."""
    return maintenance_service.get_maintenance_or_404(db, maintenance_id)


@router.post(
    "",
    response_model=MaintenanceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create maintenance record",
)
def create_maintenance_record(
    payload: MaintenanceCreate,
    db: Session = Depends(get_db),
):
    """Create a new maintenance work order for an existing machine."""
    return maintenance_service.create_maintenance_record(db, payload)


@router.put(
    "/{maintenance_id}",
    response_model=MaintenanceResponse,
    summary="Update maintenance record",
)
def update_maintenance_record(
    maintenance_id: int,
    payload: MaintenanceUpdate,
    db: Session = Depends(get_db),
):
    """Update fields on an existing maintenance work order."""
    return maintenance_service.update_maintenance_record(db, maintenance_id, payload)


@router.patch(
    "/{maintenance_id}/status",
    response_model=MaintenanceResponse,
    summary="Update maintenance status",
)
def update_maintenance_status(
    maintenance_id: int,
    payload: MaintenanceStatusUpdate,
    db: Session = Depends(get_db),
):
    """Update the status (and optional resolution notes) of a maintenance work order."""
    return maintenance_service.update_maintenance_status(db, maintenance_id, payload)


@router.delete(
    "/{maintenance_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete maintenance record (Admin only)",
    dependencies=[Depends(require_admin)],
)
def delete_maintenance_record(maintenance_id: int, db: Session = Depends(get_db)):
    """Delete a maintenance work order."""
    maintenance_service.delete_maintenance_record(db, maintenance_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
