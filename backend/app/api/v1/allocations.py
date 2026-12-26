from datetime import date, datetime
from zoneinfo import ZoneInfo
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
from app.services.schedule_draft_service import create_draft_schedule
from app.services.allocation_engine import (
    run_jalsetu_allocation,
    run_what_if_simulation,
)
from app.services.crop_engine import analyze_field
from app.services.crop_data import get_crop_profile
from app.services.weather_service import get_weather_forecast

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
    """Build allocation inputs only from real farmer/plot rows in PostgreSQL.

    Crop demand and criticality are calculated from crop, sowing date, last
    irrigation date, area and one shared weather response. No sample farmer IDs
    or client-supplied plot IDs are used by the real allocation endpoint.
    """
    rows = (
        db.query(Plot, Farmer)
        .join(Farmer, Plot.farmer_id == Farmer.farmer_id)
        .filter(Plot.village == source.village)
        .all()
    )
    if not rows:
        return []

    weather = get_weather_forecast()
    inputs: List[PlotDemandInput] = []
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()

    for plot, farmer in rows:
        last_irrigation = plot.last_irrigation_date or plot.sowing_date
        analysis = analyze_field(
            farmer_id=str(farmer.farmer_id),
            crop_type=plot.crop_type,
            sowing_date=plot.sowing_date.isoformat(),
            last_irrigation_date=last_irrigation.isoformat(),
            land_area_acres=plot.area_acres,
            weather_override=weather,
            today=today,
        )
        profile = get_crop_profile(plot.crop_type)
        days_since_irrigation = max(1, (today - last_irrigation).days)
        irrigation_gap = min(days_since_irrigation, profile["ideal_irrigation_gap_days"])
        daily_demand = analysis["water_demand"]["adjusted_demand_liters"]
        demand_litres = round(daily_demand * irrigation_gap, 2)

        inputs.append(
            PlotDemandInput(
                farmer_id=farmer.farmer_id,
                farmer_name=farmer.full_name,
                plot_id=plot.plot_id,
                plot_name=plot.plot_name,
                area_acres=plot.area_acres,
                crop_type=plot.crop_type,
                demand_litres=demand_litres,
                criticality_score=round(analysis["criticality_score"] / 100.0, 4),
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
    # Real allocation always uses PostgreSQL farmer/plot records. The optional
    # plot_demands payload is retained for backward compatibility in the schema,
    # but is deliberately not trusted for persisted allocation runs.
    try:
        plots = _load_plots_for_source(db, source)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid crop data for a registered plot: {exc}") from exc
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

    # Persist the coordinator's latest supply entry together with this round.
    source.available_water_litres = available

    round_row = AllocationRound(
        water_source_id=source.source_id,
        available_water_litres=available,
        total_demand_litres=round(sum(p.demand_litres for p in plots), 2),
        total_allocated_litres=round(sum(r.allocated_litres for r in records), 2),
        trigger_reason=payload.trigger_reason,
    )
    db.add(round_row)
    db.flush()  # get round_id without committing the allocation separately

    debt_map = {d.plot_id: d for d in debt_rows}
    for rec in records:
        db.add(AllocationRecord(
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
        ))
        if rec.plot_id in debt_map:
            debt_map[rec.plot_id].debt_litres = rec.debt_after_litres
        else:
            db.add(WaterDebt(
                farmer_id=rec.farmer_id,
                plot_id=rec.plot_id,
                water_source_id=source.source_id,
                debt_litres=rec.debt_after_litres,
            ))

    db.flush()  # make allocation_records queryable before draft generation
    try:
        schedule_rows, unscheduled = create_draft_schedule(
            db,
            round_id=round_row.round_id,
            water_source=source,
            turn_date=payload.schedule_date or datetime.now(ZoneInfo("Asia/Kolkata")).date(),
            day_start_time=payload.schedule_day_start_time,
            day_end_time=payload.schedule_day_end_time,
            canal_capacity_litres_per_hour=payload.canal_capacity_litres_per_hour,
        )
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    db.commit()
    db.refresh(round_row)

    response_records = []
    for rec in records:
        farmer = db.query(Farmer).filter(Farmer.farmer_id == rec.farmer_id).first()
        plot = db.query(Plot).filter(Plot.plot_id == rec.plot_id).first()
        response_records.append(AllocationRecordResponse(
            farmer_id=rec.farmer_id,
            farmer_name=farmer.full_name if farmer else None,
            plot_id=rec.plot_id,
            plot_name=plot.plot_name if plot else None,
            demand_litres=rec.demand_litres,
            criticality_score=rec.criticality_score,
            debt_before_litres=rec.debt_before_litres,
            min_share_litres=rec.min_share_litres,
            priority_share_litres=rec.priority_share_litres,
            allocated_litres=rec.allocated_litres,
            debt_after_litres=rec.debt_after_litres,
            priority_score=rec.priority_score,
            satisfaction_percent=round(
                (rec.allocated_litres / rec.demand_litres * 100.0)
                if rec.demand_litres > 0 else 100.0, 1
            ),
            explanation=rec.explanation,
        ))

    # Existing AllocationRoundResponse remains compatible; schedule status is
    # also available from GET /schedule/round/{round_id} for coordinator review.
    return AllocationRoundResponse(
        round_id=round_row.round_id,
        water_source_id=round_row.water_source_id,
        available_water_litres=round_row.available_water_litres,
        total_demand_litres=round_row.total_demand_litres,
        total_allocated_litres=round_row.total_allocated_litres,
        trigger_reason=round_row.trigger_reason,
        created_at=round_row.created_at,
        records=response_records,
        generated_schedule_count=len(schedule_rows),
        unscheduled_plot_count=len(unscheduled),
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
