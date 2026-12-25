from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.database import get_db
from app.models.farmer import Farmer
from app.schemas.farmer import (
    FarmerCreate,
    FarmerResponse,
    FarmerLogin,
    Token
)

from app.core.security import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/farmers", tags=["Farmers"])


@router.post("/register", response_model=FarmerResponse, status_code=201)
def register_farmer(
    farmer: FarmerCreate,
    db: Session = Depends(get_db)
):
    # Check whether phone number is already registered
    existing_farmer = db.query(Farmer).filter(
        Farmer.phone_number == farmer.phone_number
    ).first()

    if existing_farmer:
        raise HTTPException(
            status_code=409,
            detail="Phone number is already registered"
        )

    # Create a new farmer
    new_farmer = Farmer(
        full_name=farmer.full_name,
        phone_number=farmer.phone_number,
        password_hash=hash_password(farmer.password),
        village=farmer.village
    )

    try:
        db.add(new_farmer)
        db.commit()
        db.refresh(new_farmer)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Phone number is already registered"
        )

    return new_farmer

@router.post("/login", response_model=Token)
def login_farmer(
    farmer: FarmerLogin,
    db: Session = Depends(get_db)
):
    existing_farmer = db.query(Farmer).filter(
        Farmer.phone_number == farmer.phone_number
    ).first()

    if not existing_farmer:
        raise HTTPException(
            status_code=401,
            detail="Invalid phone number or password"
        )

    if not verify_password(
        farmer.password,
        str(existing_farmer.password_hash)
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid phone number or password"
        )

    access_token = create_access_token(
        data={"sub": str(existing_farmer.farmer_id)}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "farmer": existing_farmer
    }