from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.db.database import Base


class Plot(Base):
    __tablename__ = "plots"

    plot_id = Column(Integer, primary_key=True, index=True)

    farmer_id = Column(
        Integer,
        ForeignKey("farmers.farmer_id"),
        nullable=False
    )

    plot_name = Column(String(100), nullable=False)
    village = Column(String(100), nullable=False)
    area_acres = Column(Float, nullable=False)
    crop_type = Column(String(100), nullable=False)
    sowing_date = Column(Date, nullable=False)
    last_irrigation_date = Column(Date, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )