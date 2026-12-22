from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class SensorReading(Base):
    """Time-series sensor reading for a monitored machine.

    Note: `vibration` is an optional sensor and is not part of the standard AI4I dataset.
    """

    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(
        Integer,
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    air_temperature = Column(Float, nullable=False)
    process_temperature = Column(Float, nullable=False)
    rotational_speed = Column(Float, nullable=False)
    torque = Column(Float, nullable=False)
    tool_wear = Column(Float, nullable=False)
    vibration = Column(Float, nullable=True)
    recorded_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)

    machine = relationship("Machine", back_populates="sensor_readings")
    anomalies = relationship("Anomaly", back_populates="sensor_reading")
