from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.allocation import (
    AllocationRecord,
    AllocationRound,
    FairnessRule,
    WaterDebt,
)
from app.models.farmer import Farmer
from app.models.plot import Plot
from app.models.water_source import WaterSource
from app.schemas.allocation import (
    AllocationRecordResponse,
    AllocationRoundResponse,
    AllocationRunRequest,
    FairnessRuleBase,
    FairnessRuleResponse,
    FairnessRuleUpdate,
    PlotDemandInput,
    WhatIfRequest,
    WhatIfResponse,
)
from app.services.allocation_engine import (
    run_jalsetu_allocation,
    run_what_if_simulation,
)

router = APIRouter(prefix="/allocations", tags=["Water Allocation & Fairness"])


def _get_or_create_rules(db: Session, water_source_id: int) -> FairnessRule:
    rule = (
        db.query(FairnessRule)
        .filter(FairnessRule.water_source_id == water_source_id)
        .first()
    )
    if not rule:
        rule = FairnessRule(water_source_id=water_source_id)
        db.add(rule)
        db.commit()
        db.refresh(rule)
    return rule


def _load_plots_for_source(db: Session, source: WaterSource) -> List[PlotDemandInput]:
    """Load plots in the same village as the water source with default demand/criticality."""
    rows = (
        db.query(Plot, Farmer)
        .join(Farmer, Plot.farmer_id == Farmer.farmer_id)
        .filter(Plot.village == source.village)
        .all()
    )
    inputs: List[PlotDemandInput] = []
    for plot, farmer in rows:
        # Default heuristic if Module 2 demand/criticality is not passed explicitly
        est_demand = round(plot.area_acres * 4000.0, 2)
        inputs.append(
            PlotDemandInput(
                farmer_id=farmer.farmer_id,
                farmer_name=farmer.full_name,
                plot_id=plot.plot_id,
                plot_name=plot.plot_name,
                area_acres=plot.area_acres,
                crop_type=plot.crop_type,
                demand_litres=est_demand,
                criticality_score=0.5,
            )
        )
    return inputs


