from pydantic import BaseModel, Field
from typing import Literal


class WaterSourceCreate(BaseModel):
    source_name: str
    source_type: Literal["canal", "well"]
    total_capacity_litres: float = Field(gt=0)
    available_water_litres: float = Field(ge=0)


class WaterAvailabilityUpdate(BaseModel):
    available_water_litres: float = Field(ge=0)


class WaterSourceResponse(BaseModel):
    source_id: int
    created_by: int
    source_name: str
    source_type: str
    village: str
    total_capacity_litres: float
    available_water_litres: float

    class Config:
        from_attributes = True