"""Organization-wide feature toggles model."""

from app.models.mixins import TimestampMixin
from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class OrganizationFeatures(Base, TimestampMixin):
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

    # New feature toggles for previously ungated modules
    acquisition_enabled = Column(Boolean, nullable=False, default=True)
    indie_platform_enabled = Column(Boolean, nullable=False, default=True)
    learning_platform_enabled = Column(Boolean, nullable=False, default=True)
    home_delivery_enabled = Column(Boolean, nullable=False, default=True)
    ai_tools_enabled = Column(Boolean, nullable=False, default=True)
    makerspace_enabled = Column(Boolean, nullable=False, default=True)
    meeting_rooms_enabled = Column(Boolean, nullable=False, default=True)
    events_enabled = Column(Boolean, nullable=False, default=True)
    ill_enabled = Column(Boolean, nullable=False, default=True)
    genealogy_enabled = Column(Boolean, nullable=False, default=True)
    free_ebooks_enabled = Column(Boolean, nullable=False, default=True)
    outreach_enabled = Column(Boolean, nullable=False, default=True)
    migration_enabled = Column(Boolean, nullable=False, default=True)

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

    # Per-age-group circulation limits (NULL = use role-based limits)
    age_group_limits = Column(JSONB, nullable=True, default=None)

    # Audit fields, server_default=func.now()), onupdate=func.now(), nullable=True)
    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
