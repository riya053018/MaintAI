from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class FailurePredictionRequest(BaseModel):
    machine_id: Optional[int] = Field(None, gt=0)
    machine_type: Literal["L", "M", "H"] = "M"
    air_temperature: float = Field(..., ge=150.0, le=600.0, description="Air temperature in Kelvin (K)")
    process_temperature: float = Field(..., ge=150.0, le=700.0, description="Process temperature in Kelvin (K)")
    rotational_speed: float = Field(..., ge=0.0, le=20000.0)
    torque: float = Field(..., ge=0.0, le=5000.0)
    tool_wear: float = Field(..., ge=0.0, le=10000.0)
    save_record: bool = True


class ShapContributionItem(BaseModel):
    feature: str
    shap_value: float
    impact_direction: str


class FailurePredictionResponse(BaseModel):
    failure_prediction: int
    failure_probability: float
    risk_level: str
    model_name: str
    threshold_used: float
    shap_base_value: float
    shap_output_space: str
    feature_contributions: List[ShapContributionItem]
    saved_prediction_id: Optional[int] = None
    disclaimer: str


class AnomalyDetectionRequest(BaseModel):
    machine_id: Optional[int] = Field(None, gt=0)
    air_temperature: float = Field(..., ge=-50.0, le=500.0)
    process_temperature: float = Field(..., ge=-50.0, le=600.0)
    rotational_speed: float = Field(..., ge=0.0, le=20000.0)
    torque: float = Field(..., ge=0.0, le=5000.0)
    tool_wear: float = Field(..., ge=0.0, le=10000.0)
    save_record: bool = True


class AnomalyDetectionResponse(BaseModel):
    anomaly_detected: bool
    status: str
    anomaly_score: float
    score_interpretation: str
    model_name: str
    saved_anomaly_id: Optional[int] = None
