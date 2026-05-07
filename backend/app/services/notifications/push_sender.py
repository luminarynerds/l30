# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Push notification sender.

Handles push notification delivery.
"""

import logging
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)


# =============================================================================
# Push Sender Service
# =============================================================================


class PushSenderService:
    """Handles push notification delivery."""

    async def send_push_notification(
        self,
        user_id: int,
        title: str,
        body: str,
        data: Optional[dict] = None,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send a push notification to a user."""
        if not settings.push_enabled:
            logger.warning("Push notifications are not enabled")
            return False

        # Push delivery is not yet configured - report honestly
        logger.warning(
            "Push notifications not configured: no push provider integrated. "
            f"Notification '{title}' for user {user_id} was NOT sent. "
            "Configure a push provider (FCM, OneSignal, etc.) to enable this feature."
        )
        return False
