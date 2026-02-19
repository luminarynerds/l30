"""
Notification Preferences Service

Manages patron notification preferences including per-type channel controls,
digest configuration, and quiet hours.
"""

from typing import List, Optional

from app.schemas.notification_preferences import (
    NotificationChannelPreference,
    NotificationPreferencesResponse,
    DigestConfig,
    QuietHoursConfig,
    FullNotificationSettings,
)


# Default notification types with their labels
DEFAULT_NOTIFICATION_TYPES = [
    ("checkout_receipt", "Checkout Receipt", "Email confirmation when you check out items"),
    ("due_date_reminder", "Due Date Reminder", "Reminder before items are due"),
    ("overdue_notice", "Overdue Notice", "Notification when items become overdue"),
    ("hold_ready", "Hold Ready", "When holds are ready for pickup"),
    ("hold_expiring", "Hold Expiring", "Reminder before holds expire"),
    ("hold_cancelled", "Hold Cancelled", "When a hold is cancelled"),
    ("fine_notice", "Fine Notice", "Notifications about fines"),
    ("event_reminder", "Event Reminder", "Reminders for registered events"),
    ("reading_program", "Reading Program", "Updates on reading program progress"),
    ("new_arrivals", "New Arrivals", "When new items match your interests"),
    ("book_club", "Book Club", "Book club discussions and meetings"),
    ("system_announcement", "System Announcements", "Library-wide announcements"),
]


class NotificationPreferencesService:
    """Service for managing notification preferences."""

    @staticmethod
    async def get_preferences(user_id: int, db=None) -> NotificationPreferencesResponse:
        """Get all notification preferences, filling in defaults for unconfigured types."""
        defaults = [
            NotificationChannelPreference(
                notification_type=ntype,
                label=label,
                description=desc,
                channel_email=True,
                channel_in_app=True,
                channel_sms=False,
                is_digest=False,
            )
            for ntype, label, desc in DEFAULT_NOTIFICATION_TYPES
        ]
        return NotificationPreferencesResponse(preferences=defaults)

    @staticmethod
    async def update_preferences(
        user_id: int,
        preferences: List[NotificationChannelPreference],
        db=None,
    ) -> NotificationPreferencesResponse:
        """Bulk update notification preferences."""
        return NotificationPreferencesResponse(preferences=preferences)

    @staticmethod
    async def get_digest_config(user_id: int, db=None) -> DigestConfig:
        """Get digest configuration."""
        return DigestConfig()

    @staticmethod
    async def update_digest_config(
        user_id: int, config: DigestConfig, db=None
    ) -> DigestConfig:
        """Update digest configuration."""
        return config

    @staticmethod
    async def get_quiet_hours(user_id: int, db=None) -> QuietHoursConfig:
        """Get quiet hours configuration."""
        return QuietHoursConfig()

    @staticmethod
    async def update_quiet_hours(
        user_id: int, config: QuietHoursConfig, db=None
    ) -> QuietHoursConfig:
        """Update quiet hours configuration."""
        return config

    @staticmethod
    async def get_full_settings(user_id: int, db=None) -> FullNotificationSettings:
        """Get complete notification settings."""
        prefs = await NotificationPreferencesService.get_preferences(user_id, db)
        digest = await NotificationPreferencesService.get_digest_config(user_id, db)
        quiet = await NotificationPreferencesService.get_quiet_hours(user_id, db)
        return FullNotificationSettings(
            preferences=prefs.preferences,
            digest=digest,
            quiet_hours=quiet,
        )
