"""
Unified Notification Service

Consolidates all notification functionality across the system using a template/strategy pattern.
Handles notifications for:
- Library patron circulation (checkouts, holds, overdue)
- Makerspace (reservations, jobs, certifications, workshops)
- Homebound deliveries (scheduled, status updates, feedback)
- Alerts (privacy, moderation)
- Emergency notifications (911, security, fire, medical)
- Review responses (cannabis, ebook, event)
- Staff operational alerts (daily dashboard)
- Author payouts

This unified service reduces code duplication and provides a consistent interface
for all notification types across the system.
"""

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from enum import Enum
from typing import Dict, List, Optional, Tuple

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_email, COLORS
from ..models.notification import (
    NotificationQueue, NotificationHistory, NotificationStatus, NotificationType as DBNotificationType
)

settings = get_settings()
logger = logging.getLogger(__name__)


class NotificationType(str, Enum):
    """Unified notification types across all domains."""

    # Library Patron Circulation
    CHECKOUT_RECEIPT = "checkout_receipt"
    DUE_DATE_REMINDER = "due_date_reminder"
    OVERDUE_NOTICE = "overdue_notice"
    HOLD_READY = "hold_ready"
    HOLD_EXPIRING = "hold_expiring"

    # Makerspace Reservations
    RESERVATION_CREATED = "reservation_created"
    RESERVATION_REMINDER = "reservation_reminder"
    RESERVATION_CANCELLED = "reservation_cancelled"

    # Makerspace Jobs
    JOB_SUBMITTED = "job_submitted"
    JOB_APPROVED = "job_approved"
    JOB_REJECTED = "job_rejected"
    JOB_READY_PICKUP = "job_ready_pickup"

    # Makerspace Waitlist & Workshops
    WAITLIST_JOINED = "waitlist_joined"
    WAITLIST_SLOT_AVAILABLE = "waitlist_slot_available"
    WORKSHOP_REGISTERED = "workshop_registered"
    WORKSHOP_REMINDER = "workshop_reminder"

    # Makerspace Certifications
    CERTIFICATION_EXPIRING = "certification_expiring"
    CERTIFICATION_COMPLETED = "certification_completed"

    # Homebound Delivery
    DELIVERY_REMINDER = "delivery_reminder"
    DELIVERY_SCHEDULED = "delivery_scheduled"
    DELIVERY_RESCHEDULED = "delivery_rescheduled"
    DELIVERY_OUT_FOR_DELIVERY = "delivery_out_for_delivery"
    DELIVERY_COMPLETED = "delivery_completed"
    DELIVERY_FAILED = "delivery_failed"
    FEEDBACK_REQUEST = "feedback_request"
    VOLUNTEER_ASSIGNED = "volunteer_assigned"
    ENROLLMENT_APPROVED = "enrollment_approved"
    ENROLLMENT_PAUSED = "enrollment_paused"

    # Alerts
    PRIVACY_ALERT = "privacy_alert"
    MODERATION_ALERT = "moderation_alert"
    DAILY_DIGEST = "daily_digest"

    # Emergency
    POLICE_911 = "police_911"
    SECURITY_ALERT = "security_alert"
    BUILDING_STAFF_ALERT = "building_staff_alert"
    FIRE_ALERT = "fire_alert"
    MEDICAL_ALERT = "medical_alert"

    # Review Responses
    REVIEW_RESPONSE = "review_response"

    # Payouts
    PAYOUT_SENT = "payout_sent"
    EARNINGS_SUMMARY = "earnings_summary"
    PAYOUT_FAILED = "payout_failed"


@dataclass
class NotificationTemplate:
    """Template for rendering notification content."""
    subject: str
    body: str
    html_body: Optional[str] = None
    sms_body: Optional[str] = None

    def render(self, context: Dict) -> Tuple[str, str, Optional[str], Optional[str]]:
        """Render template with context variables."""
        try:
            subject = self.subject.format(**context)
            body = self.body.format(**context)
            html = self.html_body.format(**context) if self.html_body else None
            sms = self.sms_body.format(**context) if self.sms_body else None
            return subject, body, html, sms
        except KeyError as e:
            logger.warning(f"Missing template variable: {e}")
            return self.subject, self.body, self.html_body, self.sms_body


