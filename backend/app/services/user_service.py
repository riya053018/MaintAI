from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth_schema import UserRole
from app.services.common import paginate_query


def get_user_or_404(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with id {user_id} not found.",
        )
    return user


def list_users(
    db: Session,
    search: Optional[str] = None,
    role: Optional[UserRole] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    query = db.query(User)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(User.full_name.ilike(pattern), User.email.ilike(pattern))
        )
    if role is not None:
        query = query.filter(User.role == role.value)

    query = query.order_by(User.id.asc())
    items, total, total_pages = paginate_query(query, page, page_size)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_user_role(
    db: Session,
    target_user_id: int,
    new_role: UserRole,
    acting_admin: User,
) -> User:
    if target_user_id == acting_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot modify their own role.",
        )

    user = get_user_or_404(db, target_user_id)
    if user.role == "Admin" and new_role != UserRole.admin and user.is_active:
        active_admins = (
            db.query(func.count(User.id))
            .filter(User.role == "Admin", User.is_active.is_(True))
            .scalar()
            or 0
        )
        if active_admins <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote the last active administrator.",
            )

    user.role = new_role.value
    db.commit()
    db.refresh(user)
    return user


def update_user_status(
    db: Session,
    target_user_id: int,
    is_active: bool,
    acting_admin: User,
) -> User:
    user = get_user_or_404(db, target_user_id)

    if not is_active and user.role == "Admin" and user.is_active:
        active_admins = (
            db.query(func.count(User.id))
            .filter(User.role == "Admin", User.is_active.is_(True))
            .scalar()
            or 0
        )
        if active_admins <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate the last active administrator.",
            )

    if target_user_id == acting_admin.id and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own active session account.",
        )

    user.is_active = is_active
    db.commit()
    db.refresh(user)
    return user
