from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from ..core.database import Base


class RegistrationStatus(str, enum.Enum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    WAITLISTED = "waitlisted"


class EventRegistration(Base):
    __tablename__ = "event_registrations"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    patron_name = Column(String(255), nullable=False)
    patron_email = Column(String(255), nullable=False)
    patron_phone = Column(String(50), nullable=True)
    registered_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(20), default=RegistrationStatus.CONFIRMED.value)
    reminder_requested = Column(Boolean, default=False)

    event = relationship("Event", backref="registrations")
    user = relationship("User", backref="event_registrations")
