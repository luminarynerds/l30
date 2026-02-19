"""
Notification Preferences API Endpoints

Provides granular notification preference management including
per-type channel controls, digest mode, and quiet hours.
"""

from fastapi import APIRouter

from app.schemas.notification_preferences import (
    NotificationPreferencesResponse,
    UpdateNotificationPreferencesRequest,
    DigestConfig,
    QuietHoursConfig,
    FullNotificationSettings,
)
from app.services.notification_preferences_service import NotificationPreferencesService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("/preferences", response_model=FullNotificationSettings)
async def get_notification_settings():
    """Get complete notification settings including preferences, digest, and quiet hours."""
    return await NotificationPreferencesService.get_full_settings(user_id=1)


@router.put("/preferences", response_model=NotificationPreferencesResponse)
async def update_notification_preferences(body: UpdateNotificationPreferencesRequest):
    """Bulk update notification channel preferences."""
    return await NotificationPreferencesService.update_preferences(
        user_id=1, preferences=body.preferences
    )


@router.get("/digest-config", response_model=DigestConfig)
async def get_digest_config():
    """Get digest configuration."""
    return await NotificationPreferencesService.get_digest_config(user_id=1)


@router.put("/digest-config", response_model=DigestConfig)
async def update_digest_config(body: DigestConfig):
    """Update digest configuration."""
    return await NotificationPreferencesService.update_digest_config(user_id=1, config=body)


@router.get("/quiet-hours", response_model=QuietHoursConfig)
async def get_quiet_hours():
    """Get quiet hours configuration."""
    return await NotificationPreferencesService.get_quiet_hours(user_id=1)


@router.put("/quiet-hours", response_model=QuietHoursConfig)
async def update_quiet_hours(body: QuietHoursConfig):
    """Update quiet hours configuration."""
    return await NotificationPreferencesService.update_quiet_hours(user_id=1, config=body)
