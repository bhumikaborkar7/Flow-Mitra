from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime
from sqlalchemy.sql import func

from app.db.database import Base


class IrrigationTurn(Base):
    """One irrigation slot generated from an allocation round."""

    __tablename__ = "irrigation_turns"

    turn_id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("allocation_rounds.round_id"), nullable=True, index=True)
    water_source_id = Column(Integer, ForeignKey("water_sources.source_id"), nullable=False, index=True)
    farmer_id = Column(Integer, ForeignKey("farmers.farmer_id"), nullable=False, index=True)
    plot_id = Column(Integer, ForeignKey("plots.plot_id"), nullable=False)

    allocated_litres = Column(Float, nullable=False)
    canal_capacity_lpm = Column(Float, nullable=False)
    duration_minutes = Column(Float, nullable=False)
    scheduled_start = Column(DateTime(timezone=True), nullable=False)
    scheduled_end = Column(DateTime(timezone=True), nullable=False)
    farmer_availability_window = Column(String(100), nullable=False)

    # draft -> published -> confirmed -> completed; missed is reported by a farmer.
    status = Column(String(30), nullable=False, default="draft")
    confirmation_note = Column(Text, nullable=True)
    missed_reason = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
