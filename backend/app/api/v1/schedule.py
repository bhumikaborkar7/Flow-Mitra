from datetime import date, datetime, time, timedelta
from typing import List, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.allocation import AllocationRecord, AllocationRound
from app.models.change_request import ChangeRequest
from app.models.farmer import Farmer
from app.models.plot import Plot
from app.models.schedule import IrrigationTurn
from app.models.water_source import WaterSource
from app.schemas.schedule import (
    MissedTurnReport, TurnConfirmPayload, TurnGenerateRequest,
    TurnGenerateResponse, TurnResponse,
)
from app.services.schedule_draft_service import create_draft_schedule
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/schedule", tags=["Scheduling & Community"])
APP_TIMEZONE = ZoneInfo("Asia/Kolkata")


def _day_bounds(day: date):
    start = datetime.combine(day, time.min, tzinfo=APP_TIMEZONE)
    return start, start + timedelta(days=1)


def _local(value: datetime) -> datetime:
    return value.replace(tzinfo=APP_TIMEZONE) if value.tzinfo is None else value.astimezone(APP_TIMEZONE)


def _to_response(db: Session, turn: IrrigationTurn) -> TurnResponse:
    farmer = db.query(Farmer).filter(Farmer.farmer_id == turn.farmer_id).first()
    plot = db.query(Plot).filter(Plot.plot_id == turn.plot_id).first()
    source = db.query(WaterSource).filter(WaterSource.source_id == turn.water_source_id).first()
    record = None
    if turn.round_id is not None:
        record = db.query(AllocationRecord).filter(
            AllocationRecord.round_id == turn.round_id,
            AllocationRecord.farmer_id == turn.farmer_id,
            AllocationRecord.plot_id == turn.plot_id,
        ).first()
    start, end = _local(turn.scheduled_start), _local(turn.scheduled_end)
    return TurnResponse(
        turn_id=turn.turn_id, water_source_id=turn.water_source_id,
        water_source_name=source.source_name if source else None,
        farmer_id=turn.farmer_id, farmer_name=farmer.full_name if farmer else None,
        plot_id=turn.plot_id, plot_name=plot.plot_name if plot else None,
        crop_type=plot.crop_type if plot else None, round_id=turn.round_id,
        turn_date=start.date(), start_time=start.timetz().replace(tzinfo=None),
        end_time=end.timetz().replace(tzinfo=None), scheduled_start=start, scheduled_end=end,
        farmer_availability_window=turn.farmer_availability_window,
        duration_minutes=turn.duration_minutes, allocated_litres=turn.allocated_litres,
        status=turn.status, confirmation_note=turn.confirmation_note,
        explanation=record.explanation if record else None,
        missed_reason=turn.missed_reason, created_at=turn.created_at,
    )


def _round_turns(db: Session, round_id: int) -> List[IrrigationTurn]:
    return db.query(IrrigationTurn).filter(
        IrrigationTurn.round_id == round_id
    ).order_by(IrrigationTurn.scheduled_start).all()


@router.get("/round/{round_id}", response_model=List[TurnResponse])
def get_round_schedule(round_id: int, db: Session = Depends(get_db)):
    if not db.query(AllocationRound).filter(AllocationRound.round_id == round_id).first():
        raise HTTPException(status_code=404, detail="Allocation round not found")
    return [_to_response(db, row) for row in _round_turns(db, round_id)]


@router.post("/round/{round_id}/publish", response_model=List[TurnResponse])
def publish_round_schedule(round_id: int, db: Session = Depends(get_db)):
    """Coordinator approval step: make a draft visible to farmers."""
    allocation_round = db.query(AllocationRound).filter(AllocationRound.round_id == round_id).first()
    if not allocation_round:
        raise HTTPException(status_code=404, detail="Allocation round not found")
    rows = _round_turns(db, round_id)
    drafts = [row for row in rows if row.status == "draft"]
    if not drafts:
        raise HTTPException(status_code=409, detail="No draft turns are available to publish")

    # Prevent accidentally publishing a second active schedule for the same source/day.
    for row in drafts:
        conflict = db.query(IrrigationTurn).filter(
            IrrigationTurn.water_source_id == row.water_source_id,
            IrrigationTurn.scheduled_start >= _day_bounds(_local(row.scheduled_start).date())[0],
            IrrigationTurn.scheduled_start < _day_bounds(_local(row.scheduled_start).date())[1],
            IrrigationTurn.status.in_(["scheduled", "published", "confirmed", "completed"]),
            IrrigationTurn.turn_id != row.turn_id,
        ).first()
        if conflict:
            raise HTTPException(
                status_code=409,
                detail="Another schedule is already published or confirmed for this water source and date. Resolve that schedule before publishing this draft.",
            )

    for row in drafts:
        row.status = "published"
    db.commit()
    for row in drafts:
        db.refresh(row)
    return [_to_response(db, row) for row in drafts]


