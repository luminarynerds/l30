"""Organization-wide feature toggles model."""

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class OrganizationFeatures(Base):
    """
    Singleton model for organization-wide feature toggles.
    Only one row should exist in this table.
    """

    __tablename__ = "organization_features"

    id = Column(Integer, primary_key=True, index=True)

    # Boolean Feature Toggles
    gamification_enabled = Column(Boolean, nullable=False, default=True)
    reading_programs_enabled = Column(Boolean, nullable=False, default=True)
    board_features_enabled = Column(Boolean, nullable=False, default=True)
    training_modules_enabled = Column(Boolean, nullable=False, default=True)
    community_features_enabled = Column(Boolean, nullable=False, default=True)
    email_notifications_enabled = Column(Boolean, nullable=False, default=True)
    ernie_sightings_enabled = Column(Boolean, nullable=False, default=True)
    cookie_of_week_enabled = Column(Boolean, nullable=False, default=True)
    banned_books_tracking_enabled = Column(Boolean, nullable=False, default=True)
    patron_portal_enabled = Column(Boolean, nullable=False, default=True)
    self_checkout_enabled = Column(Boolean, nullable=False, default=True)
    seed_library_enabled = Column(Boolean, nullable=False, default=False)

    # Array Configurations (stored as JSONB arrays)
    enabled_focus_modes = Column(JSONB, nullable=False, default=list)
    enabled_themes = Column(JSONB, nullable=False, default=list)
    enabled_fonts = Column(JSONB, nullable=False, default=list)

    # Numeric Configurations
    default_daily_goal_minutes = Column(Integer, nullable=False, default=30)
    max_holds_per_patron = Column(Integer, nullable=False, default=10)
    max_checkouts_per_patron = Column(Integer, nullable=False, default=5)

    # Extensible configuration JSON
    configuration = Column(JSONB, nullable=True, default=dict)

    # Audit fields
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)
    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