@dataclass
class NotificationContent:
    """Content structure for notifications."""
    user_id: Optional[int] = None
    recipient_email: Optional[str] = None
    recipient_phone: Optional[str] = None
    subject: str = ""
    body: str = ""
    html_body: Optional[str] = None
    sms_body: Optional[str] = None
    context_data: Dict = None
    channels: List[str] = None
    scheduled_for: Optional[datetime] = None

    def __post_init__(self):
        if self.context_data is None:
            self.context_data = {}
        if self.channels is None:
            self.channels = ["email"]


class DomainTemplateProvider:
    """Provides notification templates for each domain."""

    @staticmethod
    def get_templates() -> Dict[NotificationType, NotificationTemplate]:
        """Get all notification templates."""
        return {
            # ==================================================================
            # LIBRARY PATRON CIRCULATION
            # ==================================================================
            NotificationType.CHECKOUT_RECEIPT: NotificationTemplate(
                subject="Checkout Receipt: {item_title}",
                body="Item {item_title} checked out. Due: {due_date}",
                html_body=DomainTemplateProvider._render_checkout_receipt()
            ),

            NotificationType.DUE_DATE_REMINDER: NotificationTemplate(
                subject="Due Date Reminder: {item_title}",
                body="Item {item_title} is due in {days_until_due} day(s)",
                html_body=DomainTemplateProvider._render_due_date_reminder()
            ),

            NotificationType.OVERDUE_NOTICE: NotificationTemplate(
                subject="Overdue Notice: {item_title}",
                body="Item {item_title} is {days_overdue} day(s) overdue",
                html_body=DomainTemplateProvider._render_overdue_notice()
            ),

            NotificationType.HOLD_READY: NotificationTemplate(
                subject="Your Hold is Ready: {item_title}",
                body="Item {item_title} is ready for pickup until {expires_at}",
                html_body=DomainTemplateProvider._render_hold_ready()
            ),

            NotificationType.HOLD_EXPIRING: NotificationTemplate(
                subject="Hold Expiring Soon: {item_title}",
                body="Your hold expires in {days_until_expiry} day(s)",
                html_body=DomainTemplateProvider._render_hold_expiring()
            ),

            # ==================================================================
            # MAKERSPACE
            # ==================================================================
            NotificationType.RESERVATION_CREATED: NotificationTemplate(
                subject="Makerspace Reservation Confirmed - {resource_name}",
                body="Your reservation for {resource_name} is confirmed for {start_time}"
            ),

            NotificationType.RESERVATION_REMINDER: NotificationTemplate(
                subject="Reminder: Makerspace Reservation Tomorrow - {resource_name}",
                body="Your reservation for {resource_name} is tomorrow at {start_time}"
            ),

            NotificationType.JOB_SUBMITTED: NotificationTemplate(
                subject="Job Submitted: {job_number}",
                body="Your job {job_number} has been submitted and is awaiting review"
            ),

            NotificationType.JOB_APPROVED: NotificationTemplate(
                subject="Job Approved: {job_number}",
                body="Great news! Your job {job_number} has been approved"
            ),

            NotificationType.JOB_REJECTED: NotificationTemplate(
                subject="Job Review Update: {job_number}",
                body="Your job {job_number} could not be approved. Reason: {rejection_reason}"
            ),

            NotificationType.JOB_READY_PICKUP: NotificationTemplate(
                subject="Ready for Pickup: {job_number}",
                body="Your print job {job_number} is ready for pickup"
            ),

            NotificationType.CERTIFICATION_EXPIRING: NotificationTemplate(
                subject="Certification Expiring Soon: {cert_type}",
                body="Your {cert_type} certification expires in {days_until_expiry} days"
            ),

            NotificationType.CERTIFICATION_COMPLETED: NotificationTemplate(
                subject="Congratulations! Certification Complete: {cert_type}",
                body="You've successfully completed your {cert_type} certification"
            ),

            # ==================================================================
            # HOMEBOUND DELIVERY
            # ==================================================================
            NotificationType.DELIVERY_REMINDER: NotificationTemplate(
                subject="Reminder: Library Delivery Tomorrow",
                body="Your library delivery is scheduled for tomorrow at {time_window}",
                sms_body="Library delivery reminder: Tomorrow {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_SCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Scheduled",
                body="Delivery scheduled for {delivery_date} at {time_window}",
                sms_body="Library delivery scheduled for {delivery_date} between {time_window}."
            ),

            NotificationType.DELIVERY_RESCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Rescheduled",
                body="New date: {delivery_date} at {time_window} (was {original_date})"
            ),

            NotificationType.DELIVERY_OUT_FOR_DELIVERY: NotificationTemplate(
                subject="Your Library Delivery is On Its Way!",
                body="Estimated arrival: {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_COMPLETED: NotificationTemplate(
                subject="Your Library Delivery Has Arrived",
                body="{items_delivered} items delivered. Items due: {due_date}"
            ),

            NotificationType.ENROLLMENT_APPROVED: NotificationTemplate(
                subject="Welcome to Library Homebound Services!",
                body="Your application approved. First delivery: {first_delivery_date}"
            ),

            # ==================================================================
            # ALERTS
            # ==================================================================
            NotificationType.PRIVACY_ALERT: NotificationTemplate(
                subject="Privacy Alert: {alert_type}",
                body="Alert severity: {severity}. Changes made: {change_count}"
            ),

            NotificationType.MODERATION_ALERT: NotificationTemplate(
                subject="Moderation Alert: {alert_type}",
                body="Pending items: {pending_count}. Overdue: {overdue_count}"
            ),

            # ==================================================================
            # REVIEW RESPONSES
            # ==================================================================
            NotificationType.REVIEW_RESPONSE: NotificationTemplate(
                subject="New Response to Your Review",
                body="{responder_name} responded to your review"
            ),

            # ==================================================================
            # PAYOUTS
            # ==================================================================
            NotificationType.PAYOUT_SENT: NotificationTemplate(
                subject="Royalty Payout Received - ${amount:.2f}",
                body="Your payout of ${amount:.2f} has been processed (ID: {transfer_id})"
            ),

            NotificationType.EARNINGS_SUMMARY: NotificationTemplate(
                subject="Your {period} Royalty Earnings Summary",
                body="Total earnings: ${total_earnings:.2f} from {total_checkouts} checkouts"
            ),
        }

    @staticmethod
    def _render_checkout_receipt() -> str:
        """Render checkout receipt HTML."""
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Item Checked Out</h2>
            <p>Hi {{user_name}},</p>
            <p>You have successfully checked out the following item:</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {{COLORS['heading']}};">{{item_title}}</h3>
                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold;">Due Date:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{{due_date}}</td>
                    </tr>
                </table>
            </div>
            <p>Please return this item by the due date so others can enjoy it too!</p>
            <hr style="border: none; border-top: 1px solid {{COLORS['divider']}}; margin: 30px 0;">
            <p style="color: {{COLORS['text_light']}}; font-size: 12px;">
                {{app_name}}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

    @staticmethod
    def _render_due_date_reminder() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Due Date Reminder</h2>
            <p>Hi {{user_name}},</p>
            <p>This is a friendly reminder that the following item is due in {{days_until_due}} day(s):</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Due:</strong> {{due_date}}</p>
            </div>
            <p>Please return or renew this item before the due date.</p>
        </div>
        """

    @staticmethod
    def _render_overdue_notice() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #C0392B;">Overdue Notice</h2>
            <p>Hi {{user_name}},</p>
            <p>The following item is now <strong>{{days_overdue}} day(s) overdue</strong>.</p>
            <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
                <h3>{{item_title}}</h3>
                <p><strong>Was Due:</strong> {{due_date}}</p>
            </div>
            <p>Please return this item when you can so others can enjoy it.</p>
        </div>
        """

    @staticmethod
    def _render_hold_ready() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Your Hold is Ready!</h2>
            <p>Hi {{user_name}},</p>
            <p>Great news! The item you placed on hold is now available for pickup.</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Pickup By:</strong> {{expires_at}}</p>
            </div>
            <p>Please pick up your item by the date shown above.</p>
        </div>
        """

    @staticmethod
    def _render_hold_expiring() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #E89B44;">Hold Expiring Soon</h2>
            <p>Hi {{user_name}},</p>
            <p>Your hold will expire in {{days_until_expiry}} day(s). Please pick up your item soon!</p>
            <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Expires:</strong> {{expires_at}}</p>
            </div>
        </div>
        """


