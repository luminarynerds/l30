# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Patron Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module re-exports the unified service with the original API signatures.
"""

from .notifications import (
    UnifiedNotificationService as NotificationService,
    notification_service,
    NotificationType,
    NotificationTemplate,
    NotificationContent,
)

__all__ = [
    "NotificationService",
    "notification_service",
]
