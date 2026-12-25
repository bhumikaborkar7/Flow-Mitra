from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.db.database import Base


class WaterSource(Base):
    __tablename__ = "water_sources"

    source_id = Column(Integer, primary_key=True, index=True)

    created_by = Column(
        Integer,
        ForeignKey("farmers.farmer_id"),
        nullable=False
    )

    source_name = Column(String(100), nullable=False)
    source_type = Column(String(20), nullable=False)  # canal or well
    village = Column(String(100), nullable=False)

    total_capacity_litres = Column(Float, nullable=False)
    available_water_litres = Column(Float, nullable=False)

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )