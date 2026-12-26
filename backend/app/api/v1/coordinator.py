"""
Module 4 - Coordinator dashboard support endpoints.

Complaints and change requests (Module 1) are farmer-scoped by design
(get_current_farmer), since a farmer should only ever see their own. The
coordinator needs the village-wide view, and there is no coordinator/admin
account or role in the database yet, so these endpoints live in their own
router with no auth dependency for now.

TODO once Module 1 adds a real coordinator role: protect these with a
get_current_coordinator dependency instead of leaving them open.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from datetime import date, datetime

from app.db.database import get_db
from app.models.complaint import Complaint
from app.models.change_request import ChangeRequest
from app.models.farmer import Farmer

router = APIRouter(prefix="/coordinator", tags=["Coordinator Dashboard"])


class StatusUpdate(BaseModel):
    status: str


class ComplaintOverview(BaseModel):
    complaint_id: int
    farmer_id: int
    farmer_name: Optional[str] = None
    village: Optional[str] = None
    category: str
    description: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class ChangeRequestOverview(BaseModel):
    request_id: int
    farmer_id: int
    farmer_name: Optional[str] = None
    village: Optional[str] = None
    plot_id: Optional[int]
    request_type: str
    description: str
    requested_date: Optional[date]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/complaints", response_model=List[ComplaintOverview])
def list_all_complaints(village: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Complaint, Farmer).join(Farmer, Complaint.farmer_id == Farmer.farmer_id)
    if village:
        query = query.filter(Farmer.village == village)

    rows = query.order_by(Complaint.created_at.desc()).all()
    return [
        ComplaintOverview(
            complaint_id=c.complaint_id,
            farmer_id=c.farmer_id,
            farmer_name=f.full_name,
            village=f.village,
            category=c.category,
            description=c.description,
            status=c.status,
            created_at=c.created_at,
        )
        for c, f in rows
    ]


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintOverview)
def update_complaint_status(complaint_id: int, payload: StatusUpdate, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.complaint_id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    complaint.status = payload.status  # type: ignore[assignment]
    db.commit()
    db.refresh(complaint)

    farmer = db.query(Farmer).filter(Farmer.farmer_id == complaint.farmer_id).first()
    return ComplaintOverview(
        complaint_id=complaint.complaint_id,
        farmer_id=complaint.farmer_id,
        farmer_name=farmer.full_name if farmer else None,
        village=farmer.village if farmer else None,
        category=complaint.category,
        description=complaint.description,
        status=complaint.status,
        created_at=complaint.created_at,
    )


@router.get("/change-requests", response_model=List[ChangeRequestOverview])
def list_all_change_requests(village: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(ChangeRequest, Farmer).join(Farmer, ChangeRequest.farmer_id == Farmer.farmer_id)
    if village:
        query = query.filter(Farmer.village == village)

    rows = query.order_by(ChangeRequest.created_at.desc()).all()
    return [
        ChangeRequestOverview(
            request_id=r.request_id,
            farmer_id=r.farmer_id,
            farmer_name=f.full_name,
            village=f.village,
            plot_id=r.plot_id,
            request_type=r.request_type,
            description=r.description,
            requested_date=r.requested_date,
            status=r.status,
            created_at=r.created_at,
        )
        for r, f in rows
    ]


@router.patch("/change-requests/{request_id}/status", response_model=ChangeRequestOverview)
def update_change_request_status(request_id: int, payload: StatusUpdate, db: Session = Depends(get_db)):
    change_request = db.query(ChangeRequest).filter(ChangeRequest.request_id == request_id).first()
    if not change_request:
        raise HTTPException(status_code=404, detail="Change request not found")

    change_request.status = payload.status  # type: ignore[assignment]
    db.commit()
    db.refresh(change_request)

    farmer = db.query(Farmer).filter(Farmer.farmer_id == change_request.farmer_id).first()
    return ChangeRequestOverview(
        request_id=change_request.request_id,
        farmer_id=change_request.farmer_id,
        farmer_name=farmer.full_name if farmer else None,
        village=farmer.village if farmer else None,
        plot_id=change_request.plot_id,
        request_type=change_request.request_type,
        description=change_request.description,
        requested_date=change_request.requested_date,
        status=change_request.status,
        created_at=change_request.created_at,
    )