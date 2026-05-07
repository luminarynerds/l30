# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SMS notification sender.

Handles SMS delivery for notifications.
"""

import logging
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...models.notification import NotificationPreferences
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
        if not settings.sms_enabled:
            logger.debug("SMS notifications are not enabled")
            return False

        prefs = await PreferencesManager.get_or_create_preferences(user_id, db)

        if not prefs.sms_notifications_enabled or not prefs.sms_phone_verified:
            logger.debug(f"User {user_id} has not opted in to SMS or phone not verified")
            return False

        if not prefs.sms_hold_ready:
            logger.debug(f"User {user_id} has opted out of hold ready SMS")
            return False

        if len(item_title) > 30:
            item_title = item_title[:27] + "..."

        # Simple SMS template for hold ready notification

        # SMS delivery is not yet configured - report honestly
        logger.warning(
            "SMS delivery not configured: no SMS provider integrated. "
            f"Hold-ready notification for user {user_id} was NOT sent. "
            "Configure an SMS provider (Twilio, AWS SNS, etc.) to enable this feature."
        )
        return False
