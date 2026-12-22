from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class SensorReadingCreate(BaseModel):
    machine_id: int = Field(..., gt=0)
    air_temperature: float = Field(..., ge=-50.0, le=200.0, description="Air temperature in °C")
    process_temperature: float = Field(..., ge=-50.0, le=500.0, description="Process temperature in °C")
    rotational_speed: float = Field(..., ge=0.0, le=20000.0, description="Rotational speed in RPM")
    torque: float = Field(..., ge=0.0, le=5000.0, description="Torque in Nm")
    tool_wear: float = Field(..., ge=0.0, le=10000.0, description="Tool wear in minutes")
    vibration: Optional[float] = Field(
        None,
        ge=0.0,
        le=500.0,
        description="Optional vibration reading (not a standard AI4I dataset feature)",
    )
    recorded_at: Optional[datetime] = None


class SensorReadingResponse(BaseModel):
    id: int
    machine_id: int
    air_temperature: float
    process_temperature: float
    rotational_speed: float
    torque: float
    tool_wear: float
    vibration: Optional[float] = None
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedSensorReadingsResponse(BaseModel):
    items: List[SensorReadingResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
