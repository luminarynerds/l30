"""Joy Capture Models"""
from enum import Enum
from app.models.mixins import TimestampMixin
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import relationship
from ..core.database import Base

class JoyVisibility(str, Enum):
    TEAM = "team"
    ORGANIZATION = "organization"
    PUBLIC = "public"

class MoodType(str, Enum):
    DELIGHTFUL = "delightful"
    GRATEFUL = "grateful"
    INSPIRING = "inspiring"
    FUNNY = "funny"
    HEARTWARMING = "heartwarming"

class BrightSpot(Base):
    __tablename__ = "bright_spots"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    description = Column(Text, nullable=False)
    mood = Column(SQLEnum(MoodType), default=MoodType.DELIGHTFUL)
    visibility = Column(SQLEnum(JoyVisibility), default=JoyVisibility.TEAM)
    is_featured = Column(Boolean, default=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    # Note: organization_id FK exists but no Organization model defined yet
    # DISABLED: user = relationship("User")

class PatronThankYou(Base):
    __tablename__ = "patron_thank_yous"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    staff_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    patron_name = Column(String(255), nullable=True)
    message = Column(Text, nullable=False)
    can_share = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    # Note: organization_id FK exists but no Organization model defined yet
    # DISABLED: staff = relationship("User")

class JoyJarEntry(Base):
    __tablename__ = "joy_jar_entries"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    entry_text = Column(Text, nullable=False)
    is_anonymous = Column(Boolean, default=False)
    mood = Column(SQLEnum(MoodType), default=MoodType.GRATEFUL)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    # Note: organization_id FK exists but no Organization model defined yet
    # DISABLED: user = relationship("User")
