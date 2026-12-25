
from pydantic import BaseModel, Field


class FarmerCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    phone_number: str = Field(min_length=10, max_length=15)
    password: str = Field(min_length=8)
    village: str = Field(min_length=2, max_length=100)


class FarmerResponse(BaseModel):
    farmer_id: int
    full_name: str
    phone_number: str
    village: str

    class Config:
        from_attributes = True

class FarmerLogin(BaseModel):
    phone_number: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    farmer: FarmerResponse