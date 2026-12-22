from typing import List

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.alert import Alert
from app.models.anomaly import Anomaly
from app.models.machine import Machine
from app.models.maintenance import MaintenanceRecord
from app.models.prediction import Prediction
from app.schemas.dashboard_schema import (
    DashboardSummaryResponse,
    MachineStatusItem,
    RecentActivityItem,
)


def get_dashboard_summary(db: Session) -> DashboardSummaryResponse:
    """Compute real-time dashboard counts directly from MySQL tables."""
    status_counts = dict(
        db.query(Machine.operational_status, func.count(Machine.id))
        .group_by(Machine.operational_status)
        .all()
    )

    total_machines = sum(status_counts.values())
    healthy_machines = status_counts.get("healthy", 0)
    warning_machines = status_counts.get("warning", 0)
    critical_machines = status_counts.get("critical", 0)
    offline_machines = status_counts.get("offline", 0)

    active_alerts = (
        db.query(func.count(Alert.id))
        .filter(Alert.status.in_(["open", "acknowledged"]))
        .scalar()
        or 0
    )

    pending_maintenance_tasks = (
        db.query(func.count(MaintenanceRecord.id))
        .filter(MaintenanceRecord.status.in_(["pending", "in_progress"]))
        .scalar()
        or 0
    )

    total_recorded_predictions = db.query(func.count(Prediction.id)).scalar() or 0

    return DashboardSummaryResponse(
        total_machines=total_machines,
        healthy_machines=healthy_machines,
        warning_machines=warning_machines,
        critical_machines=critical_machines,
        offline_machines=offline_machines,
        active_alerts=active_alerts,
        pending_maintenance_tasks=pending_maintenance_tasks,
        total_recorded_predictions=total_recorded_predictions,
    )


def get_recent_alerts(db: Session, limit: int = 10) -> List[Alert]:
    return (
        db.query(Alert)
        .order_by(Alert.created_at.desc(), Alert.id.desc())
        .limit(limit)
        .all()
    )


def get_machine_status_overview(db: Session, limit: int = 20) -> List[MachineStatusItem]:
    machines = (
        db.query(Machine)
        .order_by(Machine.updated_at.desc(), Machine.id.asc())
        .limit(limit)
        .all()
    )
    return [
        MachineStatusItem(
            id=m.id,
            machine_code=m.machine_code,
            machine_name=m.machine_name,
            machine_type=m.machine_type,
            location=m.location,
            operational_status=m.operational_status,
            updated_at=m.updated_at,
        )
        for m in machines
    ]


def get_recent_activity(db: Session, limit: int = 15) -> List[RecentActivityItem]:
    """Aggregate latest alerts, predictions, anomalies, and maintenance records."""
    activities: List[RecentActivityItem] = []

    for alert in (
        db.query(Alert)
        .order_by(Alert.created_at.desc())
        .limit(limit)
        .all()
    ):
        activities.append(
            RecentActivityItem(
                activity_type="alert",
                reference_id=alert.id,
                machine_id=alert.machine_id,
                summary=f"[{alert.severity.upper()}] {alert.alert_type}: {alert.message}",
                timestamp=alert.created_at,
            )
        )

    for pred in (
        db.query(Prediction)
        .order_by(Prediction.created_at.desc())
        .limit(limit)
        .all()
    ):
        activities.append(
            RecentActivityItem(
                activity_type="prediction",
                reference_id=pred.id,
                machine_id=pred.machine_id,
                summary=f"Prediction ({pred.prediction_type}): {pred.predicted_result} [{pred.risk_category}]",
                timestamp=pred.created_at,
            )
        )

    for anom in (
        db.query(Anomaly)
        .order_by(Anomaly.detected_at.desc())
        .limit(limit)
        .all()
    ):
        activities.append(
            RecentActivityItem(
                activity_type="anomaly",
                reference_id=anom.id,
                machine_id=anom.machine_id,
                summary=f"Anomaly [{anom.severity}]: {anom.description}",
                timestamp=anom.detected_at,
            )
        )

    for maint in (
        db.query(MaintenanceRecord)
        .order_by(MaintenanceRecord.created_at.desc())
        .limit(limit)
        .all()
    ):
        activities.append(
            RecentActivityItem(
                activity_type="maintenance",
                reference_id=maint.id,
                machine_id=maint.machine_id,
                summary=f"Maintenance ({maint.status}): {maint.issue_description}",
                timestamp=maint.created_at,
            )
        )

    activities.sort(key=lambda item: item.timestamp, reverse=True)
    return activities[:limit]
