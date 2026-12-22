from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class OperationalStatus(str, Enum):
    healthy = "healthy"
    warning = "warning"
    critical = "critical"
    offline = "offline"


class MachineBase(BaseModel):
    machine_code: str = Field(..., min_length=2, max_length=50, description="Unique machine identifier")
    machine_name: str = Field(..., min_length=2, max_length=150)
    machine_type: str = Field(..., min_length=2, max_length=100)
    location: str = Field(..., min_length=2, max_length=150)
    installation_date: date
    operational_status: OperationalStatus = OperationalStatus.healthy


class MachineCreate(MachineBase):
    pass


class MachineUpdate(BaseModel):
    machine_code: Optional[str] = Field(None, min_length=2, max_length=50)
    machine_name: Optional[str] = Field(None, min_length=2, max_length=150)
    machine_type: Optional[str] = Field(None, min_length=2, max_length=100)
    location: Optional[str] = Field(None, min_length=2, max_length=150)
    installation_date: Optional[date] = None
    operational_status: Optional[OperationalStatus] = None


class MachineResponse(MachineBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedMachinesResponse(BaseModel):
    items: List[MachineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
