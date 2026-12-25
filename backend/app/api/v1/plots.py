from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.farmer import Farmer
from app.models.plot import Plot
from app.schemas.plot import PlotCreate, PlotResponse
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/plots", tags=["Plots"])


@router.post("/", response_model=PlotResponse, status_code=201)
def create_plot(
    plot: PlotCreate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    new_plot = Plot(
        farmer_id=farmer.farmer_id,
        **plot.model_dump()
    )

    db.add(new_plot)
    db.commit()
    db.refresh(new_plot)

    return new_plot


@router.get("/", response_model=list[PlotResponse])
def get_my_plots(
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    return db.query(Plot).filter(
        Plot.farmer_id == farmer.farmer_id
    ).all()


@router.get("/{plot_id}", response_model=PlotResponse)
def get_plot(
    plot_id: int,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    plot = db.query(Plot).filter(
        Plot.plot_id == plot_id,
        Plot.farmer_id == farmer.farmer_id
    ).first()

    if not plot:
        raise HTTPException(status_code=404, detail="Plot not found")

    return plot


@router.delete("/{plot_id}")
def delete_plot(
    plot_id: int,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    plot = db.query(Plot).filter(
        Plot.plot_id == plot_id,
        Plot.farmer_id == farmer.farmer_id
    ).first()

    if not plot:
        raise HTTPException(status_code=404, detail="Plot not found")

    db.delete(plot)
    db.commit()

    return {"message": "Plot deleted successfully"}