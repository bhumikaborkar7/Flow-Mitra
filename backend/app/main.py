
# PATH: backend/app/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Database
from app.db.database import Base, SessionLocal, engine

# Models
from app.models.farmer import Farmer
from app.models.plot import Plot
from app.models.water_source import WaterSource
from app.models.complaint import Complaint
from app.models.change_request import ChangeRequest
from app.models.allocation import (
    FairnessRule,
    AllocationRound,
    AllocationRecord,
    WaterDebt,
)
from app.models.schedule import IrrigationTurn
from app.models.community_vote import RuleProposal, RuleVote

# API Routers
from app.api.v1.farmers import router as farmer_router
from app.api.v1.plots import router as plot_router
from app.api.v1.water_sources import router as water_source_router
from app.api.v1.complaints import router as complaint_router
from app.api.v1.change_requests import router as change_request_router
from app.api.v1.crop_intelligence import router as crop_intelligence_router
from app.api.v1.allocations import router as allocation_router
from app.api.v1.schedule import router as schedule_router
from app.api.v1.coordinator import router as coordinator_router

# Community router is located directly inside app/api/
from app.api.community import router as community_router


# Initialize database tables
Base.metadata.create_all(bind=engine)


# FastAPI Application
app = FastAPI(
    title="FlowMitra API",
    description="Community-centric shared water allocation and irrigation scheduling platform for farmers.",
    version="1.0.0"
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API Routers
app.include_router(farmer_router, prefix="/api/v1")
app.include_router(plot_router, prefix="/api/v1")
app.include_router(water_source_router, prefix="/api/v1")
app.include_router(complaint_router, prefix="/api/v1")
app.include_router(change_request_router, prefix="/api/v1")
app.include_router(crop_intelligence_router, prefix="/api/v1")
app.include_router(allocation_router, prefix="/api/v1")

# Person 4 - Scheduling and Community
app.include_router(schedule_router, prefix="/api/v1")
app.include_router(coordinator_router, prefix="/api/v1")
app.include_router(community_router, prefix="/api/v1")


# Root Endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to FlowMitra!",
        "status": "running"
    }


# Health Check
@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
