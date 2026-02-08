"""
Compatibility layer for migrated notification services.

All notification services have been consolidated into unified_notification_service.py.
This module maintains backward compatibility by re-exporting with old names.
"""

from .unified_notification_service import (
    UnifiedNotificationService as NotificationService,
    NotificationFactory,
    NotificationType,
    NotificationTemplate,
    NotificationContent,
    notification_service,
    notification_factory,
)

__all__ = [
    "NotificationService",
    "NotificationFactory",
    "NotificationType",
    "NotificationTemplate",
    "NotificationContent",
    "notification_service",
    "notification_factory",
]
