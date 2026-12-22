from fastapi import APIRouter, Response, status

from app.config import get_settings
from app.database.connection import test_database_connection

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check(response: Response):
    """Return application health and real MySQL database connection status."""
    settings = get_settings()
    db_status, db_detail = test_database_connection(settings)

    overall_status = "healthy" if db_status in ("connected", "not_configured") else "degraded"
    if db_status == "failed":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": overall_status,
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": db_status,
        "database_detail": db_detail,
    }
