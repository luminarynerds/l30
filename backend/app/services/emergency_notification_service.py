# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Emergency Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module provides the EmergencyNotificationService class backed by the unified service.
"""

from typing import List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from .notifications import notification_service as _unified


class EmergencyNotificationService:
    """Service for sending emergency notifications.

    Thin wrapper over UnifiedNotificationService for backward compatibility.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def notify_police_911(
        self,
        panic_alert,
        emergency_type: str = "security_emergency",
        location_details: Optional[str] = None,
    ):
        return await _unified.notify_police_911(
            panic_alert, self.db, emergency_type, location_details
        )

    async def notify_security_company(
        self,
        panic_alert,
        company_name: str = "Building Security Company",
        phone: Optional[str] = None,
    ):
        return await _unified.notify_security_company(
            panic_alert, self.db, company_name, phone
        )

    async def notify_building_staff(self, panic_alert) -> List:
        return await _unified.notify_building_staff(panic_alert, self.db)
