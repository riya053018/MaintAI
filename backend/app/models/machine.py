from sqlalchemy import Column, Date, DateTime, Integer, String, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class Machine(Base):
    """Industrial machine asset monitored by MaintAI."""

    __tablename__ = "machines"

    id = Column(Integer, primary_key=True, index=True)
    machine_code = Column(String(50), unique=True, nullable=False, index=True)
    machine_name = Column(String(150), nullable=False)
    machine_type = Column(String(100), nullable=False, index=True)
    location = Column(String(150), nullable=False)
    installation_date = Column(Date, nullable=False)
    operational_status = Column(String(30), nullable=False, default="healthy", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    sensor_readings = relationship(
        "SensorReading",
        back_populates="machine",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    predictions = relationship(
        "Prediction",
        back_populates="machine",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    anomalies = relationship(
        "Anomaly",
        back_populates="machine",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    maintenance_records = relationship(
        "MaintenanceRecord",
        back_populates="machine",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    alerts = relationship(
        "Alert",
        back_populates="machine",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
