# PATH: app/models/community_vote.py
"""
Module 4 - Future scope: voting on community water-sharing rules.

A farmer proposes a change to the fairness rule used for a water source
(e.g. "raise the minimum guaranteed share to 40%"); other farmers who share
that source vote yes/no; the coordinator closes the vote, and if it passed,
applies it to the live FairnessRule in one step.
"""

from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.sql import func
from app.db.database import Base


class RuleProposal(Base):
    __tablename__ = "rule_proposals"

    proposal_id = Column(Integer, primary_key=True, index=True)
    water_source_id = Column(Integer, ForeignKey("water_sources.source_id"), nullable=False, index=True)
    proposed_by = Column(Integer, ForeignKey("farmers.farmer_id"), nullable=False)

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)

    # The fairness-rule fields this proposal wants to change. Null = "no
    # change to this field", so a proposal can touch just one knob.
    min_share_percent = Column(Float, nullable=True)
    criticality_weight = Column(Float, nullable=True)
    debt_weight = Column(Float, nullable=True)

    # open -> passed/rejected (closed by the coordinator)
    status = Column(String(20), nullable=False, default="open")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    closed_at = Column(DateTime(timezone=True), nullable=True)


class RuleVote(Base):
    __tablename__ = "rule_votes"
    __table_args__ = (
        UniqueConstraint("proposal_id", "farmer_id", name="uq_one_vote_per_farmer"),
    )

    vote_id = Column(Integer, primary_key=True, index=True)
    proposal_id = Column(Integer, ForeignKey("rule_proposals.proposal_id"), nullable=False, index=True)
    farmer_id = Column(Integer, ForeignKey("farmers.farmer_id"), nullable=False)

    # "yes" or "no"
    choice = Column(String(3), nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())