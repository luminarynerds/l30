# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Makerspace Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module re-exports the makerspace notification methods from the unified service.
"""

from .notifications import (
    UnifiedNotificationService as MakerspaceNotificationService,
    notification_service as makerspace_notification_service,
)

__all__ = [
    "MakerspaceNotificationService",
    "makerspace_notification_service",
]
