from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class Anomaly(Base):
    """Detected or recorded anomaly event for a machine and optional sensor reading."""

    __tablename__ = "anomalies"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(
        Integer,
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sensor_reading_id = Column(
        Integer,
        ForeignKey("sensor_readings.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    anomaly_score = Column(Float, nullable=True)
    severity = Column(String(30), nullable=False, index=True)
    description = Column(Text, nullable=False)
    detected_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)
    status = Column(String(30), nullable=False, default="open", index=True)

    machine = relationship("Machine", back_populates="anomalies")
    sensor_reading = relationship("SensorReading", back_populates="anomalies")
