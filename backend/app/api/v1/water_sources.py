from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.farmer import Farmer
from app.models.water_source import WaterSource
from app.schemas.water_source import (
    WaterSourceCreate,
    WaterAvailabilityUpdate,
    WaterSourceResponse
)
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/water-sources", tags=["Water Sources"])


@router.post("/", response_model=WaterSourceResponse, status_code=201)
def create_water_source(
    source: WaterSourceCreate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    if source.available_water_litres > source.total_capacity_litres:
        raise HTTPException(
            status_code=400,
            detail="Available water cannot exceed total capacity"
        )

    new_source = WaterSource(
        **source.model_dump(),
        village=farmer.village,
        created_by=farmer.farmer_id
    )

    db.add(new_source)
    db.commit()
    db.refresh(new_source)

    return new_source


@router.get("/", response_model=list[WaterSourceResponse])
def get_water_sources(
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    return db.query(WaterSource).filter(
        WaterSource.village == farmer.village
    ).all()


@router.patch("/{source_id}/availability", response_model=WaterSourceResponse)
def update_water_availability(
    source_id: int,
    update: WaterAvailabilityUpdate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    source = db.query(WaterSource).filter(
        WaterSource.source_id == source_id,
        WaterSource.village == farmer.village
    ).first()

    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    if source.created_by != farmer.farmer_id:    # type: ignore[reportGeneralTypeIssues]
        raise HTTPException(
            status_code=403,
            detail="Only the source creator can update its availability"
        )

    if update.available_water_litres > source.total_capacity_litres:   # type: ignore[reportGeneralTypeIssues]
        raise HTTPException(
            status_code=400,
            detail="Available water cannot exceed total capacity"
        )

    source.available_water_litres = update.available_water_litres  # type: ignore[reportAttributeAccessIssue]

    db.commit()
    db.refresh(source)

    return source