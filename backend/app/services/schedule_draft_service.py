from datetime import date, datetime, time
from zoneinfo import ZoneInfo
from typing import List, Tuple

from sqlalchemy.orm import Session

from app.models.allocation import AllocationRecord
from app.models.farmer import Farmer
from app.models.plot import Plot
from app.models.schedule import IrrigationTurn
from app.models.water_source import WaterSource
from app.schemas.schedule import PlotTurnInput
from app.services.scheduling_engine import generate_turns

APP_TIMEZONE = ZoneInfo("Asia/Kolkata")


def create_draft_schedule(
    db: Session, *, round_id: int, water_source: WaterSource,
    turn_date: date, day_start_time: str, day_end_time: str,
    canal_capacity_litres_per_hour: float,
) -> Tuple[List[IrrigationTurn], list]:
    """Generate idempotent draft rows for one allocation round; never replace published turns."""
    records = (db.query(AllocationRecord)
        .filter(AllocationRecord.round_id == round_id)
        .all())
    if not records:
        return [], []

    # A retry of the same allocation request should not create duplicate drafts.
    db.query(IrrigationTurn).filter(
        IrrigationTurn.round_id == round_id,
        IrrigationTurn.status == "draft",
    ).delete(synchronize_session=False)

    plot_inputs = []
    for record in records:
        if record.allocated_litres <= 0:
            continue
        farmer = db.query(Farmer).filter(Farmer.farmer_id == record.farmer_id).first()
        plot = db.query(Plot).filter(Plot.plot_id == record.plot_id).first()
        plot_inputs.append(PlotTurnInput(
            farmer_id=record.farmer_id,
            farmer_name=farmer.full_name if farmer else "Farmer",
            plot_id=record.plot_id,
            plot_name=plot.plot_name if plot else "Plot",
            allocated_litres=record.allocated_litres,
            priority_score=max(0.0, min(1.0, record.priority_score)),
        ))

    if not plot_inputs:
        return [], []

    scheduled, unscheduled = generate_turns(
        plot_turns=plot_inputs, day_start_time=day_start_time,
        day_end_time=day_end_time,
        capacity_litres_per_hour=canal_capacity_litres_per_hour,
    )
    rows = []
    for item in scheduled:
        start_dt = datetime.combine(turn_date, item["start_time"], tzinfo=APP_TIMEZONE)
        end_dt = datetime.combine(turn_date, item["end_time"], tzinfo=APP_TIMEZONE)
        row = IrrigationTurn(
            round_id=round_id, water_source_id=water_source.source_id,
            farmer_id=item["farmer_id"], plot_id=item["plot_id"],
            allocated_litres=item["allocated_litres"],
            canal_capacity_lpm=canal_capacity_litres_per_hour / 60.0,
            duration_minutes=item["duration_minutes"],
            scheduled_start=start_dt, scheduled_end=end_dt,
            farmer_availability_window=(
                f"{item['start_time'].strftime('%H:%M')}–{item['end_time'].strftime('%H:%M')}"
            ),
            status="draft",
        )
        db.add(row)
        rows.append(row)
    return rows, unscheduled
