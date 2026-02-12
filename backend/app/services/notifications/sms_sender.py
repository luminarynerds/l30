"""
SMS notification sender.

Handles SMS delivery for notifications.
"""

import logging
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.notification import NotificationPreferences
from .preferences import PreferencesManager

settings = get_settings()
logger = logging.getLogger(__name__)


# =============================================================================
# SMS Sender Service
# =============================================================================


class SMSSenderService:
    """Handles SMS notification delivery."""

    async def send_hold_ready_sms(
        self,
        user_id: int,
        item_title: str,
        expires_date: str,
        db: AsyncSession,
    ) -> bool:
        """Send SMS notification when a hold is ready for pickup."""
        from .sms_service import sms_service, SMSNotificationType, DEFAULT_TEMPLATES

        if not settings.sms_enabled:
            return False

        prefs = await PreferencesManager.get_or_create_preferences(user_id, db)

        if not prefs.sms_notifications_enabled or not prefs.sms_phone_verified:
            return False

        if not prefs.sms_hold_ready:
            return False

        if len(item_title) > 30:
            item_title = item_title[:27] + "..."

        template = DEFAULT_TEMPLATES.get(SMSNotificationType.HOLD_READY, "")
        message = sms_service.render_template(template, {
            "title": item_title,
            "expires_date": expires_date,
            "phone": "",
        })

        try:
            await sms_service.queue_sms(
                user_id=user_id,
                phone_number=prefs.sms_phone_number,
                notification_type=SMSNotificationType.HOLD_READY,
                message=message,
                context_data={"item_title": item_title},
                db=db,
            )
            return True
        except Exception as e:
            logger.warning(f"Failed to queue hold ready SMS: {e}")
            return False
