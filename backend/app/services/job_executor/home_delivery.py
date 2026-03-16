"""Job execution functions for scheduled background tasks.

This module contains all the async job functions that are registered with
the scheduler. Each function handles a specific background task like:
- Fine calculations
- Hold expiration
- Notifications
- Room reservations
- Outreach services
- Database subscriptions
- Cache warming
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.frontend_routes import routes
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.audit_log import AuditAction, AuditLog
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.job_failure import JobSeverity
from ..models.multi_branch import BranchClosure, SystemSettings
from ..models.notification import NotificationPreferences, NotificationType
from ..models.permission import RoleSettings
from ..models.sms import SMSNotificationType
from ..models.room import Room, RoomReservation, ReservationStatus
from ..models.user import User, UserRole
from .job_failure_service import JobExecutionContext, process_retry_queue, cleanup_old_job_logs
from .schedule_utils import get_overdue_fine_per_day

settings = get_settings()
logger = get_logger(__name__)



async def send_home_delivery_reminders() -> None:
    """Send reminder notifications for home deliveries scheduled for tomorrow.

    This job runs daily at 8 AM and:
    1. Finds all deliveries scheduled for the next day
    2. Sends email/SMS reminders to patrons
    3. Includes delivery time window and item count
    4. Respects patron notification preferences

    Configurable via HOME_DELIVERY_REMINDER_DAYS setting.
    """
    logger.info("Starting home delivery reminder job")
    reminders_sent = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            from .delivery_notification_service import (
                DeliveryNotificationService,
                DeliveryNotificationScheduler,
                NotificationConfig,
            )

            # Initialize notification service with config from settings
            config = NotificationConfig(
                email_enabled=True,
                sms_enabled=settings.sms_enabled,
                email_from=settings.from_email,
                email_from_name="Library HomeDelivery Services",
                reminder_days_before=settings.home_delivery_reminder_days,
                feedback_delay_hours=settings.home_delivery_feedback_delay_hours,
            )

            notification_service = DeliveryNotificationService(config)
            scheduler_service = DeliveryNotificationScheduler(notification_service, db)

            results = await scheduler_service.send_delivery_reminders()

            for result in results:
                if result.success:
                    reminders_sent += 1
                else:
                    errors += 1
                    logger.warning(
                        "Failed to send delivery reminder",
                        extra={
                            "recipient_id": result.recipient_id,
                            "channel": result.channel.value,
                            "error": result.error_message,
                        },
                    )

        logger.info(
            "HomeDelivery delivery reminder job completed",
            extra={
                "reminders_sent": reminders_sent,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Error sending home delivery reminders: {e}", exc_info=True)
        raise


async def send_home_delivery_feedback_requests() -> None:
    """Send feedback request notifications for completed home deliveries.

    This job runs daily at 10 AM and:
    1. Finds deliveries completed 24+ hours ago (configurable)
    2. Skips deliveries that already have feedback
    3. Sends feedback request emails/SMS to patrons
    4. Links to the feedback submission page

    Configurable via HOME_DELIVERY_FEEDBACK_DELAY_HOURS setting.
    """
    logger.info("Starting home delivery feedback request job")
    requests_sent = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            from .delivery_notification_service import (
                DeliveryNotificationService,
                DeliveryNotificationScheduler,
                NotificationConfig,
            )

            # Initialize notification service with config from settings
            config = NotificationConfig(
                email_enabled=True,
                sms_enabled=settings.sms_enabled,
                email_from=settings.from_email,
                email_from_name="Library HomeDelivery Services",
                reminder_days_before=settings.home_delivery_reminder_days,
                feedback_delay_hours=settings.home_delivery_feedback_delay_hours,
            )

            notification_service = DeliveryNotificationService(config)
            scheduler_service = DeliveryNotificationScheduler(notification_service, db)

            results = await scheduler_service.send_feedback_requests()

            for result in results:
                if result.success:
                    requests_sent += 1
                else:
                    errors += 1
                    logger.warning(
                        "Failed to send feedback request",
                        extra={
                            "recipient_id": result.recipient_id,
                            "channel": result.channel.value,
                            "error": result.error_message,
                        },
                    )

        logger.info(
            "HomeDelivery feedback request job completed",
            extra={
                "requests_sent": requests_sent,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Error sending home delivery feedback requests: {e}", exc_info=True)
        raise


