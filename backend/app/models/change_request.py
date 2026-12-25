from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.db.database import Base


class ChangeRequest(Base):
    __tablename__ = "change_requests"

    request_id = Column(Integer, primary_key=True, index=True)

    farmer_id = Column(
        Integer,
        ForeignKey("farmers.farmer_id"),
        nullable=False
    )

    plot_id = Column(
        Integer,
        ForeignKey("plots.plot_id"),
        nullable=True
    )

    request_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    requested_date = Column(Date, nullable=True)
    status = Column(String(30), default="pending")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )