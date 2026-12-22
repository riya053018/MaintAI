from typing import Generator, Optional, Tuple
from urllib.parse import quote_plus

from fastapi import HTTPException, status
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings, get_settings
from app.database.base import Base

_engine: Optional[Engine] = None
_session_factory: Optional[sessionmaker] = None


def build_database_url(settings: Settings) -> str:
    """Construct the SQLAlchemy PyMySQL connection URL from environment settings."""
    user = quote_plus(settings.DB_USER or "")
    password = quote_plus(settings.DB_PASSWORD or "")
    host = settings.DB_HOST or "localhost"
    port = settings.DB_PORT
    db_name = quote_plus(settings.DB_NAME or "")
    return f"mysql+pymysql://{user}:{password}@{host}:{port}/{db_name}"


def create_db_engine(settings: Settings) -> Engine:
    """Create a SQLAlchemy engine configured for MySQL with PyMySQL."""
    database_url = build_database_url(settings)
    return create_engine(
        database_url,
        pool_pre_ping=True,
        pool_recycle=3600,
        connect_args={"connect_timeout": 5},
    )


def get_engine(settings: Optional[Settings] = None) -> Optional[Engine]:
    """Return a reusable SQLAlchemy engine when database settings are configured."""
    global _engine
    cfg = settings or get_settings()
    if not cfg.is_database_configured:
        return None
    if _engine is None:
        _engine = create_db_engine(cfg)
    return _engine


def get_session_factory(settings: Optional[Settings] = None) -> Optional[sessionmaker]:
    """Return a reusable SQLAlchemy sessionmaker bound to the configured engine."""
    global _session_factory
    cfg = settings or get_settings()
    if not cfg.is_database_configured:
        return None
    if _session_factory is None:
        engine = get_engine(cfg)
        if engine is not None:
            _session_factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return _session_factory


def reset_db_engine() -> None:
    """Dispose cached engine/sessionmaker (useful for testing or settings reload)."""
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _session_factory = None


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency yielding a SQLAlchemy database session.
    Rolls back on unhandled exceptions and always closes the session.
    """
    factory = get_session_factory()
    if factory is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not configured. Copy backend/.env.example to backend/.env and set your MySQL credentials.",
        )

    db = factory()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def test_database_connection(settings: Optional[Settings] = None) -> Tuple[str, str]:
    """
    Test the MySQL database connection.

    Returns a tuple of (status, detail) where status is one of:
    - "not_configured": required environment variables are missing or placeholder.
    - "connected": real MySQL connection and SELECT 1 query succeeded.
    - "failed": connection attempt failed (MySQL offline, bad credentials, or missing DB).
    """
    cfg = settings or get_settings()

    if not cfg.is_database_configured:
        return (
            "not_configured",
            "MySQL environment variables are not configured. Copy .env.example to .env and set your credentials.",
        )

    engine = None
    try:
        engine = create_db_engine(cfg)
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return (
            "connected",
            f"Connected to MySQL database '{cfg.DB_NAME}' at {cfg.DB_HOST}:{cfg.DB_PORT}.",
        )
    except SQLAlchemyError as exc:
        error_msg = str(getattr(exc, "orig", exc)).splitlines()[0]
        return ("failed", f"Database connection failed: {error_msg}")
    except Exception as exc:
        return ("failed", f"Unexpected database error: {str(exc)}")
    finally:
        if engine is not None:
            engine.dispose()
