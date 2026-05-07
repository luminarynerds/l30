# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Review Response Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module re-exports review response notification methods from the unified service.
"""

from .notifications import (
    UnifiedNotificationService as ReviewResponseNotificationService,
)

__all__ = [
    "ReviewResponseNotificationService",
]
