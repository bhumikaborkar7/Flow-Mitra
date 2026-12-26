from datetime import date, time, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class PlotTurnInput(BaseModel):
    farmer_id: int
    farmer_name: str = "Farmer"
    plot_id: int
    plot_name: str = "Plot"
    allocated_litres: float = Field(..., ge=0.0)
    priority_score: float = Field(0.5, ge=0.0, le=1.0)
    earliest_start_time: Optional[str] = None


class TurnGenerateRequest(BaseModel):
    water_source_id: int
    turn_date: date
    day_start_time: str = "06:00"
    day_end_time: str = "18:00"
    canal_capacity_litres_per_hour: Optional[float] = Field(default=1500.0, gt=0)
    plot_turns: List[PlotTurnInput]
    round_id: Optional[int] = None


class TurnResponse(BaseModel):
    turn_id: int
    water_source_id: int
    water_source_name: Optional[str] = None
    farmer_id: int
    farmer_name: Optional[str] = None
    plot_id: int
    plot_name: Optional[str] = None
    crop_type: Optional[str] = None
    round_id: Optional[int] = None
    turn_date: date
    start_time: time
    end_time: time
    scheduled_start: Optional[datetime] = None
    scheduled_end: Optional[datetime] = None
    farmer_availability_window: Optional[str] = None
    duration_minutes: float
    allocated_litres: Optional[float] = None
    priority_score: Optional[float] = None
    status: str
    confirmation_note: Optional[str] = None
    explanation: Optional[str] = None
    missed_reason: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TurnGenerateResponse(BaseModel):
    water_source_id: int
    turn_date: date
    round_id: Optional[int] = None
    turns: List[TurnResponse]
    unscheduled: List[PlotTurnInput] = []
    note: Optional[str] = None


class TurnConfirmPayload(BaseModel):
    note: Optional[str] = Field(default=None, max_length=300)


class MissedTurnReport(BaseModel):
    reason: str = Field(min_length=3, max_length=500)
    request_reschedule: bool = False