@router.get("/water-source/{water_source_id}", response_model=List[TurnResponse])
def list_turns_for_source(
    water_source_id: int, turn_date: Optional[date] = None,
    include_drafts: bool = True, db: Session = Depends(get_db),
):
    query = db.query(IrrigationTurn).filter(IrrigationTurn.water_source_id == water_source_id)
    if turn_date:
        start, end = _day_bounds(turn_date)
        query = query.filter(IrrigationTurn.scheduled_start >= start, IrrigationTurn.scheduled_start < end)
    if not include_drafts:
        query = query.filter(IrrigationTurn.status != "draft")
    return [_to_response(db, row) for row in query.order_by(IrrigationTurn.scheduled_start).all()]


@router.get("/my-turns", response_model=List[TurnResponse])
def get_my_turns(
    upcoming_only: bool = False, db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer),
):
    query = db.query(IrrigationTurn).filter(
        IrrigationTurn.farmer_id == farmer.farmer_id,
        IrrigationTurn.status.in_(["scheduled", "published", "confirmed", "completed", "missed"]),
    )
    if upcoming_only:
        today_start, _ = _day_bounds(datetime.now(APP_TIMEZONE).date())
        query = query.filter(IrrigationTurn.scheduled_start >= today_start)
    return [_to_response(db, row) for row in query.order_by(IrrigationTurn.scheduled_start).all()]


@router.post("/turns/{turn_id}/confirm", response_model=TurnResponse)
def confirm_turn(
    turn_id: int, payload: Optional[TurnConfirmPayload] = None,
    db: Session = Depends(get_db), farmer: Farmer = Depends(get_current_farmer),
):
    turn = db.query(IrrigationTurn).filter(
        IrrigationTurn.turn_id == turn_id, IrrigationTurn.farmer_id == farmer.farmer_id
    ).first()
    if not turn:
        raise HTTPException(status_code=404, detail="Turn not found")
    if turn.status not in ("published", "confirmed"):
        raise HTTPException(status_code=409, detail="Only a published turn can be confirmed")
    turn.status = "confirmed"
    if payload and payload.note:
        turn.confirmation_note = payload.note
    db.commit(); db.refresh(turn)
    return _to_response(db, turn)


@router.post("/turns/{turn_id}/miss", response_model=TurnResponse)
def report_missed_turn(
    turn_id: int, payload: MissedTurnReport, db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer),
):
    turn = db.query(IrrigationTurn).filter(
        IrrigationTurn.turn_id == turn_id, IrrigationTurn.farmer_id == farmer.farmer_id
    ).first()
    if not turn:
        raise HTTPException(status_code=404, detail="Turn not found")
    if turn.status not in ("published", "confirmed"):
        raise HTTPException(status_code=409, detail="Only a published or confirmed turn can be reported missed")
    turn.status = "missed"
    turn.missed_reason = payload.reason
    if payload.request_reschedule:
        start = _local(turn.scheduled_start); end = _local(turn.scheduled_end)
        db.add(ChangeRequest(
            farmer_id=farmer.farmer_id, plot_id=turn.plot_id,
            request_type="Schedule change",
            description=f"Missed irrigation turn on {start.date()} ({start:%H:%M}-{end:%H:%M}): {payload.reason}",
            requested_date=None,
        ))
    db.commit(); db.refresh(turn)
    return _to_response(db, turn)


# Kept for coordinator testing/manual regeneration. Normal workflow creates drafts
# automatically as part of POST /allocations/run.
@router.post("/generate", response_model=TurnGenerateResponse)
def generate_schedule(payload: TurnGenerateRequest, db: Session = Depends(get_db)):
    source = db.query(WaterSource).filter(WaterSource.source_id == payload.water_source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")
    if not payload.plot_turns:
        raise HTTPException(status_code=400, detail="plot_turns cannot be empty")
    if payload.round_id is None:
        raise HTTPException(status_code=400, detail="round_id is required")
    rows, unscheduled = create_draft_schedule(
        db, round_id=payload.round_id, water_source=source, turn_date=payload.turn_date,
        day_start_time=payload.day_start_time, day_end_time=payload.day_end_time,
        canal_capacity_litres_per_hour=payload.canal_capacity_litres_per_hour or 1500.0,
    )
    db.commit()
    for row in rows: db.refresh(row)
    note = f"{len(unscheduled)} plot(s) could not fit in the selected time window." if unscheduled else None
    return TurnGenerateResponse(
        water_source_id=payload.water_source_id, turn_date=payload.turn_date,
        round_id=payload.round_id, turns=[_to_response(db, row) for row in rows],
        unscheduled=unscheduled, note=note,
    )
