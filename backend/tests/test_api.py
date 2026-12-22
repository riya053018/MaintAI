from pathlib import Path

from alembic import command
from alembic.config import Config


def _create_machine(api_client, auth_headers, code="MCH-001", status="healthy"):
    return api_client.post(
        "/api/machines",
        headers=auth_headers,
        json={
            "machine_code": code,
            "machine_name": f"CNC Lathe {code}",
            "machine_type": "CNC Machining",
            "location": "Plant A - Bay 1",
            "installation_date": "2024-01-15",
            "operational_status": status,
        },
    )


def test_dashboard_summary_empty(api_client, auth_headers):
    res = api_client.get("/api/dashboard/summary", headers=auth_headers)
    assert res.status_code == 200
    assert res.json() == {
        "total_machines": 0,
        "healthy_machines": 0,
        "warning_machines": 0,
        "critical_machines": 0,
        "offline_machines": 0,
        "active_alerts": 0,
        "pending_maintenance_tasks": 0,
        "total_recorded_predictions": 0,
    }
    assert api_client.get("/api/dashboard/recent-alerts", headers=auth_headers).json() == []
    assert api_client.get("/api/dashboard/machine-status", headers=auth_headers).json() == []
    assert api_client.get("/api/dashboard/recent-activity", headers=auth_headers).json() == []


