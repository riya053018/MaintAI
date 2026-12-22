from datetime import datetime
from typing import List

from pydantic import BaseModel


class DashboardSummaryResponse(BaseModel):
    total_machines: int
    healthy_machines: int
    warning_machines: int
    critical_machines: int
    offline_machines: int
    active_alerts: int
    pending_maintenance_tasks: int
    total_recorded_predictions: int


class MachineStatusItem(BaseModel):
    id: int
    machine_code: str
    machine_name: str
    machine_type: str
    location: str
    operational_status: str
    updated_at: datetime


class RecentActivityItem(BaseModel):
    activity_type: str
    reference_id: int
    machine_id: int
    summary: str
    timestamp: datetime
