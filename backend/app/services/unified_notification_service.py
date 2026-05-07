# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unified Notification Service - Backward Compatibility Module

This module has been refactored into domain-specific services under
the `notifications/` package. All classes, types, and singleton instances
are re-exported here for backward compatibility.

Domain-specific services:
- notifications/circulation.py - Checkout, holds, overdues
- notifications/emergency.py - 911, security, fire, medical
- notifications/makerspace.py - Reservations, jobs, workshops, certifications
- notifications/delivery.py - HomeDelivery deliveries
- notifications/alerts.py - Privacy, moderation alerts
- notifications/author.py - Royalty payouts
- notifications/reviews.py - Review response notifications

Shared infrastructure:
- notifications/types.py - Enums and data structures
- notifications/templates.py - Email template rendering
- notifications/base.py - Base class with common utilities
"""

# Re-export everything from the notifications package for backward compatibility.
# Any code that imports from `unified_notification_service` will continue to work.
from .notifications import (
    # Types
    NotificationType,
    NotificationChannel,
    NotificationTemplate,
    NotificationContent,
    NotificationRecipient,
    NotificationResult,
    NotificationConfig,
    # Domain-specific type enums
    CirculationNotificationType,
    MakerspaceNotificationType,
    DeliveryNotificationType,
    AlertNotificationType,
    EmergencyNotificationType,
    PayoutNotificationType,
    ReviewNotificationType,
    # Base class
    BaseNotificationService,
    # Domain services
    CirculationNotificationService,
    EmergencyNotificationService,
    MakerspaceNotificationService,
    DeliveryNotificationService,
    AlertNotificationService,
    AuthorNotificationService,
    ReviewNotificationService,
    # Template provider
    DomainTemplateProvider,
    # Facade and factory
    UnifiedNotificationService,
    NotificationFactory,
    # Singleton instances
    notification_service,
    notification_factory,
)

# Backward compatibility alias: some callers import NotificationType
# from this module as UnifiedNotificationType
UnifiedNotificationType = NotificationType

__all__ = [
    # Types
    "NotificationType",
    "UnifiedNotificationType",
    "NotificationChannel",
    "NotificationTemplate",
    "NotificationContent",
    "NotificationRecipient",
    "NotificationResult",
    "NotificationConfig",
    # Domain-specific type enums
    "CirculationNotificationType",
    "MakerspaceNotificationType",
    "DeliveryNotificationType",
    "AlertNotificationType",
    "EmergencyNotificationType",
    "PayoutNotificationType",
    "ReviewNotificationType",
    # Base class
    "BaseNotificationService",
    # Domain services
    "CirculationNotificationService",
    "EmergencyNotificationService",
    "MakerspaceNotificationService",
    "DeliveryNotificationService",
    "AlertNotificationService",
    "AuthorNotificationService",
    "ReviewNotificationService",
    # Template provider
    "DomainTemplateProvider",
    # Facade and factory (backward compatibility)
    "UnifiedNotificationService",
    "NotificationFactory",
    "notification_service",
    "notification_factory",
]
