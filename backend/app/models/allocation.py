from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Text
from sqlalchemy.sql import func
from app.db.database import Base


class FairnessRule(Base):
    __tablename__ = "fairness_rules"

    rule_id = Column(Integer, primary_key=True, index=True)
    water_source_id = Column(Integer, ForeignKey("water_sources.source_id"), nullable=False, unique=True)

    # Minimum guaranteed share as a fraction of demand (e.g., 0.30 = 30%)
    min_share_percent = Column(Float, nullable=False, default=30.0)
    # Maximum cap as a fraction of demand (e.g., 100.0 = 100%)
    max_share_cap_percent = Column(Float, nullable=False, default=100.0)

    # Priority weights (0.0 to 1.0)
    criticality_weight = Column(Float, nullable=False, default=0.6)
    debt_weight = Column(Float, nullable=False, default=0.4)

    # Small farmer equity bonus
    small_farmer_bonus_enabled = Column(Boolean, nullable=False, default=True)
    small_farmer_threshold_acres = Column(Float, nullable=False, default=2.0)
    small_farmer_bonus_weight = Column(Float, nullable=False, default=0.15)

    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class AllocationRound(Base):
    __tablename__ = "allocation_rounds"

    round_id = Column(Integer, primary_key=True, index=True)
    water_source_id = Column(Integer, ForeignKey("water_sources.source_id"), nullable=False)
    available_water_litres = Column(Float, nullable=False)
    total_demand_litres = Column(Float, nullable=False)
    total_allocated_litres = Column(Float, nullable=False)
    trigger_reason = Column(String(100), nullable=False, default="scheduled")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AllocationRecord(Base):
    __tablename__ = "allocation_records"

    record_id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("allocation_rounds.round_id"), nullable=False, index=True)
    farmer_id = Column(Integer, ForeignKey("farmers.farmer_id"), nullable=False)
    plot_id = Column(Integer, ForeignKey("plots.plot_id"), nullable=False)

    demand_litres = Column(Float, nullable=False)
    criticality_score = Column(Float, nullable=False)
    debt_before_litres = Column(Float, nullable=False, default=0.0)

    min_share_litres = Column(Float, nullable=False)
    priority_share_litres = Column(Float, nullable=False)
    allocated_litres = Column(Float, nullable=False)
    debt_after_litres = Column(Float, nullable=False, default=0.0)

    priority_score = Column(Float, nullable=False)
    explanation = Column(Text, nullable=False)


class WaterDebt(Base):
    __tablename__ = "water_debts"

    debt_id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("farmers.farmer_id"), nullable=False)
    plot_id = Column(Integer, ForeignKey("plots.plot_id"), nullable=False, unique=True)
    water_source_id = Column(Integer, ForeignKey("water_sources.source_id"), nullable=False)
    debt_litres = Column(Float, nullable=False, default=0.0)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
