# PATH: app/api/v1/community.py
"""
Module 4 - Future scope: voting on community water-sharing rules.

Farmers propose a change to a water source's fairness rule and vote on it;
the coordinator closes the vote and, if it passed, applies it to the live
FairnessRule used by the allocation engine.

Same temporary no-auth note as the rest of the coordinator-facing endpoints
in this module: there is no coordinator/admin role in the database yet.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.allocation import FairnessRule
from app.models.community_vote import RuleProposal, RuleVote
from app.models.farmer import Farmer
from app.models.water_source import WaterSource
from app.schemas.community_vote import (
    ProposalCloseRequest,
    ProposalCreate,
    ProposalResponse,
    VoteCast,
)
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/community", tags=["Community Voting"])


@router.post("/proposals", response_model=ProposalResponse, status_code=201)
def create_proposal(
    payload: ProposalCreate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer),
):
    source = (
        db.query(WaterSource)
        .filter(WaterSource.source_id == payload.water_source_id)
        .first()
    )
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    proposal = RuleProposal(
        water_source_id=payload.water_source_id,
        proposed_by=farmer.farmer_id,
        title=payload.title,
        description=payload.description,
        min_share_percent=payload.min_share_percent,
        criticality_weight=payload.criticality_weight,
        debt_weight=payload.debt_weight,
    )
    db.add(proposal)
    db.commit()
    db.refresh(proposal)
    return _to_response(db, proposal, viewer_farmer_id=farmer.farmer_id)


@router.get("/proposals", response_model=List[ProposalResponse])
def list_proposals(
    water_source_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer),
):
    query = db.query(RuleProposal)
    if water_source_id is not None:
        query = query.filter(RuleProposal.water_source_id == water_source_id)
    if status:
        query = query.filter(RuleProposal.status == status)

    proposals = query.order_by(RuleProposal.created_at.desc()).all()
    return [_to_response(db, p, viewer_farmer_id=farmer.farmer_id) for p in proposals]


@router.post("/proposals/{proposal_id}/vote", response_model=ProposalResponse)
def cast_vote(
    proposal_id: int,
    payload: VoteCast,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer),
):
    proposal = db.query(RuleProposal).filter(RuleProposal.proposal_id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    if proposal.status != "open":  # type: ignore[comparison-overlap]
        raise HTTPException(status_code=400, detail="This vote is closed")

    existing = (
        db.query(RuleVote)
        .filter(RuleVote.proposal_id == proposal_id, RuleVote.farmer_id == farmer.farmer_id)
        .first()
    )
    if existing:
        existing.choice = payload.choice  # type: ignore[assignment]
    else:
        db.add(RuleVote(proposal_id=proposal_id, farmer_id=farmer.farmer_id, choice=payload.choice))

    db.commit()
    return _to_response(db, proposal, viewer_farmer_id=farmer.farmer_id)


# ---------------------------------------------------------------------------
# Coordinator side: close a vote and optionally apply it.
# ---------------------------------------------------------------------------
@router.patch("/proposals/{proposal_id}/close", response_model=ProposalResponse)
def close_proposal(
    proposal_id: int,
    payload: ProposalCloseRequest,
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone

    proposal = db.query(RuleProposal).filter(RuleProposal.proposal_id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    yes_votes, no_votes = _vote_counts(db, proposal_id)
    passed = yes_votes > no_votes

    proposal.status = "passed" if passed else "rejected"  # type: ignore[assignment]
    proposal.closed_at = datetime.now(timezone.utc)  # type: ignore[assignment]

    if passed and payload.apply_if_passed:
        rule = (
            db.query(FairnessRule)
            .filter(FairnessRule.water_source_id == proposal.water_source_id)
            .first()
        )
        if not rule:
            rule = FairnessRule(water_source_id=proposal.water_source_id)
            db.add(rule)

        if proposal.min_share_percent is not None:
            rule.min_share_percent = proposal.min_share_percent  # type: ignore[assignment]
        if proposal.criticality_weight is not None:
            rule.criticality_weight = proposal.criticality_weight  # type: ignore[assignment]
        if proposal.debt_weight is not None:
            rule.debt_weight = proposal.debt_weight  # type: ignore[assignment]

    db.commit()
    db.refresh(proposal)
    return _to_response(db, proposal, viewer_farmer_id=None)


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------
def _vote_counts(db: Session, proposal_id: int) -> tuple[int, int]:
    yes_votes = (
        db.query(RuleVote)
        .filter(RuleVote.proposal_id == proposal_id, RuleVote.choice == "yes")
        .count()
    )
    no_votes = (
        db.query(RuleVote)
        .filter(RuleVote.proposal_id == proposal_id, RuleVote.choice == "no")
        .count()
    )
    return yes_votes, no_votes


def _to_response(
    db: Session, proposal: RuleProposal, viewer_farmer_id: Optional[int]
) -> ProposalResponse:
    yes_votes, no_votes = _vote_counts(db, proposal.proposal_id)  # type: ignore[arg-type]

    my_vote = None
    if viewer_farmer_id is not None:
        mine = (
            db.query(RuleVote)
            .filter(
                RuleVote.proposal_id == proposal.proposal_id,
                RuleVote.farmer_id == viewer_farmer_id,
            )
            .first()
        )
        my_vote = mine.choice if mine else None  # type: ignore[union-attr]

    proposer = db.query(Farmer).filter(Farmer.farmer_id == proposal.proposed_by).first()

    data = ProposalResponse.model_validate(proposal, from_attributes=True)
    data.proposed_by_name = proposer.full_name if proposer else None  # type: ignore[union-attr]
    data.yes_votes = yes_votes
    data.no_votes = no_votes
    data.my_vote = my_vote
    return data