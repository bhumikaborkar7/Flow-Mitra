from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.change_request import ChangeRequest
from app.models.plot import Plot
from app.models.farmer import Farmer
from app.schemas.change_request import (
    ChangeRequestCreate,
    ChangeRequestResponse
)
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/change-requests", tags=["Change Requests"])


@router.post("/", response_model=ChangeRequestResponse, status_code=201)
def create_change_request(
    request: ChangeRequestCreate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    if request.plot_id is not None:
        plot = db.query(Plot).filter(
            Plot.plot_id == request.plot_id,
            Plot.farmer_id == farmer.farmer_id
        ).first()

        if not plot:
            raise HTTPException(
                status_code=404,
                detail="Plot not found"
            )

    new_request = ChangeRequest(
        farmer_id=farmer.farmer_id,
        **request.model_dump()
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return new_request


@router.get("/", response_model=list[ChangeRequestResponse])
def get_my_change_requests(
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    return db.query(ChangeRequest).filter(
        ChangeRequest.farmer_id == farmer.farmer_id
    ).all()