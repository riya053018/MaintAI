from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.database.base import Base


class MaintenanceRecord(Base):
    """Maintenance work order and resolution record for a machine."""

    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(
        Integer,
        ForeignKey("machines.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    issue_description = Column(Text, nullable=False)
    maintenance_type = Column(String(60), nullable=False)
    priority = Column(String(30), nullable=False, index=True)
    assigned_to = Column(String(100), nullable=True)
    due_date = Column(Date, nullable=True, index=True)
    status = Column(String(30), nullable=False, default="pending", index=True)
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    machine = relationship("Machine", back_populates="maintenance_records")
