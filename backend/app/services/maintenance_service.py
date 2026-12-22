from datetime import date
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.maintenance import MaintenanceRecord
from app.schemas.maintenance_schema import (
    MaintenanceCreate,
    MaintenancePriority,
    MaintenanceStatus,
    MaintenanceStatusUpdate,
    MaintenanceUpdate,
)
from app.services.common import get_machine_or_404, paginate_query


def list_maintenance_records(
    db: Session,
    machine_id: Optional[int] = None,
    priority: Optional[MaintenancePriority] = None,
    record_status: Optional[MaintenanceStatus] = None,
    due_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(MaintenanceRecord)

    if machine_id is not None:
        query = query.filter(MaintenanceRecord.machine_id == machine_id)
    if priority is not None:
        query = query.filter(MaintenanceRecord.priority == priority.value)
    if record_status is not None:
        query = query.filter(MaintenanceRecord.status == record_status.value)
    if due_date is not None:
        query = query.filter(MaintenanceRecord.due_date == due_date)

    query = query.order_by(MaintenanceRecord.created_at.desc(), MaintenanceRecord.id.desc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_maintenance_or_404(db: Session, maintenance_id: int) -> MaintenanceRecord:
    record = (
        db.query(MaintenanceRecord)
        .filter(MaintenanceRecord.id == maintenance_id)
        .first()
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Maintenance record with id {maintenance_id} not found.",
        )
    return record


def create_maintenance_record(
    db: Session, payload: MaintenanceCreate
) -> MaintenanceRecord:
    get_machine_or_404(db, payload.machine_id)

    record = MaintenanceRecord(
        machine_id=payload.machine_id,
        issue_description=payload.issue_description.strip(),
        maintenance_type=payload.maintenance_type.strip(),
        priority=payload.priority.value,
        assigned_to=payload.assigned_to.strip() if payload.assigned_to else None,
        due_date=payload.due_date,
        status=payload.status.value,
        resolution_notes=payload.resolution_notes.strip() if payload.resolution_notes else None,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_maintenance_record(
    db: Session, maintenance_id: int, payload: MaintenanceUpdate
) -> MaintenanceRecord:
    record = get_maintenance_or_404(db, maintenance_id)
    updates = payload.model_dump(exclude_unset=True)

    if "priority" in updates and updates["priority"] is not None:
        updates["priority"] = updates["priority"].value
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value

    for key, value in updates.items():
        setattr(record, key, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(record)
    return record


def update_maintenance_status(
    db: Session, maintenance_id: int, payload: MaintenanceStatusUpdate
) -> MaintenanceRecord:
    record = get_maintenance_or_404(db, maintenance_id)
    record.status = payload.status.value
    if payload.resolution_notes is not None:
        record.resolution_notes = payload.resolution_notes.strip()
    db.commit()
    db.refresh(record)
    return record


def delete_maintenance_record(db: Session, maintenance_id: int) -> None:
    record = get_maintenance_or_404(db, maintenance_id)
    db.delete(record)
    db.commit()
