from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.schemas.auth_schema import (
    LogoutResponse,
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.services import auth_service
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new Operator account",
)
def register(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    """Create a new user account with the default Operator role."""
    return auth_service.register_user(db, payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate user and issue JWT access token",
)
def login(payload: UserLoginRequest, db: Session = Depends(get_db)):
    """Verify email and password and return a short-lived JWT access token."""
    return auth_service.authenticate_user(db, payload)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current authenticated user profile",
)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the profile of the currently authenticated user."""
    return current_user


@router.post(
    "/logout",
    response_model=LogoutResponse,
    summary="Stateless logout acknowledgement",
)
def logout():
    """Acknowledge client-side logout.

    MaintAI uses stateless short-lived JWT access tokens; logout clears the token on the
    client and does not revoke the token server-side.
    """
    return LogoutResponse(
        message="Logged out. Clear the access token on the client (stateless JWT is not revoked server-side)."
    )