def test_machine_crud_and_duplicate_conflict(api_client, auth_headers):
    # Create
    create_res = _create_machine(api_client, auth_headers, code="MCH-100")
    assert create_res.status_code == 201
    machine = create_res.json()
    machine_id = machine["id"]
    assert machine["machine_code"] == "MCH-100"

    # Duplicate machine_code -> 409 Conflict
    dup_res = _create_machine(api_client, auth_headers, code="MCH-100")
    assert dup_res.status_code == 409

    # Retrieve list & single
    list_res = api_client.get(
        "/api/machines?search=MCH-100&operational_status=healthy",
        headers=auth_headers,
    )
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    get_res = api_client.get(f"/api/machines/{machine_id}", headers=auth_headers)
    assert get_res.status_code == 200
    assert get_res.json()["machine_name"] == "CNC Lathe MCH-100"

    # Update
    upd_res = api_client.put(
        f"/api/machines/{machine_id}",
        headers=auth_headers,
        json={"operational_status": "warning", "location": "Plant B - Bay 2"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["operational_status"] == "warning"
    assert upd_res.json()["location"] == "Plant B - Bay 2"

    # Delete
    del_res = api_client.delete(f"/api/machines/{machine_id}", headers=auth_headers)
    assert del_res.status_code == 204
    assert api_client.get(f"/api/machines/{machine_id}", headers=auth_headers).status_code == 404


def test_sensor_reading_creation_and_validation(api_client, auth_headers):
    machine_id = _create_machine(api_client, auth_headers, code="MCH-200").json()["id"]

    # Valid reading without optional vibration
    res1 = api_client.post(
        "/api/sensors",
        headers=auth_headers,
        json={
            "machine_id": machine_id,
            "air_temperature": 25.4,
            "process_temperature": 36.8,
            "rotational_speed": 1520.0,
            "torque": 42.1,
            "tool_wear": 65.0,
        },
    )
    assert res1.status_code == 201
    assert res1.json()["vibration"] is None

    # Valid reading with optional vibration
    res2 = api_client.post(
        "/api/sensors",
        headers=auth_headers,
        json={
            "machine_id": machine_id,
            "air_temperature": 26.0,
            "process_temperature": 37.5,
            "rotational_speed": 1480.0,
            "torque": 45.0,
            "tool_wear": 72.0,
            "vibration": 2.4,
        },
    )
    assert res2.status_code == 201
    assert res2.json()["vibration"] == 2.4

    # Latest & history endpoints
    latest_res = api_client.get(f"/api/sensors/machine/{machine_id}/latest", headers=auth_headers)
    assert latest_res.status_code == 200
    assert latest_res.json()["torque"] == 45.0

    hist_res = api_client.get(f"/api/sensors/machine/{machine_id}/history", headers=auth_headers)
    assert hist_res.status_code == 200
    assert hist_res.json()["total"] == 2

    # Invalid sensor input (negative torque) -> 422
    bad_res = api_client.post(
        "/api/sensors",
        headers=auth_headers,
        json={
            "machine_id": machine_id,
            "air_temperature": 25.0,
            "process_temperature": 35.0,
            "rotational_speed": 1500.0,
            "torque": -10.0,
            "tool_wear": 20.0,
        },
    )
    assert bad_res.status_code == 422


def test_prediction_anomaly_maintenance_alert_and_dashboard(api_client, auth_headers):
    _create_machine(api_client, auth_headers, code="MCH-301", status="healthy")
    m2_id = _create_machine(api_client, auth_headers, code="MCH-302", status="critical").json()["id"]

    # Prediction record
    pred_res = api_client.post(
        "/api/predictions",
        headers=auth_headers,
        json={
            "machine_id": m2_id,
            "prediction_type": "failure_classification",
            "predicted_result": "High Failure Risk",
            "failure_probability": 0.87,
            "risk_category": "critical",
            "model_name": "XGBoost_Placeholder",
            "model_version": "0.1.0",
        },
    )
    assert pred_res.status_code == 201
    assert api_client.get(f"/api/predictions/machine/{m2_id}", headers=auth_headers).json()["total"] == 1

    # Anomaly record + status update
    anom_res = api_client.post(
        "/api/anomalies",
        headers=auth_headers,
        json={
            "machine_id": m2_id,
            "anomaly_score": 0.91,
            "severity": "critical",
            "description": "Sustained process temperature spike",
        },
    )
    assert anom_res.status_code == 201
    anom_id = anom_res.json()["id"]

    patch_anom = api_client.patch(
        f"/api/anomalies/{anom_id}/status",
        headers=auth_headers,
        json={"status": "acknowledged"},
    )
    assert patch_anom.status_code == 200
    assert patch_anom.json()["status"] == "acknowledged"

    # Maintenance task creation + status update
    maint_res = api_client.post(
        "/api/maintenance",
        headers=auth_headers,
        json={
            "machine_id": m2_id,
            "issue_description": "Inspect cooling manifold",
            "maintenance_type": "corrective",
            "priority": "high",
            "assigned_to": "A. Sharma",
            "due_date": "2026-12-25",
        },
    )
    assert maint_res.status_code == 201
    maint_id = maint_res.json()["id"]
    assert (
        api_client.patch(
            f"/api/maintenance/{maint_id}/status",
            headers=auth_headers,
            json={"status": "in_progress"},
        ).status_code
        == 200
    )

    # Alert creation + retrieval
    alert_res = api_client.post(
        "/api/alerts",
        headers=auth_headers,
        json={
            "machine_id": m2_id,
            "alert_type": "Overtemperature",
            "severity": "critical",
            "message": "Process temperature exceeded threshold",
        },
    )
    assert alert_res.status_code == 201
    alerts_list = api_client.get("/api/alerts?severity=critical", headers=auth_headers)
    assert alerts_list.status_code == 200
    assert alerts_list.json()["total"] == 1

    # Dashboard summary with populated data
    summary = api_client.get("/api/dashboard/summary", headers=auth_headers).json()
    assert summary["total_machines"] == 2
    assert summary["healthy_machines"] == 1
    assert summary["critical_machines"] == 1
    assert summary["active_alerts"] == 1
    assert summary["pending_maintenance_tasks"] == 1
    assert summary["total_recorded_predictions"] == 1

    assert len(api_client.get("/api/dashboard/recent-alerts", headers=auth_headers).json()) == 1
    assert len(api_client.get("/api/dashboard/machine-status", headers=auth_headers).json()) == 2
    assert len(api_client.get("/api/dashboard/recent-activity", headers=auth_headers).json()) == 4


def test_alembic_migration_upgrade_and_downgrade(tmp_path):
    """Verify the initial Alembic migration runs cleanly up and down on an isolated SQLite DB."""
    backend_dir = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    db_file = tmp_path / "alembic_test.db"
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file.as_posix()}")

    command.upgrade(alembic_cfg, "head")
    command.downgrade(alembic_cfg, "base")