class UnifiedNotificationService:
    """
    Unified notification service using template/strategy pattern.

    Provides a single interface for all notification types across all domains.
    Uses NotificationTemplate for rendering and NotificationType enum for routing.
    """

    def __init__(self):
        """Initialize the unified service with all templates."""
        self.templates = DomainTemplateProvider.get_templates()

    async def send_notification(
        self,
        notification_type: NotificationType,
        recipient_email: Optional[str],
        subject: str,
        html_body: str,
        context_data: Dict,
        user_id: Optional[int] = None,
        scheduled_for: Optional[datetime] = None,
        db: Optional[AsyncSession] = None,
    ) -> Optional[NotificationQueue]:
        """
        Send a notification through the appropriate channels.

        Args:
            notification_type: Type of notification to send
            recipient_email: Email address to send to
            subject: Email subject line
            html_body: HTML email body
            context_data: Context variables for rendering
            user_id: Associated user ID
            scheduled_for: Schedule notification for later
            db: Database session for queuing

        Returns:
            NotificationQueue record if queued, else sends directly
        """
        if not recipient_email:
            logger.warning(f"No recipient email for {notification_type}")
            return None

        if scheduled_for is None:
            scheduled_for = datetime.now(timezone.utc)

        # If database session provided, queue the notification
        if db:
            return await self.queue_notification(
                user_id=user_id or 0,
                notification_type=self._map_to_db_type(notification_type),
                recipient_email=recipient_email,
                subject=subject,
                html_body=html_body,
                context_data=context_data,
                scheduled_for=scheduled_for,
                db=db,
            )
        else:
            # Send directly
            success = await send_email(
                to_email=recipient_email,
                subject=subject,
                html_content=html_body,
            )
            if not success:
                logger.error(f"Failed to send {notification_type} to {recipient_email}")
            return None

    async def queue_notification(
        self,
        user_id: int,
        notification_type: DBNotificationType,
        recipient_email: str,
        subject: str,
        html_body: str,
        context_data: Dict,
        scheduled_for: Optional[datetime] = None,
        db: Optional[AsyncSession] = None,
    ) -> Optional[NotificationQueue]:
        """Queue a notification for batch sending."""
        if not db:
            return None

        if scheduled_for is None:
            scheduled_for = datetime.now(timezone.utc)

        notification = NotificationQueue(
            user_id=user_id,
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject=subject,
            html_body=html_body,
            context_data=context_data,
            scheduled_for=scheduled_for,
        )

        db.add(notification)
        await db.flush()
        return notification

    async def send_queued_notifications(
        self, db: AsyncSession, batch_size: int = 50
    ) -> Dict[str, int]:
        """Process and send queued notifications."""
        now = datetime.now(timezone.utc)

        # Get pending notifications that are due
        result = await db.execute(
            select(NotificationQueue)
            .where(
                and_(
                    NotificationQueue.status == NotificationStatus.PENDING,
                    NotificationQueue.scheduled_for <= now,
                )
            )
            .limit(batch_size)
        )
        notifications = result.scalars().all()

        sent_count = 0
        failed_count = 0

        for notification in notifications:
            try:
                success = await send_email(
                    to_email=notification.recipient_email,
                    subject=notification.subject,
                    html_content=notification.html_body,
                )

                if success:
                    notification.status = NotificationStatus.SENT
                    notification.sent_at = now
                    sent_count += 1

                    # Create history record
                    history = NotificationHistory(
                        user_id=notification.user_id,
                        notification_type=notification.notification_type,
                        recipient_email=notification.recipient_email,
                        subject=notification.subject,
                        context_data=notification.context_data,
                        sent_at=now,
                        success=True,
                    )
                    db.add(history)
                else:
                    notification.retry_count += 1
                    if notification.retry_count >= 3:
                        notification.status = NotificationStatus.FAILED
                        notification.failed_at = now
                        notification.failure_reason = "Max retries exceeded"
                        failed_count += 1
                    else:
                        notification.scheduled_for = now + timedelta(hours=1)

            except Exception as e:
                logger.error(
                    f"Failed to send notification {notification.id}: {e}",
                    exc_info=True,
                )
                notification.retry_count += 1
                if notification.retry_count >= 3:
                    notification.status = NotificationStatus.FAILED
                    notification.failed_at = now
                    notification.failure_reason = str(e)
                    failed_count += 1
                else:
                    notification.scheduled_for = now + timedelta(hours=1)

        await db.commit()

        return {
            "processed": len(notifications),
            "sent": sent_count,
            "failed": failed_count,
            "pending_retries": len(notifications) - sent_count - failed_count,
        }

    @staticmethod
    def _map_to_db_type(notification_type: NotificationType) -> DBNotificationType:
        """Map UnifiedNotificationType to database NotificationType."""
        # Map to the appropriate database type
        mapping = {
            NotificationType.CHECKOUT_RECEIPT: DBNotificationType.CHECKOUT_RECEIPT,
            NotificationType.DUE_DATE_REMINDER: DBNotificationType.DUE_DATE_REMINDER,
            NotificationType.OVERDUE_NOTICE: DBNotificationType.OVERDUE_NOTICE,
            NotificationType.HOLD_READY: DBNotificationType.HOLD_READY,
            NotificationType.HOLD_EXPIRING: DBNotificationType.HOLD_EXPIRING,
            NotificationType.REVIEW_RESPONSE: DBNotificationType.REVIEW_RESPONSE,
        }
        return mapping.get(notification_type, DBNotificationType.CHECKOUT_RECEIPT)


