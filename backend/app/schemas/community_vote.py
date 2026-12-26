# PATH: app/schemas/community_vote.py
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ProposalCreate(BaseModel):
    water_source_id: int
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5)
    min_share_percent: Optional[float] = Field(default=None, ge=0, le=100)
    criticality_weight: Optional[float] = Field(default=None, ge=0, le=1)
    debt_weight: Optional[float] = Field(default=None, ge=0, le=1)


class ProposalResponse(BaseModel):
    proposal_id: int
    water_source_id: int
    proposed_by: int
    proposed_by_name: Optional[str] = None
    title: str
    description: str
    min_share_percent: Optional[float] = None
    criticality_weight: Optional[float] = None
    debt_weight: Optional[float] = None
    status: str
    yes_votes: int = 0
    no_votes: int = 0
    my_vote: Optional[str] = None
    created_at: datetime
    closed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VoteCast(BaseModel):
    choice: str = Field(pattern="^(yes|no)$")


class ProposalCloseRequest(BaseModel):
    # If true and the vote passed (more yes than no), the proposal's
    # non-null fields are applied to the water source's FairnessRule.
    apply_if_passed: bool = True