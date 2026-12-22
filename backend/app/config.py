from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and optional .env file."""

    APP_NAME: str = "MaintAI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    DB_HOST: Optional[str] = None
    DB_PORT: int = 3306
    DB_USER: Optional[str] = None
    DB_PASSWORD: Optional[str] = None
    DB_NAME: Optional[str] = None

    FRONTEND_URL: str = "http://localhost:5173"

    JWT_SECRET_KEY: Optional[str] = None
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_database_configured(self) -> bool:
        """Return True only when all required MySQL settings are provided and non-placeholder."""
        required = [self.DB_HOST, self.DB_USER, self.DB_PASSWORD, self.DB_NAME]
        if not all(val and str(val).strip() for val in required):
            return False
        if self.DB_PASSWORD == "your_mysql_password":
            return False
        return True

    @property
    def is_jwt_configured(self) -> bool:
        """Return True when a non-placeholder JWT secret key is configured."""
        return bool(
            self.JWT_SECRET_KEY
            and self.JWT_SECRET_KEY.strip()
            and self.JWT_SECRET_KEY != "replace_with_a_long_random_secret"
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
