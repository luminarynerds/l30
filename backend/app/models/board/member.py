from enum import Enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ...core.database import Base


class BoardPosition(str, Enum):
    PRESIDENT = "president"
    VICE_PRESIDENT = "vice_president"
    SECRETARY = "secretary"
    TREASURER = "treasurer"
    MEMBER = "member"


class BoardMember(Base):
    __tablename__ = "board_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    full_name = Column(String(200), nullable=False)
    email = Column(String(255))
    phone = Column(String(50))
    position = Column(
        String(50), default="member"
    )  # president, vice_president, secretary, treasurer, member

    term_start_date = Column(DateTime(timezone=True), nullable=False)
    term_end_date = Column(DateTime(timezone=True))
    is_current = Column(Boolean, default=True, index=True)

    bio = Column(Text)
    photo_url = Column(String(500))

    # Public contact info for website
    public_email = Column(String(255))
    office_hours = Column(Text)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
