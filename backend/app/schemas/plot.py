from pydantic import BaseModel, Field
from datetime import date
from typing import Optional


class PlotCreate(BaseModel):
    plot_name: str
    village: str
    area_acres: float = Field(gt=0)
    crop_type: str
    sowing_date: date
    last_irrigation_date: Optional[date] = None


class PlotResponse(BaseModel):
    plot_id: int
    farmer_id: int
    plot_name: str
    village: str
    area_acres: float
    crop_type: str
    sowing_date: date
    last_irrigation_date: Optional[date] = None

    class Config:
        from_attributes = True