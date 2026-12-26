"""Create non-overlapping irrigation slots from allocated water shares."""
from datetime import time
from typing import List, Optional, Tuple

from app.schemas.schedule import PlotTurnInput


def _parse_hhmm(value: str) -> time:
    try:
        hour, minute = (int(part) for part in value.split(":"))
        return time(hour=hour, minute=minute)
    except (ValueError, TypeError):
        raise ValueError(f"Invalid time '{value}'. Use HH:MM (24-hour format).")


def _to_seconds(value: time) -> int:
    return value.hour * 3600 + value.minute * 60 + value.second


def _from_seconds(value: int) -> time:
    if value < 0 or value >= 24 * 3600:
        raise ValueError("A turn cannot extend beyond midnight.")
    hour, rem = divmod(value, 3600)
    minute, second = divmod(rem, 60)
    return time(hour=hour, minute=minute, second=second)


def compute_turn_duration_minutes(allocated_litres: float, capacity_litres_per_hour: float) -> float:
    if capacity_litres_per_hour <= 0:
        raise ValueError("Canal delivery capacity must be greater than zero.")
    # Do not impose a minimum duration: that would deliver more water than allocated.
    return round((allocated_litres / capacity_litres_per_hour) * 60.0, 2)


def generate_turns(
    plot_turns: List[PlotTurnInput],
    day_start_time: str,
    day_end_time: str,
    capacity_litres_per_hour: Optional[float],
    default_total_capacity_litres: float = 0.0,
) -> Tuple[List[dict], List[PlotTurnInput]]:
    capacity = capacity_litres_per_hour
    if capacity is None or capacity <= 0:
        raise ValueError("Canal delivery capacity must be greater than zero L/hour.")

    start_second = _to_seconds(_parse_hhmm(day_start_time))
    end_second = _to_seconds(_parse_hhmm(day_end_time))
    if end_second <= start_second:
        raise ValueError("day_end_time must be later than day_start_time.")

    ordered = sorted(
        (plot for plot in plot_turns if plot.allocated_litres > 0),
        key=lambda plot: (-plot.priority_score, plot.allocated_litres),
    )
    cursor = start_second
    scheduled: List[dict] = []
    unscheduled: List[PlotTurnInput] = []

    for plot in ordered:
        duration_seconds = max(1, round((plot.allocated_litres / capacity) * 3600.0))
        duration = round(duration_seconds / 60.0, 2)
        start = cursor
        if plot.earliest_start_time:
            start = max(start, _to_seconds(_parse_hhmm(plot.earliest_start_time)))
        end = start + duration_seconds
        if end > end_second:
            unscheduled.append(plot)
            continue
        start_time = _from_seconds(start)
        end_time = _from_seconds(end)
        scheduled.append({
            "farmer_id": plot.farmer_id,
            "plot_id": plot.plot_id,
            "start_time": start_time,
            "end_time": end_time,
            "duration_minutes": duration,
            "allocated_litres": plot.allocated_litres,
        })
        cursor = end

    return scheduled, unscheduled
