from fastapi.testclient import TestClient

from app.config import Settings
from app.database.connection import test_database_connection as check_db_connection
from main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["application"] == "MaintAI"
    assert "running" in data["message"].lower()


def test_health_endpoint_unconfigured(monkeypatch):
    monkeypatch.setattr(
        "app.routes.health.test_database_connection",
        lambda _settings=None: ("not_configured", "Not configured"),
    )
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["application"] == "MaintAI"
    assert data["version"] == "1.0.0"
    assert data["database"] == "not_configured"


def test_health_endpoint_failed(monkeypatch):
    monkeypatch.setattr(
        "app.routes.health.test_database_connection",
        lambda _settings=None: ("failed", "Connection refused"),
    )
    response = client.get("/api/health")
    assert response.status_code == 503
    data = response.json()
    assert data["status"] == "degraded"
    assert data["database"] == "failed"


def test_database_not_configured_with_placeholder():
    settings = Settings(
        DB_HOST="localhost",
        DB_PORT=3306,
        DB_USER="root",
        DB_PASSWORD="your_mysql_password",
        DB_NAME="maintai_db",
    )
    status_val, _ = check_db_connection(settings)
    assert status_val == "not_configured"
