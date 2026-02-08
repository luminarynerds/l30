"""
Payout Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module re-exports payout notification methods from the unified service.
"""

from .unified_notification_service import (
    UnifiedNotificationService as PayoutNotificationService,
)

__all__ = [
    "PayoutNotificationService",
]
