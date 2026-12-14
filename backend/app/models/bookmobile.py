# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from enum import StrEnum

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.mixins import TimestampMixin


class BookmobileVisitStatus(StrEnum):
    SCHEDULED = "scheduled"
    CANCELLED = "cancelled"


class BookmobileStop(TimestampMixin, Base):
    __tablename__ = "bookmobile_stops"

    id = Column(Integer, primary_key=True, index=True)
    branch_id = Column(
        Integer, ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = Column(String(200), nullable=False)
    address_line1 = Column(String(255))
    city = Column(String(100))
    state = Column(String(2))
    zip_code = Column(String(10))
    latitude = Column(Float)
    longitude = Column(Float)
    location_notes = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    display_order = Column(Integer, default=0)

    visits = relationship(
        "BookmobileVisit",
        back_populates="stop",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class BookmobileVisit(TimestampMixin, Base):
    __tablename__ = "bookmobile_visits"
    __table_args__ = (
        UniqueConstraint("stop_id", "visit_date", "start_time", name="uq_bookmobile_visit_slot"),
    )

    id = Column(Integer, primary_key=True, index=True)
    stop_id = Column(Integer, ForeignKey("bookmobile_stops.id", ondelete="CASCADE"), nullable=False)
    visit_date = Column(Date, nullable=False, index=True)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    status = Column(String(20), nullable=False, default=BookmobileVisitStatus.SCHEDULED.value)
    cancellation_reason = Column(String(255))
    cancelled_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    cancelled_at = Column(DateTime(timezone=True))
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    stop = relationship("BookmobileStop", back_populates="visits")
