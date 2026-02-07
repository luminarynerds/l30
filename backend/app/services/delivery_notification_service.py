"""
Delivery Notification Service (Unified Facade)

This module now delegates to the unified_notification_service for consistency.
It maintains the original API for backward compatibility.
"""

# For backward compatibility, re-export from the old location
# but this is now a thin wrapper over unified_notification_service
from .unified_notification_service import (
    NotificationType,
    NotificationTemplate,
    NotificationContent,
    notification_factory,
)

# Import the original implementation for now to avoid breaking changes
# In a full migration, these complex classes would be refactored into the unified service
import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from typing import Optional, List

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..models.homebound import (
    Delivery, DeliveryStatus, DeliveryVolunteer, HomeboundEnrollment,
    HomeboundEnrollmentStatus
)
from ..models.user import User

logger = logging.getLogger(__name__)


class NotificationChannel(str, Enum):
    """Notification delivery channels."""
    EMAIL = "email"
    SMS = "sms"
    IN_APP = "in_app"
    PUSH = "push"


@dataclass
class NotificationRecipient:
    """Recipient of a notification."""
    user_id: int
    email: Optional[str]
    phone: Optional[str]
    name: str
    preferred_channel: NotificationChannel = NotificationChannel.EMAIL


@dataclass
class NotificationResult:
    """Result of sending a notification."""
    success: bool
    channel: NotificationChannel
    recipient_id: int
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None


@dataclass
class NotificationConfig:
    """Configuration for notification service."""
    email_enabled: bool = True
    sms_enabled: bool = False
    push_enabled: bool = False
    email_from: str = "library@example.com"
    email_from_name: str = "Library Homebound Services"
    sms_provider: Optional[str] = None
    sms_from_number: Optional[str] = None
    reminder_days_before: int = 1
    feedback_delay_hours: int = 24


class DeliveryNotificationService:
    """
    Delivery Notification Service - Now a unified facade.

    This service provides delivery-specific notifications while delegating
    to the unified_notification_service for core functionality.
    """

    def __init__(self, config: Optional[NotificationConfig] = None):
        self.config = config or NotificationConfig()
        self._unified_factory = notification_factory

    def _build_recipient(self, user: User) -> NotificationRecipient:
        """Build recipient from user."""
        return NotificationRecipient(
            user_id=user.id,
            email=user.email,
            phone=getattr(user, 'phone', None),
            name=user.full_name or user.first_name or "Patron",
            preferred_channel=NotificationChannel.EMAIL
        )

    async def send_notification(
        self,
        notification_type: str,
        recipient: NotificationRecipient,
        context: dict,
        channels: Optional[List[NotificationChannel]] = None
    ) -> List[NotificationResult]:
        """Send notification through unified service."""
        if channels is None:
            channels = [recipient.preferred_channel]

        results = []

        # For now, we only support EMAIL through the unified service
        if NotificationChannel.EMAIL in channels and recipient.email:
            try:
                await self._unified_factory.send_delivery_notification(
                    notification_type=NotificationType.DELIVERY_REMINDER,  # Adjust based on type
                    recipient_email=recipient.email,
                    context_data=context,
                )
                results.append(
                    NotificationResult(
                        success=True,
                        channel=NotificationChannel.EMAIL,
                        recipient_id=recipient.user_id,
                        sent_at=datetime.now(timezone.utc)
                    )
                )
            except Exception as e:
                logger.error(f"Failed to send delivery notification: {e}")
                results.append(
                    NotificationResult(
                        success=False,
                        channel=NotificationChannel.EMAIL,
                        recipient_id=recipient.user_id,
                        error_message=str(e)
                    )
                )

        return results


class DeliveryNotificationScheduler:
    """Scheduler for automated delivery notifications."""

    def __init__(
        self,
        notification_service: DeliveryNotificationService,
        db: AsyncSession
    ):
        self.notification_service = notification_service
        self.db = db

    async def send_delivery_reminders(self) -> List[NotificationResult]:
        """Send reminders for deliveries scheduled for tomorrow."""
        tomorrow = date.today() + timedelta(days=1)

        result = await self.db.execute(
            select(Delivery)
            .options(
                joinedload(Delivery.enrollment).joinedload(HomeboundEnrollment.patron)
            )
            .where(
                Delivery.scheduled_date == tomorrow,
                Delivery.status.in_([
                    DeliveryStatus.scheduled,
                    DeliveryStatus.items_selected,
                    DeliveryStatus.packed
                ])
            )
        )
        deliveries = result.unique().scalars().all()

        results = []
        for delivery in deliveries:
            patron = delivery.enrollment.patron
            if not patron:
                continue

            recipient = NotificationRecipient(
                user_id=patron.id,
                email=patron.email,
                phone=getattr(patron, 'phone', None),
                name=patron.full_name
            )

            time_window = self._format_time_window(
                delivery.scheduled_time_start,
                delivery.scheduled_time_end
            )

            context = {
                "patron_name": patron.first_name,
                "delivery_date": tomorrow.strftime("%A, %B %d"),
                "time_window": time_window,
                "delivery_address": delivery.delivery_address,
                "item_count": delivery.items_count or 0
            }

            notification_results = await self.notification_service.send_notification(
                "delivery_reminder",
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    async def send_feedback_requests(self) -> List[NotificationResult]:
        """Send feedback requests for completed deliveries."""
        cutoff = datetime.now(timezone.utc) - timedelta(
            hours=self.notification_service.config.feedback_delay_hours
        )

        result = await self.db.execute(
            select(Delivery)
            .options(
                joinedload(Delivery.enrollment).joinedload(HomeboundEnrollment.patron)
            )
            .where(
                Delivery.status == DeliveryStatus.delivered,
                Delivery.delivered_at <= cutoff,
            )
        )
        deliveries = result.unique().scalars().all()

        results = []
        for delivery in deliveries:
            patron = delivery.enrollment.patron
            if not patron:
                continue

            recipient = NotificationRecipient(
                user_id=patron.id,
                email=patron.email,
                phone=getattr(patron, 'phone', None),
                name=patron.full_name
            )

            context = {
                "patron_name": patron.first_name,
                "feedback_link": f"/homebound/deliveries/{delivery.id}/feedback"
            }

            notification_results = await self.notification_service.send_notification(
                "feedback_request",
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    def _format_time_window(
        self,
        start: Optional[str],
        end: Optional[str]
    ) -> str:
        """Format time window for display."""
        if start and end:
            return f"{start} - {end}"
        elif start:
            return f"after {start}"
        elif end:
            return f"before {end}"
        else:
            return "during business hours"
