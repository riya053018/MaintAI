from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class AnomalySeverity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class AnomalyStatus(str, Enum):
    open = "open"
    acknowledged = "acknowledged"
    investigating = "investigating"
    resolved = "resolved"


class AnomalyCreate(BaseModel):
    machine_id: int = Field(..., gt=0)
    sensor_reading_id: Optional[int] = Field(None, gt=0)
    anomaly_score: Optional[float] = None
    severity: AnomalySeverity
    description: str = Field(..., min_length=3, max_length=2000)
    status: AnomalyStatus = AnomalyStatus.open


class AnomalyStatusUpdate(BaseModel):
    status: AnomalyStatus


class AnomalyResponse(BaseModel):
    id: int
    machine_id: int
    sensor_reading_id: Optional[int] = None
    anomaly_score: Optional[float] = None
    severity: str
    description: str
    detected_at: datetime
    status: str

    model_config = ConfigDict(from_attributes=True)


class PaginatedAnomaliesResponse(BaseModel):
    items: List[AnomalyResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
