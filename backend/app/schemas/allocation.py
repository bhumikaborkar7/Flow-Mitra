from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class FairnessRuleBase(BaseModel):
    min_share_percent: float = Field(30.0, ge=0.0, le=100.0)
    max_share_cap_percent: float = Field(100.0, ge=10.0, le=150.0)
    criticality_weight: float = Field(0.6, ge=0.0, le=1.0)
    debt_weight: float = Field(0.4, ge=0.0, le=1.0)
    small_farmer_bonus_enabled: bool = True
    small_farmer_threshold_acres: float = Field(2.0, gt=0.0)
    small_farmer_bonus_weight: float = Field(0.15, ge=0.0, le=1.0)


class FairnessRuleUpdate(FairnessRuleBase):
    pass


class FairnessRuleResponse(FairnessRuleBase):
    rule_id: int
    water_source_id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PlotDemandInput(BaseModel):
    farmer_id: int
    farmer_name: str = "Farmer"
    plot_id: int
    plot_name: str = "Plot"
    area_acres: float = Field(..., gt=0.0)
    crop_type: str = "Wheat"
    demand_litres: float = Field(..., ge=0.0)
    criticality_score: float = Field(0.5, ge=0.0, le=1.0)


class AllocationRunRequest(BaseModel):
    water_source_id: int
    trigger_reason: str = "manual_allocation"
    available_water_litres: Optional[float] = Field(None, ge=0.0)
    plot_demands: Optional[List[PlotDemandInput]] = None
    # Scheduling settings used to create a draft automatically after allocation.
    schedule_date: Optional[date] = None
    schedule_day_start_time: str = "06:00"
    schedule_day_end_time: str = "18:00"
    canal_capacity_litres_per_hour: float = Field(1500.0, gt=0)


class AllocationRecordResponse(BaseModel):
    record_id: Optional[int] = None
    farmer_id: int
    farmer_name: Optional[str] = None
    plot_id: int
    plot_name: Optional[str] = None
    demand_litres: float
    criticality_score: float
    debt_before_litres: float
    min_share_litres: float
    priority_share_litres: float
    allocated_litres: float
    debt_after_litres: float
    priority_score: float
    satisfaction_percent: float
    explanation: str

    class Config:
        from_attributes = True


class AllocationRoundResponse(BaseModel):
    round_id: int
    water_source_id: int
    available_water_litres: float
    total_demand_litres: float
    total_allocated_litres: float
    trigger_reason: str
    created_at: Optional[datetime] = None
    records: List[AllocationRecordResponse] = []
    generated_schedule_count: Optional[int] = None
    unscheduled_plot_count: Optional[int] = None

    class Config:
        from_attributes = True


class WhatIfRequest(BaseModel):
    water_source_id: Optional[int] = None
    plot_demands: Optional[List[PlotDemandInput]] = None
    water_levels_litres: Optional[List[float]] = None
    rules: Optional[FairnessRuleBase] = None


class SimulationFarmerResult(BaseModel):
    farmer_id: int
    farmer_name: str
    plot_id: int
    plot_name: str
    demand_litres: float
    criticality_score: float
    equal_share_litres: float
    jalsetu_share_litres: float
    equal_satisfaction_percent: float
    jalsetu_satisfaction_percent: float
    explanation: str


class SimulationScenarioResult(BaseModel):
    available_water_litres: float
    total_demand_litres: float
    equal_total_allocated: float
    jalsetu_total_allocated: float
    equal_avg_satisfaction_percent: float
    jalsetu_avg_satisfaction_percent: float
    equal_critical_satisfaction_percent: float
    jalsetu_critical_satisfaction_percent: float
    equal_gini_index: float
    jalsetu_gini_index: float
    farmers: List[SimulationFarmerResult]


class WhatIfResponse(BaseModel):
    scenarios: List[SimulationScenarioResult]
