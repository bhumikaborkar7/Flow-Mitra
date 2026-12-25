from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.complaint import Complaint
from app.models.farmer import Farmer
from app.schemas.complaint import ComplaintCreate, ComplaintResponse
from app.core.dependencies import get_current_farmer

router = APIRouter(prefix="/complaints", tags=["Complaints"])


@router.post("/", response_model=ComplaintResponse, status_code=201)
def create_complaint(
    complaint: ComplaintCreate,
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    new_complaint = Complaint(
        farmer_id=farmer.farmer_id,
        **complaint.model_dump()
    )

    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)

    return new_complaint


@router.get("/", response_model=list[ComplaintResponse])
def get_my_complaints(
    db: Session = Depends(get_db),
    farmer: Farmer = Depends(get_current_farmer)
):
    return db.query(Complaint).filter(
        Complaint.farmer_id == farmer.farmer_id
    ).all()