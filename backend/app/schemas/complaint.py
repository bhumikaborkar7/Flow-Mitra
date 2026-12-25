from pydantic import BaseModel, Field
from datetime import datetime


class ComplaintCreate(BaseModel):
    category: str
    description: str = Field(min_length=5)


class ComplaintResponse(BaseModel):
    complaint_id: int
    farmer_id: int
    category: str
    description: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True