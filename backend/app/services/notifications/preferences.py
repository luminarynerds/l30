# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
User notification preferences management.

Handles getting and updating user notification preferences.
"""

import logging
from typing import Dict, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.notification import NotificationPreferences

logger = logging.getLogger(__name__)


# =============================================================================
# Preferences Service
# =============================================================================


class PreferencesManager:
    """Manages user notification preferences."""

    @staticmethod
    async def get_or_create_preferences(
        user_id: int, db: AsyncSession
    ) -> NotificationPreferences:
        """Get or create notification preferences for a user."""
        result = await db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == user_id
            )
        )
        prefs = result.scalar_one_or_none()

        if not prefs:
            prefs = NotificationPreferences(user_id=user_id)
            db.add(prefs)
            await db.flush()

        return prefs

    @staticmethod
    async def update_preferences(
        user_id: int, preferences_data: dict, db: AsyncSession
    ) -> NotificationPreferences:
        """Update notification preferences for a user."""
        prefs = await PreferencesManager.get_or_create_preferences(user_id, db)

        for key, value in preferences_data.items():
            if hasattr(prefs, key):
                setattr(prefs, key, value)

        await db.commit()
        await db.refresh(prefs)
        return prefs
