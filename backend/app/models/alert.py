from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class Alert(Base):
    """Operational or predictive alert associated with a machine."""

    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(
        Integer,
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    alert_type = Column(String(100), nullable=False)
    severity = Column(String(30), nullable=False, index=True)
    message = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="open", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)
    resolved_at = Column(DateTime, nullable=True)

    machine = relationship("Machine", back_populates="alerts")
