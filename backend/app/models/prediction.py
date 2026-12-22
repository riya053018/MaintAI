from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class Prediction(Base):
    """Stored ML prediction record for a machine (populated in future ML phases)."""

    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(
        Integer,
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    prediction_type = Column(String(80), nullable=False, index=True)
    predicted_result = Column(String(150), nullable=False)
    failure_probability = Column(Float, nullable=True)
    risk_category = Column(String(30), nullable=False, index=True)
    model_name = Column(String(100), nullable=False)
    model_version = Column(String(50), nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)

    machine = relationship("Machine", back_populates="predictions")
