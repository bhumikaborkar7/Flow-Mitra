from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import Base, SessionLocal, engine
from app.models.farmer import Farmer
from app.api.v1.farmers import router as farmer_router
from app.models.plot import Plot
from app.api.v1.plots import router as plot_router
from app.models.water_source import WaterSource
from app.api.v1.water_sources import router as water_source_router
from app.models.complaint import Complaint
from app.models.change_request import ChangeRequest
from app.api.v1.complaints import router as complaint_router
from app.api.v1.change_requests import router as change_request_router
from app.models.allocation import FairnessRule, AllocationRound, AllocationRecord, WaterDebt
from app.api.v1.allocations import router as allocation_router
from app.api.v1.crop_intelligence import router as crop_intelligence_router 

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="FlowMitra API",
    description="Farmer Management and Shared Water Data",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(farmer_router, prefix="/api/v1")
app.include_router(plot_router, prefix="/api/v1")
app.include_router(water_source_router, prefix="/api/v1")
app.include_router(complaint_router, prefix="/api/v1")
app.include_router(change_request_router, prefix="/api/v1")
app.include_router(crop_intelligence_router, prefix="/api/v1")
app.include_router(allocation_router, prefix="/api/v1")

@app.get("/")
def home():
    return {
        "message": "Welcome to FlowMitra!",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}

