# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Alert Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module provides the AlertNotificationService class backed by the unified service.
"""

from sqlalchemy.ext.asyncio import AsyncSession

from .notifications import notification_service as _unified


class AlertNotificationService:
    """Send notifications for alerts (privacy, moderation, etc).

    Thin wrapper over UnifiedNotificationService for backward compatibility.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def notify_privacy_alert(self, alert) -> bool:
        return await _unified.notify_privacy_alert(alert, self.db)

    async def notify_moderation_alert(self, alert) -> bool:
        return await _unified.notify_moderation_alert(alert, self.db)

    async def send_daily_digest(self) -> bool:
        return await _unified.send_daily_digest(self.db)