class NotificationFactory:
    """
    Factory for creating domain-specific notification handlers.
    Maintains backward compatibility while routing to unified service.
    """

    _unified_service = UnifiedNotificationService()

    @classmethod
    def get_unified_service(cls) -> UnifiedNotificationService:
        """Get the unified notification service."""
        return cls._unified_service

    @classmethod
    async def send_patron_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        subject: str,
        html_body: str,
        context_data: Dict,
        user_id: Optional[int] = None,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send a patron-related notification."""
        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject=subject,
            html_body=html_body,
            context_data=context_data,
            user_id=user_id,
            db=db,
        )
        return result is not None

    @classmethod
    async def send_makerspace_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send a makerspace-related notification."""
        template = cls._unified_service.templates.get(notification_type)
        if not template:
            logger.warning(f"No template for {notification_type}")
            return False

        subject, body, html, sms = template.render(context_data)

        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject=subject,
            html_body=html or body,
            context_data=context_data,
            db=db,
        )
        return result is not None

    @classmethod
    async def send_delivery_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send a delivery-related notification."""
        template = cls._unified_service.templates.get(notification_type)
        if not template:
            logger.warning(f"No template for {notification_type}")
            return False

        subject, body, html, sms = template.render(context_data)

        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject=subject,
            html_body=html or body,
            context_data=context_data,
            db=db,
        )
        return result is not None

    @classmethod
    async def send_alert_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        subject: str,
        body: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send an alert notification (privacy, moderation, etc)."""
        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject=subject,
            html_body=body,
            context_data=context_data,
            db=db,
        )
        return result is not None

    @classmethod
    async def send_emergency_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        message: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        """Send an emergency notification."""
        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject="EMERGENCY ALERT",
            html_body=message,
            context_data=context_data,
            db=db,
        )
        return result is not None


# Singleton instances for backward compatibility
notification_service = UnifiedNotificationService()
notification_factory = NotificationFactory()
