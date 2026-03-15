from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field
from ....core.database import get_db
from ....models import User
from ..dependencies import get_current_user, require_staff, require_admin, require_director
from ....services.signage_service import *



# ============================================================================


class SignageDisplayCreate(BaseModel):
    """Create a new signage display."""

    name: str
    location_description: str
    display_type: str
    branch_id: Optional[int] = None
    device_identifier: Optional[str] = None
    mac_address: Optional[str] = None
    width_pixels: int = 1920
    height_pixels: int = 1080
    brightness_level: int = 100
    refresh_interval_seconds: int = 30


class SignageDisplayUpdate(BaseModel):
    """Update signage display."""

    name: Optional[str] = None
    status: Optional[str] = None
    brightness_level: Optional[int] = None
    refresh_interval_seconds: Optional[int] = None


class SignageDisplayResponse(BaseModel):
    """Display response."""

    id: int
    name: str
    location_description: str
    display_type: str
    status: str
    is_online: bool
    last_heartbeat: Optional[datetime] = None
    branch_id: Optional[int] = None

    class Config:
        from_attributes = True


class SignageContentCreate(BaseModel):
    """Create signage content."""

    title: str
    content_type: str
    description: Optional[str] = None
    branch_id: Optional[int] = None
    template_id: Optional[int] = None
    html_content: Optional[str] = None
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    live_data_source: Optional[str] = None
    display_duration_seconds: int = 30
    transition_effect: str = "fade"


class SignageContentUpdate(BaseModel):
    """Update signage content (draft only)."""

    title: Optional[str] = None
    description: Optional[str] = None
    html_content: Optional[str] = None
    image_url: Optional[str] = None
    video_url: Optional[str] = None


class SignageContentResponse(BaseModel):
    """Content response."""

    id: int
    title: str
    content_type: str
    approval_status: str
    created_by_user_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SignageTemplateCreate(BaseModel):
    """Create signage template."""

    name: str
    html_template: str
    category: Optional[str] = None
    is_public: bool = False
    css_styles: Optional[str] = None
    template_variables: Optional[dict] = None


class SignageTemplateResponse(BaseModel):
    """Template response."""

    id: int
    name: str
    category: Optional[str] = None
    is_public: bool
    created_at: datetime

    class Config:
        from_attributes = True


class SignageScheduleCreate(BaseModel):
    """Schedule content on display."""

    display_id: int
    content_id: int
    start_datetime: datetime
    end_datetime: Optional[datetime] = None
    schedule_type: str = "one_time"
    event_id: Optional[int] = None
    display_priority: int = 100


class SignageScheduleResponse(BaseModel):
    """Schedule response."""

    id: int
    display_id: int
    content_id: int
    schedule_type: str
    start_datetime: datetime
    is_active: bool

    class Config:
        from_attributes = True


class SignageEmergencyMessageCreate(BaseModel):
    """Create emergency message."""

    message_title: str
    message_content: str
    display_id: Optional[int] = None
    applies_to_all: bool = False
    message_type: str = "warning"
    background_color: str = "#FF0000"
    text_color: str = "#FFFFFF"
    flash_enabled: bool = False
    sound_alert_enabled: bool = False


class SignageEmergencyMessageResponse(BaseModel):
    """Emergency message response."""

    id: int
    message_title: str
    is_active: bool
    applies_to_all_displays: bool
    activated_at: datetime

    class Config:
        from_attributes = True


class SignageAnalyticsResponse(BaseModel):
    """Analytics response."""

    display_id: Optional[int] = None
    content_id: Optional[int] = None
    total_views: int
    total_display_time: int
    total_interactions: int


class SignageWayfinderNodeCreate(BaseModel):
    """Create wayfinding node."""

    location_name: str
    display_id: Optional[int] = None
    location_type: Optional[str] = None
    floor_number: Optional[int] = None
    services_available: Optional[str] = None
    room_info: Optional[dict] = None


class SignageWayfinderNodeResponse(BaseModel):
    """Wayfinding node response."""

    id: int
    location_name: str
    location_type: Optional[str] = None
    floor_number: Optional[int] = None
    is_active: bool

    class Config:
        from_attributes = True


# ============================================================================
# API Router
# ============================================================================
