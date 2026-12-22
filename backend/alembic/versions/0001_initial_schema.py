"""Initial MaintAI schema with all six core tables.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-22 12:58:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "machines",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_code", sa.String(length=50), nullable=False),
        sa.Column("machine_name", sa.String(length=150), nullable=False),
        sa.Column("machine_type", sa.String(length=100), nullable=False),
        sa.Column("location", sa.String(length=150), nullable=False),
        sa.Column("installation_date", sa.Date(), nullable=False),
        sa.Column("operational_status", sa.String(length=30), nullable=False, server_default="healthy"),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("machine_code"),
    )
    op.create_index(op.f("ix_machines_id"), "machines", ["id"], unique=False)
    op.create_index(op.f("ix_machines_machine_code"), "machines", ["machine_code"], unique=True)
    op.create_index(op.f("ix_machines_machine_type"), "machines", ["machine_type"], unique=False)
    op.create_index(op.f("ix_machines_operational_status"), "machines", ["operational_status"], unique=False)

    op.create_table(
        "sensor_readings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_id", sa.Integer(), nullable=False),
        sa.Column("air_temperature", sa.Float(), nullable=False),
        sa.Column("process_temperature", sa.Float(), nullable=False),
        sa.Column("rotational_speed", sa.Float(), nullable=False),
        sa.Column("torque", sa.Float(), nullable=False),
        sa.Column("tool_wear", sa.Float(), nullable=False),
        sa.Column("vibration", sa.Float(), nullable=True),
        sa.Column("recorded_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["machine_id"], ["machines.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_sensor_readings_id"), "sensor_readings", ["id"], unique=False)
    op.create_index(op.f("ix_sensor_readings_machine_id"), "sensor_readings", ["machine_id"], unique=False)
    op.create_index(op.f("ix_sensor_readings_recorded_at"), "sensor_readings", ["recorded_at"], unique=False)

    op.create_table(
        "predictions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_id", sa.Integer(), nullable=False),
        sa.Column("prediction_type", sa.String(length=80), nullable=False),
        sa.Column("predicted_result", sa.String(length=150), nullable=False),
        sa.Column("failure_probability", sa.Float(), nullable=True),
        sa.Column("risk_category", sa.String(length=30), nullable=False),
        sa.Column("model_name", sa.String(length=100), nullable=False),
        sa.Column("model_version", sa.String(length=50), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["machine_id"], ["machines.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_predictions_id"), "predictions", ["id"], unique=False)
    op.create_index(op.f("ix_predictions_machine_id"), "predictions", ["machine_id"], unique=False)
    op.create_index(op.f("ix_predictions_prediction_type"), "predictions", ["prediction_type"], unique=False)
    op.create_index(op.f("ix_predictions_risk_category"), "predictions", ["risk_category"], unique=False)
    op.create_index(op.f("ix_predictions_created_at"), "predictions", ["created_at"], unique=False)

    op.create_table(
        "anomalies",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_id", sa.Integer(), nullable=False),
        sa.Column("sensor_reading_id", sa.Integer(), nullable=True),
        sa.Column("anomaly_score", sa.Float(), nullable=True),
        sa.Column("severity", sa.String(length=30), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("detected_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="open"),
        sa.ForeignKeyConstraint(["machine_id"], ["machines.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["sensor_reading_id"], ["sensor_readings.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_anomalies_id"), "anomalies", ["id"], unique=False)
    op.create_index(op.f("ix_anomalies_machine_id"), "anomalies", ["machine_id"], unique=False)
    op.create_index(op.f("ix_anomalies_sensor_reading_id"), "anomalies", ["sensor_reading_id"], unique=False)
    op.create_index(op.f("ix_anomalies_severity"), "anomalies", ["severity"], unique=False)
    op.create_index(op.f("ix_anomalies_detected_at"), "anomalies", ["detected_at"], unique=False)
    op.create_index(op.f("ix_anomalies_status"), "anomalies", ["status"], unique=False)

    op.create_table(
        "maintenance_records",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_id", sa.Integer(), nullable=False),
        sa.Column("issue_description", sa.Text(), nullable=False),
        sa.Column("maintenance_type", sa.String(length=60), nullable=False),
        sa.Column("priority", sa.String(length=30), nullable=False),
        sa.Column("assigned_to", sa.String(length=100), nullable=True),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="pending"),
        sa.Column("resolution_notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["machine_id"], ["machines.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_maintenance_records_id"), "maintenance_records", ["id"], unique=False)
    op.create_index(op.f("ix_maintenance_records_machine_id"), "maintenance_records", ["machine_id"], unique=False)
    op.create_index(op.f("ix_maintenance_records_priority"), "maintenance_records", ["priority"], unique=False)
    op.create_index(op.f("ix_maintenance_records_due_date"), "maintenance_records", ["due_date"], unique=False)
    op.create_index(op.f("ix_maintenance_records_status"), "maintenance_records", ["status"], unique=False)

    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("machine_id", sa.Integer(), nullable=False),
        sa.Column("alert_type", sa.String(length=100), nullable=False),
        sa.Column("severity", sa.String(length=30), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="open"),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("resolved_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["machine_id"], ["machines.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_alerts_id"), "alerts", ["id"], unique=False)
    op.create_index(op.f("ix_alerts_machine_id"), "alerts", ["machine_id"], unique=False)
    op.create_index(op.f("ix_alerts_severity"), "alerts", ["severity"], unique=False)
    op.create_index(op.f("ix_alerts_status"), "alerts", ["status"], unique=False)
    op.create_index(op.f("ix_alerts_created_at"), "alerts", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_table("alerts")
    op.drop_table("maintenance_records")
    op.drop_table("anomalies")
    op.drop_table("predictions")
    op.drop_table("sensor_readings")
    op.drop_table("machines")
