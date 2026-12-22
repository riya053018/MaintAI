from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class MaintenancePriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class MaintenanceStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"


class MaintenanceCreate(BaseModel):
    machine_id: int = Field(..., gt=0)
    issue_description: str = Field(..., min_length=3, max_length=2000)
    maintenance_type: str = Field(..., min_length=2, max_length=60)
    priority: MaintenancePriority = MaintenancePriority.medium
    assigned_to: Optional[str] = Field(None, max_length=100)
    due_date: Optional[date] = None
    status: MaintenanceStatus = MaintenanceStatus.pending
    resolution_notes: Optional[str] = Field(None, max_length=2000)


class MaintenanceUpdate(BaseModel):
    issue_description: Optional[str] = Field(None, min_length=3, max_length=2000)
    maintenance_type: Optional[str] = Field(None, min_length=2, max_length=60)
    priority: Optional[MaintenancePriority] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    due_date: Optional[date] = None
    status: Optional[MaintenanceStatus] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)


class MaintenanceStatusUpdate(BaseModel):
    status: MaintenanceStatus
    resolution_notes: Optional[str] = Field(None, max_length=2000)


class MaintenanceResponse(BaseModel):
    id: int
    machine_id: int
    issue_description: str
    maintenance_type: str
    priority: str
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    status: str
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedMaintenanceResponse(BaseModel):
    items: List[MaintenanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
