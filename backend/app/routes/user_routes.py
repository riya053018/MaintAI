from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.schemas.auth_schema import (
    PaginatedUsersResponse,
    UserResponse,
    UserRole,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.services import user_service
from app.utils.auth_deps import require_admin

router = APIRouter(prefix="/api/users", tags=["User Management (Admin)"])


@router.get("", response_model=PaginatedUsersResponse, summary="List all users (Admin only)")
def list_users(
    search: Optional[str] = Query(None, max_length=100),
    role: Optional[UserRole] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    """Retrieve all registered users. Restricted to Admin role."""
    return user_service.list_users(db, search=search, role=role, page=page, page_size=page_size)


@router.get("/{user_id}", response_model=UserResponse, summary="Get user by ID (Admin only)")
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    """Retrieve a single user profile by ID. Restricted to Admin role."""
    return user_service.get_user_or_404(db, user_id)


@router.patch(
    "/{user_id}/role",
    response_model=UserResponse,
    summary="Update user role (Admin only)",
)
def update_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Update another user's role (Admin/Operator). Self-escalation is blocked."""
    return user_service.update_user_role(db, user_id, payload.role, admin)


@router.patch(
    "/{user_id}/status",
    response_model=UserResponse,
    summary="Activate or deactivate user (Admin only)",
)
def update_status(
    user_id: int,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Activate or deactivate a user account. Prevents deactivating the last active Admin."""
    return user_service.update_user_status(db, user_id, payload.is_active, admin)
