from pydantic import BaseModel, Field
from datetime import date, datetime
from typing import Optional


class ChangeRequestCreate(BaseModel):
    plot_id: Optional[int] = None
    request_type: str
    description: str = Field(min_length=5)
    requested_date: Optional[date] = None


class ChangeRequestResponse(BaseModel):
    request_id: int
    farmer_id: int
    plot_id: Optional[int]
    request_type: str
    description: str
    requested_date: Optional[date]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True