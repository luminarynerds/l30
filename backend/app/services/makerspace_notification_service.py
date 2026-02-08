"""
Makerspace Notification Service - Backward Compatibility Shim

All functionality has been consolidated into unified_notification_service.py.
This module re-exports the makerspace notification methods from the unified service.
"""

from .unified_notification_service import (
    UnifiedNotificationService as MakerspaceNotificationService,
    notification_service as makerspace_notification_service,
)

__all__ = [
    "MakerspaceNotificationService",
    "makerspace_notification_service",
]
