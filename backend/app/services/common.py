import math
from typing import Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Query, Session

from app.models.machine import Machine


def get_machine_or_404(db: Session, machine_id: int) -> Machine:
    """Fetch a Machine by primary key or raise HTTP 404."""
    machine = db.query(Machine).filter(Machine.id == machine_id).first()
    if machine is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Machine with id {machine_id} not found.",
        )
    return machine


def paginate_query(query: Query, page: int, page_size: int) -> Tuple[list, int, int]:
    """Execute a paginated SQLAlchemy query and return (items, total, total_pages)."""
    total = query.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    offset = (page - 1) * page_size
    items = query.offset(offset).limit(page_size).all()
    return items, total, total_pages
