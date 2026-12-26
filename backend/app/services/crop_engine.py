from datetime import date, datetime
from typing import Optional

from app.services.crop_data import LITERS_PER_MM_PER_ACRE, get_crop_profile
from app.services.weather_service import get_weather_forecast

def _parse_date(date_str: str) -> date:
    return datetime.strptime(date_str.strip(), "%Y-%m-%d").date()


def calculate_growth_stage(crop_type: str, sowing_date: str, today: Optional[date] = None) -> dict:
    profile = get_crop_profile(crop_type)
    sow_dt = _parse_date(sowing_date)
    ref_dt = today or date.today()
    days_after_sowing = max(0, (ref_dt - sow_dt).days)

    selected_stage = profile["stages"][-1]
    for stage in profile["stages"]:
        stage_name, start_day, end_day, water_mm, weight = stage
        if start_day <= days_after_sowing <= end_day:
            selected_stage = stage
            break

    stage_name, start_day, end_day, water_mm_per_day, stage_weight = selected_stage
    return {
        "days_after_sowing": days_after_sowing,
        "stage_name": stage_name,
        "stage_window_days": f"{start_day}-{end_day}",
        "base_water_mm_per_day": water_mm_per_day,
        "stage_weight": stage_weight,
        "is_past_maturity": days_after_sowing > profile["total_duration_days"],
    }


def calculate_criticality_score(
    stage_weight: float,
    days_since_irrigation: int,
    ideal_gap_days: int,
    sensitivity: float,
    rainfall_next_24h_mm: float,
) -> tuple[float, str]:



    stage_score = stage_weight * 40.0
    gap_ratio = days_since_irrigation / max(1, ideal_gap_days)
    gap_score = (min(gap_ratio, 1.5) / 1.5) * 40.0
    sensitivity_score = min(max((sensitivity - 1.0) / 1.0, 0.0), 1.0) * 20.0

    raw_score = stage_score + gap_score + sensitivity_score
    rain_relief = min(rainfall_next_24h_mm * 2.0, 25.0)
    final_score = round(max(0.0, min(100.0, raw_score - rain_relief)), 1)

    if final_score >= 75:
        urgency = "CRITICAL"
    elif final_score >= 55:
        urgency = "HIGH"
    elif final_score >= 35:
        urgency = "MODERATE"
    else:
        urgency = "LOW"

    return final_score, urgency


def calculate_weather_adjusted_demand(
    base_water_mm_per_day: float,
    land_area_acres: float,
    temperature_max_c: float,
    rainfall_next_24h_mm: float,
) -> dict:



    if temperature_max_c > 30:
        temp_factor = 1.0 + (temperature_max_c - 30) * 0.03
    elif temperature_max_c < 20:
        temp_factor = max(0.7, 1.0 - (20 - temperature_max_c) * 0.02)
    else:
        temp_factor = 1.0

    temp_adjusted_mm = base_water_mm_per_day * temp_factor
    effective_rain_mm = rainfall_next_24h_mm * 0.8
    net_water_mm = max(0.0, temp_adjusted_mm - effective_rain_mm)

    base_liters = round(base_water_mm_per_day * land_area_acres * LITERS_PER_MM_PER_ACRE)
    adjusted_liters = round(net_water_mm * land_area_acres * LITERS_PER_MM_PER_ACRE)

    return {
        "base_demand_mm_per_day": round(base_water_mm_per_day, 2),
        "temp_factor": round(temp_factor, 2),
        "effective_rain_mm": round(effective_rain_mm, 2),
        "adjusted_demand_mm_per_day": round(net_water_mm, 2),
        "base_demand_liters": base_liters,
        "adjusted_demand_liters": adjusted_liters,
    }


def build_explanation(
    crop_name: str,
    stage_info: dict,
    days_since_irrigation: int,
    ideal_gap_days: int,
    sensitivity: float,
    weather: dict,
    urgency: str,
    score: float,
) -> list[str]:
    """Generate plain-English reasons explaining why the crop has this criticality score."""
    reasons = [
        f"{crop_name} is at the '{stage_info['stage_name']}' stage "
        f"(Day {stage_info['days_after_sowing']})."
    ]

    if stage_info["stage_weight"] >= 0.85:
        reasons.append(
            "This is a high-sensitivity growth stage where water stress directly reduces yield."
        )

    if days_since_irrigation > ideal_gap_days:
        overdue = days_since_irrigation - ideal_gap_days
        reasons.append(
            f"Irrigation is overdue by {overdue} day(s) "
            f"(last irrigated {days_since_irrigation} days ago; ideal gap is {ideal_gap_days} days)."
        )
    else:
        reasons.append(
            f"Last irrigated {days_since_irrigation} day(s) ago, within the ideal {ideal_gap_days}-day gap."
        )

    if sensitivity >= 1.5:
        reasons.append(f"{crop_name} has high sensitivity to water stress ({sensitivity}/2.0).")

    if weather["temperature_max_c"] > 30:
        reasons.append(
            f"High temperature ({weather['temperature_max_c']}°C) increases evaporation and water demand."
        )

    if weather["rainfall_next_24h_mm"] > 0:
        reasons.append(
            f"Expected rain ({weather['rainfall_next_24h_mm']} mm in next 24h) reduces immediate irrigation need."
        )

    reasons.append(f"Overall urgency is {urgency} (Criticality Score: {score}/100).")
    return reasons


def analyze_field(
    farmer_id: str,
    crop_type: str,
    sowing_date: str,
    last_irrigation_date: str,
    land_area_acres: float,
    lat: float = 19.0760,
    lon: float = 72.8777,
    weather_override: Optional[dict] = None,
    today: Optional[date] = None,
) -> dict:


   
    ref_dt = today or date.today()
    profile = get_crop_profile(crop_type)
    stage_info = calculate_growth_stage(crop_type, sowing_date, today=ref_dt)

    last_irr_dt = _parse_date(last_irrigation_date)
    days_since_irrigation = max(0, (ref_dt - last_irr_dt).days)

    weather = weather_override if weather_override is not None else get_weather_forecast(lat, lon)

    score, urgency = calculate_criticality_score(
        stage_weight=stage_info["stage_weight"],
        days_since_irrigation=days_since_irrigation,
        ideal_gap_days=profile["ideal_irrigation_gap_days"],
        sensitivity=profile["sensitivity"],
        rainfall_next_24h_mm=weather["rainfall_next_24h_mm"],
    )

    demand = calculate_weather_adjusted_demand(
        base_water_mm_per_day=stage_info["base_water_mm_per_day"],
        land_area_acres=land_area_acres,
        temperature_max_c=weather["temperature_max_c"],
        rainfall_next_24h_mm=weather["rainfall_next_24h_mm"],
    )

    explanation = build_explanation(
        crop_name=profile["name"],
        stage_info=stage_info,
        days_since_irrigation=days_since_irrigation,
        ideal_gap_days=profile["ideal_irrigation_gap_days"],
        sensitivity=profile["sensitivity"],
        weather=weather,
        urgency=urgency,
        score=score,
    )

    return {
        "farmer_id": farmer_id,
        "crop_type": crop_type.strip().lower(),
        "crop_name": profile["name"],
        "land_area_acres": land_area_acres,
        "days_since_irrigation": days_since_irrigation,
        "growth_stage": stage_info,
        "criticality_score": score,
        "urgency": urgency,
        "water_demand": demand,
        "weather_used": weather,
        "explanation": explanation,
    }
