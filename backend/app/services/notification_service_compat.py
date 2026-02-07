"""
Compatibility layer for migrated notification services.

This module maintains backward compatibility by providing aliases to the
unified notification service. All old service imports are redirected to
the new unified_notification_service.

To migrate code:
- Old: from .notification_service import NotificationService
- New: from .unified_notification_service import UnifiedNotificationService (or use this compat layer)
"""

# Re-export the unified service with old names for backward compatibility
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
