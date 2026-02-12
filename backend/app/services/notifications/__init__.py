"""
Notification services package.

This package provides a unified interface for sending notifications across all domains
including patron circulation, makerspace, delivery, alerts, emergency, reviews, and payouts.

The package is organized into specialized modules:
- base.py: Core types and interfaces
- templates.py: Template provider for all notification types
- email_sender.py: Email delivery service
- sms_sender.py: SMS delivery service
- push_sender.py: Push notification service
- preferences.py: User preference management
- batching.py: Batch sending logic
"""

from .base import (
    NotificationType,
    NotificationChannel,
    NotificationTemplate,
    NotificationContent,
    NotificationRecipient,
    NotificationResult,
    NotificationConfig,
)
from .preferences import PreferencesManager
from .email_sender import EmailSenderService
from .sms_sender import SMSSenderService
from .push_sender import PushSenderService
from .batching import BatchNotificationService
from .templates import DomainTemplateProvider

# For backward compatibility, import from unified service and re-export
try:
    from ..unified_notification_service import (
        UnifiedNotificationService,
        notification_service,
        notification_factory,
        NotificationFactory,
    )
except ImportError:
    # During transition, these might not be available yet
    UnifiedNotificationService = None
    notification_service = None
    notification_factory = None
    NotificationFactory = None

__all__ = [
    # Types
    "NotificationType",
    "NotificationChannel",
    "NotificationTemplate",
    "NotificationContent",
    "NotificationRecipient",
    "NotificationResult",
    "NotificationConfig",
    # Services
    "PreferencesManager",
    "EmailSenderService",
    "SMSSenderService",
    "PushSenderService",
    "BatchNotificationService",
    "DomainTemplateProvider",
    # Backward compatibility
    "UnifiedNotificationService",
    "notification_service",
    "notification_factory",
    "NotificationFactory",
]
