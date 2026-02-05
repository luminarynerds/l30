"""
Pydantic schemas for Staff Panic Alert System.

Discreet panic alert system for staff safety.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from ..models.panic_alert import PanicAlertSource, PanicAlertStatus


class PanicAlertCreate(BaseModel):
    """Schema for triggering a panic alert"""

    activation_source: PanicAlertSource = Field(
        default=PanicAlertSource.KEYBOARD_SHORTCUT, description="How the alert was activated"
    )
    situation_notes: Optional[str] = Field(None, max_length=500)
    metadata: Optional[dict] = Field(None, description="Device info, location data, etc.")


class PanicAlertUpdate(BaseModel):
    """Schema for updating a panic alert status"""

    status: PanicAlertStatus
    resolution_notes: Optional[str] = Field(None, max_length=500)


class PanicAlertResponse(BaseModel):
    """Response schema for panic alert"""

    id: int
    triggered_by_user_id: int
    branch_id: Optional[int]
    activation_source: PanicAlertSource
    status: PanicAlertStatus

    situation_notes: Optional[str]

    acknowledged_by_user_id: Optional[int]
    acknowledged_at: Optional[datetime]

    resolution_notes: Optional[str]
    resolved_at: Optional[datetime]

    metadata: Optional[dict]

    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class PanicAlertListResponse(BaseModel):
    """Response schema for listing panic alerts"""

    id: int
    triggered_by_user_id: int
    branch_id: Optional[int]
    activation_source: PanicAlertSource
    status: PanicAlertStatus

    created_at: datetime

    class Config:
        from_attributes = True


class PanicAlertNotificationPreferencesCreate(BaseModel):
    """Schema for creating/updating panic alert notification preferences"""

    receive_panic_alerts: bool = True
    notify_via_email: bool = False
    notify_via_sms: bool = False
    notify_via_in_app: bool = True

    notify_for_all_branches: bool = True
    branch_ids: Optional[list[int]] = None

    sound_enabled: bool = False
    vibration_enabled: bool = True


class PanicAlertNotificationPreferencesResponse(BaseModel):
    """Response schema for panic alert notification preferences"""

    id: int
    user_id: int

    receive_panic_alerts: bool
    notify_via_email: bool
    notify_via_sms: bool
    notify_via_in_app: bool

    notify_for_all_branches: bool
    branch_ids: Optional[list[int]]

    sound_enabled: bool
    vibration_enabled: bool

    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
