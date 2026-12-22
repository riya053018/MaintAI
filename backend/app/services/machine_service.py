from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.machine import Machine
from app.schemas.machine_schema import MachineCreate, MachineUpdate, OperationalStatus
from app.services.common import get_machine_or_404, paginate_query


def list_machines(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    operational_status: Optional[OperationalStatus] = None,
    machine_type: Optional[str] = None,
) -> dict:
    query = db.query(Machine)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Machine.machine_code.ilike(pattern),
                Machine.machine_name.ilike(pattern),
                Machine.location.ilike(pattern),
                Machine.machine_type.ilike(pattern),
            )
        )

    if operational_status is not None:
        query = query.filter(Machine.operational_status == operational_status.value)

    if machine_type and machine_type.strip():
        query = query.filter(Machine.machine_type == machine_type.strip())

    query = query.order_by(Machine.id.asc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def create_machine(db: Session, payload: MachineCreate) -> Machine:
    existing = db.query(Machine).filter(Machine.machine_code == payload.machine_code.strip()).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Machine with code '{payload.machine_code}' already exists.",
        )

    machine = Machine(
        machine_code=payload.machine_code.strip(),
        machine_name=payload.machine_name.strip(),
        machine_type=payload.machine_type.strip(),
        location=payload.location.strip(),
        installation_date=payload.installation_date,
        operational_status=payload.operational_status.value,
    )
    db.add(machine)
    try:
        db.commit()
        db.refresh(machine)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Machine with code '{payload.machine_code}' already exists.",
        )
    return machine


def update_machine(db: Session, machine_id: int, payload: MachineUpdate) -> Machine:
    machine = get_machine_or_404(db, machine_id)
    updates = payload.model_dump(exclude_unset=True)

    if "machine_code" in updates and updates["machine_code"] is not None:
        new_code = updates["machine_code"].strip()
        duplicate = (
            db.query(Machine)
            .filter(Machine.machine_code == new_code, Machine.id != machine_id)
            .first()
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Machine with code '{new_code}' already exists.",
            )
        updates["machine_code"] = new_code

    if "operational_status" in updates and updates["operational_status"] is not None:
        updates["operational_status"] = updates["operational_status"].value

    for key, value in updates.items():
        setattr(machine, key, value.strip() if isinstance(value, str) else value)

    try:
        db.commit()
        db.refresh(machine)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate machine code conflict.",
        )
    return machine


def delete_machine(db: Session, machine_id: int) -> None:
    machine = get_machine_or_404(db, machine_id)
    db.delete(machine)
    db.commit()
