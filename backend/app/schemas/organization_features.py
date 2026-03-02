"""Pydantic schemas for organization feature toggles."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class AgeGroupLimitConfig(BaseModel):
    """Circulation limits for a single age group."""
    max_checkouts: int = Field(default=10, ge=1, le=50)
    max_holds: int = Field(default=10, ge=1, le=50)
    checkout_duration_days: int = Field(default=28, ge=1, le=365)


class AgeGroupLimits(BaseModel):
    """Per-age-group circulation limits."""
    juvenile: AgeGroupLimitConfig = Field(
        default_factory=lambda: AgeGroupLimitConfig(max_checkouts=5, max_holds=3, checkout_duration_days=14)
    )
    teen: AgeGroupLimitConfig = Field(
        default_factory=lambda: AgeGroupLimitConfig(max_checkouts=7, max_holds=5, checkout_duration_days=21)
    )
    adult: AgeGroupLimitConfig = Field(
        default_factory=lambda: AgeGroupLimitConfig(max_checkouts=10, max_holds=10, checkout_duration_days=28)
    )
    senior: AgeGroupLimitConfig = Field(
        default_factory=lambda: AgeGroupLimitConfig(max_checkouts=10, max_holds=10, checkout_duration_days=28)
    )


class OrganizationFeaturesBase(BaseModel):
    """Base schema with all configurable fields."""

    # Boolean toggles
    gamification_enabled: bool = True
    reading_programs_enabled: bool = True
    board_features_enabled: bool = True
    training_modules_enabled: bool = True
    community_features_enabled: bool = True
    email_notifications_enabled: bool = True
    ernie_sightings_enabled: bool = True
    cookie_of_week_enabled: bool = True
    banned_books_tracking_enabled: bool = True
    patron_portal_enabled: bool = True
    self_checkout_enabled: bool = True
    seed_library_enabled: bool = False

    # New feature toggles for previously ungated modules
    acquisition_enabled: bool = True
    indie_platform_enabled: bool = True
    learning_platform_enabled: bool = True
    home_delivery_enabled: bool = True
    ai_tools_enabled: bool = True
    makerspace_enabled: bool = True
    meeting_rooms_enabled: bool = True
    events_enabled: bool = True
    ill_enabled: bool = True
    genealogy_enabled: bool = True
    free_ebooks_enabled: bool = True
    outreach_enabled: bool = True

    # Array configurations
    enabled_focus_modes: List[str] = Field(default_factory=list)
    enabled_themes: List[str] = Field(default_factory=list)
    enabled_fonts: List[str] = Field(default_factory=list)

    # Numeric configurations
    default_daily_goal_minutes: int = Field(default=30, ge=0, le=480)
    max_holds_per_patron: int = Field(default=10, ge=1, le=50)
    max_checkouts_per_patron: int = Field(default=5, ge=1, le=20)

    # Extensible configuration
    configuration: Optional[Dict[str, Any]] = None

    # Per-age-group circulation limits
    age_group_limits: Optional[AgeGroupLimits] = None


class OrganizationFeaturesResponse(OrganizationFeaturesBase):
    """Response schema with metadata."""

    id: int
    created_at: datetime
    updated_at: Optional[datetime]
    updated_by_id: Optional[int]

    class Config:
        from_attributes = True


class OrganizationFeaturesUpdate(BaseModel):
    """Partial update schema - all fields optional."""

    # Boolean toggles
    gamification_enabled: Optional[bool] = None
    reading_programs_enabled: Optional[bool] = None
    board_features_enabled: Optional[bool] = None
    training_modules_enabled: Optional[bool] = None
    community_features_enabled: Optional[bool] = None
    email_notifications_enabled: Optional[bool] = None
    ernie_sightings_enabled: Optional[bool] = None
    cookie_of_week_enabled: Optional[bool] = None
    banned_books_tracking_enabled: Optional[bool] = None
    patron_portal_enabled: Optional[bool] = None
    self_checkout_enabled: Optional[bool] = None
    seed_library_enabled: Optional[bool] = None

    # New feature toggles for previously ungated modules
    acquisition_enabled: Optional[bool] = None
    indie_platform_enabled: Optional[bool] = None
    learning_platform_enabled: Optional[bool] = None
    home_delivery_enabled: Optional[bool] = None
    ai_tools_enabled: Optional[bool] = None
    makerspace_enabled: Optional[bool] = None
    meeting_rooms_enabled: Optional[bool] = None
    events_enabled: Optional[bool] = None
    ill_enabled: Optional[bool] = None
    genealogy_enabled: Optional[bool] = None
    free_ebooks_enabled: Optional[bool] = None
    outreach_enabled: Optional[bool] = None

    # Array configurations
    enabled_focus_modes: Optional[List[str]] = None
    enabled_themes: Optional[List[str]] = None
    enabled_fonts: Optional[List[str]] = None

    # Numeric configurations
    default_daily_goal_minutes: Optional[int] = Field(None, ge=0, le=480)
    max_holds_per_patron: Optional[int] = Field(None, ge=1, le=50)
    max_checkouts_per_patron: Optional[int] = Field(None, ge=1, le=20)

    # Extensible configuration
    configuration: Optional[Dict[str, Any]] = None

    # Per-age-group circulation limits
    age_group_limits: Optional[AgeGroupLimits] = None

    # Audit reason
    reason: Optional[str] = Field(None, description="Reason for the change")
