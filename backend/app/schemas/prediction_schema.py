from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class RiskCategory(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class PredictionCreate(BaseModel):
    machine_id: int = Field(..., gt=0)
    prediction_type: str = Field(..., min_length=2, max_length=80)
    predicted_result: str = Field(..., min_length=2, max_length=150)
    failure_probability: Optional[float] = Field(None, ge=0.0, le=1.0)
    risk_category: RiskCategory
    model_name: str = Field(..., min_length=2, max_length=100)
    model_version: str = Field(..., min_length=1, max_length=50)


class PredictionResponse(BaseModel):
    id: int
    machine_id: int
    prediction_type: str
    predicted_result: str
    failure_probability: Optional[float] = None
    risk_category: str
    model_name: str
    model_version: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedPredictionsResponse(BaseModel):
    items: List[PredictionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
