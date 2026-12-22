from typing import Tuple
from urllib.parse import quote_plus

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import Settings, get_settings

Base = declarative_base()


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
        connect_args={"connect_timeout": 3},
    )


def get_session_factory(settings: Settings | None = None):
    """Return a SQLAlchemy sessionmaker bound to the configured engine, or None if unconfigured."""
    cfg = settings or get_settings()
    if not cfg.is_database_configured:
        return None
    engine = create_db_engine(cfg)
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


def test_database_connection(settings: Settings | None = None) -> Tuple[str, str]:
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
        return ("connected", f"Connected to MySQL database '{cfg.DB_NAME}' at {cfg.DB_HOST}:{cfg.DB_PORT}.")
    except SQLAlchemyError as exc:
        error_msg = str(getattr(exc, "orig", exc)).splitlines()[0]
        return ("failed", f"Database connection failed: {error_msg}")
    except Exception as exc:
        return ("failed", f"Unexpected database error: {str(exc)}")
    finally:
        if engine is not None:
            engine.dispose()