@router.get("/rules/{water_source_id}", response_model=FairnessRuleResponse)
def get_fairness_rules(water_source_id: int, db: Session = Depends(get_db)):
    source = db.query(WaterSource).filter(WaterSource.source_id == water_source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")
    return _get_or_create_rules(db, water_source_id)


@router.put("/rules/{water_source_id}", response_model=FairnessRuleResponse)
def update_fairness_rules(
    water_source_id: int,
    payload: FairnessRuleUpdate,
    db: Session = Depends(get_db),
):
    source = db.query(WaterSource).filter(WaterSource.source_id == water_source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    rule = _get_or_create_rules(db, water_source_id)
    for field, value in payload.model_dump().items():
        setattr(rule, field, value)
    db.commit()
    db.refresh(rule)
    return rule


@router.post("/run", response_model=AllocationRoundResponse)
def run_allocation(payload: AllocationRunRequest, db: Session = Depends(get_db)):
    source = (
        db.query(WaterSource)
        .filter(WaterSource.source_id == payload.water_source_id)
        .first()
    )
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    available = (
        payload.available_water_litres
        if payload.available_water_litres is not None
        else source.available_water_litres
    )
    plots = payload.plot_demands or _load_plots_for_source(db, source)
    if not plots:
        raise HTTPException(status_code=400, detail="No plots found for this water source")

    rule_row = _get_or_create_rules(db, source.source_id)
    rules = FairnessRuleBase.model_validate(rule_row, from_attributes=True)

    debt_rows = (
        db.query(WaterDebt)
        .filter(WaterDebt.water_source_id == source.source_id)
        .all()
    )
    debts_by_plot: Dict[int, float] = {d.plot_id: d.debt_litres for d in debt_rows}

    records = run_jalsetu_allocation(plots, available, debts_by_plot, rules)

    round_row = AllocationRound(
        water_source_id=source.source_id,
        available_water_litres=available,
        total_demand_litres=round(sum(p.demand_litres for p in plots), 2),
        total_allocated_litres=round(sum(r.allocated_litres for r in records), 2),
        trigger_reason=payload.trigger_reason,
    )
    db.add(round_row)
    db.commit()
    db.refresh(round_row)

    debt_map = {d.plot_id: d for d in debt_rows}
    saved_records: List[AllocationRecordResponse] = []

    for rec in records:
        db_rec = AllocationRecord(
            round_id=round_row.round_id,
            farmer_id=rec.farmer_id,
            plot_id=rec.plot_id,
            demand_litres=rec.demand_litres,
            criticality_score=rec.criticality_score,
            debt_before_litres=rec.debt_before_litres,
            min_share_litres=rec.min_share_litres,
            priority_share_litres=rec.priority_share_litres,
            allocated_litres=rec.allocated_litres,
            debt_after_litres=rec.debt_after_litres,
            priority_score=rec.priority_score,
            explanation=rec.explanation,
        )
        db.add(db_rec)

        if rec.plot_id in debt_map:
            debt_map[rec.plot_id].debt_litres = rec.debt_after_litres
        else:
            db.add(
                WaterDebt(
                    farmer_id=rec.farmer_id,
                    plot_id=rec.plot_id,
                    water_source_id=source.source_id,
                    debt_litres=rec.debt_after_litres,
                )
            )
        saved_records.append(rec)

    db.commit()

    return AllocationRoundResponse(
        round_id=round_row.round_id,
        water_source_id=round_row.water_source_id,
        available_water_litres=round_row.available_water_litres,
        total_demand_litres=round_row.total_demand_litres,
        total_allocated_litres=round_row.total_allocated_litres,
        trigger_reason=round_row.trigger_reason,
        created_at=round_row.created_at,
        records=saved_records,
    )


@router.get("/rounds/{water_source_id}", response_model=List[AllocationRoundResponse])
def list_allocation_rounds(water_source_id: int, db: Session = Depends(get_db)):
    rounds = (
        db.query(AllocationRound)
        .filter(AllocationRound.water_source_id == water_source_id)
        .order_by(AllocationRound.round_id.desc())
        .limit(10)
        .all()
    )
    response: List[AllocationRoundResponse] = []
    for rnd in rounds:
        recs = (
            db.query(AllocationRecord)
            .filter(AllocationRecord.round_id == rnd.round_id)
            .all()
        )
        rec_responses = [
            AllocationRecordResponse(
                record_id=r.record_id,
                farmer_id=r.farmer_id,
                plot_id=r.plot_id,
                demand_litres=r.demand_litres,
                criticality_score=r.criticality_score,
                debt_before_litres=r.debt_before_litres,
                min_share_litres=r.min_share_litres,
                priority_share_litres=r.priority_share_litres,
                allocated_litres=r.allocated_litres,
                debt_after_litres=r.debt_after_litres,
                priority_score=r.priority_score,
                satisfaction_percent=round(
                    (r.allocated_litres / r.demand_litres * 100.0)
                    if r.demand_litres > 0
                    else 100.0,
                    1,
                ),
                explanation=r.explanation,
            )
            for r in recs
        ]
        response.append(
            AllocationRoundResponse(
                round_id=rnd.round_id,
                water_source_id=rnd.water_source_id,
                available_water_litres=rnd.available_water_litres,
                total_demand_litres=rnd.total_demand_litres,
                total_allocated_litres=rnd.total_allocated_litres,
                trigger_reason=rnd.trigger_reason,
                created_at=rnd.created_at,
                records=rec_responses,
            )
        )
    return response


@router.get("/debts/{water_source_id}")
def get_water_debts(water_source_id: int, db: Session = Depends(get_db)):
    debts = (
        db.query(WaterDebt)
        .filter(WaterDebt.water_source_id == water_source_id)
        .all()
    )
    return [
        {
            "farmer_id": d.farmer_id,
            "plot_id": d.plot_id,
            "debt_litres": d.debt_litres,
            "updated_at": d.updated_at,
        }
        for d in debts
    ]


@router.post("/simulate", response_model=WhatIfResponse)
def simulate_what_if(payload: WhatIfRequest, db: Session = Depends(get_db)):
    plots = payload.plot_demands
    debts_by_plot: Dict[int, float] = {}
    rules = payload.rules or FairnessRuleBase()

    if not plots and payload.water_source_id is not None:
        source = (
            db.query(WaterSource)
            .filter(WaterSource.source_id == payload.water_source_id)
            .first()
        )
        if not source:
            raise HTTPException(status_code=404, detail="Water source not found")
        plots = _load_plots_for_source(db, source)
        rule_row = _get_or_create_rules(db, source.source_id)
        if payload.rules is None:
            rules = FairnessRuleBase.model_validate(rule_row, from_attributes=True)
        debt_rows = (
            db.query(WaterDebt)
            .filter(WaterDebt.water_source_id == source.source_id)
            .all()
        )
        debts_by_plot = {d.plot_id: d.debt_litres for d in debt_rows}

    if not plots:
        raise HTTPException(status_code=400, detail="Provide plot_demands or a valid water_source_id")

    total_demand = sum(p.demand_litres for p in plots)
    levels = payload.water_levels_litres or [
        round(total_demand * 0.25, 2),
        round(total_demand * 0.50, 2),
        round(total_demand * 0.75, 2),
        round(total_demand * 1.00, 2),
    ]

    scenarios = run_what_if_simulation(plots, levels, debts_by_plot, rules)
    return WhatIfResponse(scenarios=scenarios)
