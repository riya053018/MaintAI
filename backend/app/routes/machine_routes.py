from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.machine_schema import (
    MachineCreate,
    MachineResponse,
    MachineUpdate,
    OperationalStatus,
    PaginatedMachinesResponse,
)
from app.services import machine_service
from app.services.common import get_machine_or_404
from app.utils.auth_deps import require_admin, require_authenticated

router = APIRouter(
    prefix="/api/machines",
    tags=["Machines"],
    dependencies=[Depends(require_authenticated)],
)


@router.get("", response_model=PaginatedMachinesResponse, summary="List machines")
def get_machines(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=100),
    operational_status: Optional[OperationalStatus] = Query(None),
    machine_type: Optional[str] = Query(None, max_length=100),
    db: Session = Depends(get_db),
):
    """Retrieve a paginated list of monitored machines with optional search and status filters."""
    return machine_service.list_machines(
        db=db,
        page=page,
        page_size=page_size,
        search=search,
        operational_status=operational_status,
        machine_type=machine_type,
    )


@router.get("/{machine_id}", response_model=MachineResponse, summary="Get machine by ID")
def get_machine(machine_id: int, db: Session = Depends(get_db)):
    """Retrieve a single machine by its primary key ID."""
    return get_machine_or_404(db, machine_id)


@router.post(
    "",
    response_model=MachineResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a machine",
)
def create_machine(payload: MachineCreate, db: Session = Depends(get_db)):
    """Register a new industrial machine in the database."""
    return machine_service.create_machine(db, payload)


@router.put("/{machine_id}", response_model=MachineResponse, summary="Update a machine")
def update_machine(
    machine_id: int,
    payload: MachineUpdate,
    db: Session = Depends(get_db),
):
    """Update an existing machine's metadata or operational status."""
    return machine_service.update_machine(db, machine_id, payload)


@router.delete(
    "/{machine_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a machine (Admin only)",
    dependencies=[Depends(require_admin)],
)
def delete_machine(machine_id: int, db: Session = Depends(get_db)):
    """Delete a machine and cascade-delete its related records."""
    machine_service.delete_machine(db, machine_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
