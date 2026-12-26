from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.crop_data import CROPS_DB
from app.services.crop_engine import analyze_field
from app.services.weather_service import get_weather_forecast

router = APIRouter(prefix="/crop-intelligence", tags=["Crop Intelligence & Weather"])


class WeatherOverride(BaseModel):
    temperature_max_c: float = 32.0
    rainfall_next_24h_mm: float = 0.0
    source: str = "manual_override"
    note: str = "Weather supplied by caller for simulation/testing."


class FieldInput(BaseModel):
    farmer_id: str = Field(..., example="F001")
    crop_type: str = Field(..., example="wheat")
    sowing_date: str = Field(..., example="2026-10-25")
    last_irrigation_date: str = Field(..., example="2026-12-15")
    land_area_acres: float = Field(..., gt=0, example=2.5)
    lat: float = 19.0760
    lon: float = 72.8777
    weather_override: Optional[WeatherOverride] = None


class BatchFieldInput(BaseModel):
    fields: List[FieldInput]
    lat: float = 19.0760
    lon: float = 72.8777
    weather_override: Optional[WeatherOverride] = None


@router.get("/crops")
def list_crops():
    return {"crops": list(CROPS_DB.keys()), "details": CROPS_DB}


@router.get("/weather")
def get_weather(lat: float = 19.0760, lon: float = 72.8777):
    return get_weather_forecast(lat, lon)


@router.post("/analyze-field")
def api_analyze_field(payload: FieldInput):
    try:
        override = payload.weather_override.model_dump() if payload.weather_override else None
        return analyze_field(
            farmer_id=payload.farmer_id,
            crop_type=payload.crop_type,
            sowing_date=payload.sowing_date,
            last_irrigation_date=payload.last_irrigation_date,
            land_area_acres=payload.land_area_acres,
            lat=payload.lat,
            lon=payload.lon,
            weather_override=override,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/analyze-batch")
def api_analyze_batch(payload: BatchFieldInput):
    shared_weather = (
        payload.weather_override.model_dump()
        if payload.weather_override
        else get_weather_forecast(payload.lat, payload.lon)
    )
    results = []
    for f in payload.fields:
        try:
            w = f.weather_override.model_dump() if f.weather_override else shared_weather
            results.append(
                analyze_field(
                    farmer_id=f.farmer_id,
                    crop_type=f.crop_type,
                    sowing_date=f.sowing_date,
                    last_irrigation_date=f.last_irrigation_date,
                    land_area_acres=f.land_area_acres,
                    lat=f.lat,
                    lon=f.lon,
                    weather_override=w,
                )
            )
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Farmer {f.farmer_id}: {e}")

    results.sort(key=lambda x: x["criticality_score"], reverse=True)
    return {
        "weather_used": shared_weather,
        "total_fields": len(results),
        "total_adjusted_demand_liters": sum(r["water_demand"]["adjusted_demand_liters"] for r in results),
        "fields": results,
    }