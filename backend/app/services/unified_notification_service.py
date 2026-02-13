"""
Unified Notification Service

Consolidates all notification functionality across the system using a template/strategy pattern.
Replaces 7 separate notification services:
- notification_service.py (patron circulation)
- alert_notification_service.py (privacy/moderation alerts)
- delivery_notification_service.py (homebound deliveries)
- emergency_notification_service.py (911/security/fire/medical)
- makerspace_notification_service.py (reservations/jobs/workshops/certs)
- payout_notification_service.py (author royalties)
- review_response_notification_service.py (review responses)

This unified service reduces ~3,000 lines of duplicated code and provides a consistent
interface for all notification types across the system.
"""

import logging
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from typing import Dict, List, Optional, Tuple

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from ..core.config import get_settings
from ..core.email import send_email, get_can_spam_footer, COLORS
from ..models.notification import (
    NotificationPreferences,
    NotificationQueue,
    NotificationHistory,
    NotificationStatus,
    NotificationType as DBNotificationType,
)
from ..models.user import User, UserRole

settings = get_settings()
logger = logging.getLogger(__name__)


# =============================================================================
# Core Types
# =============================================================================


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
    PANIC_ALERT = "panic_alert"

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


# Delivery-domain types (kept for backward compatibility)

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


# =============================================================================
# Template Provider
# =============================================================================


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
            # EMERGENCY / PANIC ALERTS
            # ==================================================================
            NotificationType.PANIC_ALERT: NotificationTemplate(
                subject="🚨 URGENT: Staff Panic Alert - {alert_number}",
                body="PANIC ALERT triggered at {location}. Staff member {staff_name} needs immediate assistance. Alert #{alert_number} at {triggered_at}",
                html_body=DomainTemplateProvider._render_panic_alert_email(),
                sms_body="🚨 URGENT: Panic alert at {location}. Staff: {staff_name}. Check app NOW. Alert #{alert_number}"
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

    @staticmethod
    def _render_panic_alert_email() -> str:
        """Render urgent panic alert email with high priority styling."""
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FFF5F5;">
            <div style="background-color: #C0392B; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0; font-size: 28px;">🚨 URGENT PANIC ALERT 🚨</h1>
            </div>

            <div style="padding: 30px; background-color: white; margin: 20px; border: 3px solid #C0392B; border-radius: 8px;">
                <h2 style="color: #C0392B; margin-top: 0;">Immediate Response Required</h2>

                <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; border-left: 4px solid #C0392B; margin: 20px 0;">
                    <table style="width: 100%;">
                        <tr>
                            <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Alert Number:</td>
                            <td style="padding: 8px 0; font-weight: bold;">{{{{alert_number}}}}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Location:</td>
                            <td style="padding: 8px 0;">{{{{location}}}}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Time:</td>
                            <td style="padding: 8px 0;">{{{{triggered_at}}}}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Triggered By:</td>
                            <td style="padding: 8px 0;">{{{{staff_name}}}}</td>
                        </tr>
                    </table>
                </div>

                <p style="font-size: 16px; font-weight: bold; color: #C0392B;">
                    A staff member has activated a panic alert and requires immediate assistance.
                </p>

                <p style="margin: 20px 0;">
                    <strong>Action Required:</strong><br>
                    1. Respond immediately to the location<br>
                    2. Acknowledge alert in the system<br>
                    3. Contact building security if needed
                </p>

                <p style="text-align: center; margin: 30px 0;">
                    <a href="{{{{alert_url}}}}"
                       style="background-color: #C0392B; color: white; padding: 15px 40px;
                              text-decoration: none; border-radius: 5px; display: inline-block;
                              font-weight: bold; font-size: 16px;">
                        ACKNOWLEDGE ALERT
                    </a>
                </p>

                {{{{situation_notes}}}}
            </div>

            <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
                <p style="margin: 0;">This is an automated emergency notification.</p>
                <p style="margin: 5px 0 0 0; font-weight: bold; color: #C0392B;">
                    DO NOT reply to this email. Take immediate action.
                </p>
            </div>
        </div>
        """


# =============================================================================
# Unified Notification Service
# =============================================================================


class UnifiedNotificationService:
    """
    Unified notification service using template/strategy pattern.

    Provides a single interface for all notification types across all domains:
    patron circulation, makerspace, delivery, alerts, emergency, reviews, payouts.
    """

    def __init__(self):
        self.templates = DomainTemplateProvider.get_templates()

    # =========================================================================
    # Core notification methods
    # =========================================================================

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
        """Send a notification through the appropriate channels."""
        if not recipient_email:
            logger.warning(f"No recipient email for {notification_type}")
            return None

        if scheduled_for is None:
            scheduled_for = datetime.now(timezone.utc)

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
            success = await send_email(
                to_email=recipient_email,
                subject=subject,
                html_content=html_body,
            )
            if not success:
                logger.error(f"Failed to send {notification_type} to {recipient_email}")
            return None

    async def send_templated(
        self,
        notification_type: NotificationType,
        recipient_email: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
        user_id: Optional[int] = None,
        categories: Optional[List[str]] = None,
    ) -> bool:
        """Send a notification using its registered template."""
        template = self.templates.get(notification_type)
        if not template:
            logger.warning(f"No template for {notification_type}")
            return False

        subject, body, html, sms = template.render(context_data)

        if db:
            result = await self.send_notification(
                notification_type=notification_type,
                recipient_email=recipient_email,
                subject=subject,
                html_body=html or body,
                context_data=context_data,
                user_id=user_id,
                db=db,
            )
            return result is not None
        else:
            success = await send_email(
                to_email=recipient_email,
                subject=subject,
                html_content=html or body,
                categories=categories,
            )
            if success:
                logger.info(f"Sent {notification_type.value} to {recipient_email}")
            else:
                logger.error(f"Failed to send {notification_type.value} to {recipient_email}")
            return success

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

    # =========================================================================
    # Patron preferences (from notification_service.py)
    # =========================================================================

    @staticmethod
    async def get_or_create_preferences(
        user_id: int, db: AsyncSession
    ) -> NotificationPreferences:
        """Get or create notification preferences for a user."""
        result = await db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == user_id
            )
        )
        prefs = result.scalar_one_or_none()

        if not prefs:
            prefs = NotificationPreferences(user_id=user_id)
            db.add(prefs)
            await db.flush()

        return prefs

    @staticmethod
    async def update_preferences(
        user_id: int, preferences_data: dict, db: AsyncSession
    ) -> NotificationPreferences:
        """Update notification preferences for a user."""
        prefs = await UnifiedNotificationService.get_or_create_preferences(user_id, db)

        for key, value in preferences_data.items():
            if hasattr(prefs, key):
                setattr(prefs, key, value)

        await db.commit()
        await db.refresh(prefs)
        return prefs

    # =========================================================================
    # Patron circulation rendering (from notification_service.py)
    # =========================================================================

    @staticmethod
    def render_checkout_receipt_email(user, item, checkout) -> tuple:
        """Render checkout receipt email."""
        subject = f"Checkout Receipt: {item.title}"
        due_date_str = checkout.due_date.strftime("%B %d, %Y")
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Item Checked Out</h2>
            <p>Hi {user.first_name},</p>
            <p>You have successfully checked out the following item:</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
                {author_line}

                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Checked Out:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{checkout.checked_out_at.strftime("%B %d, %Y")}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Due Date:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please return this item by the due date so others can enjoy it too!
                You can return items at any library branch or book drop.
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/my-account/checkouts"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    View My Checkouts
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return subject, html

    @staticmethod
    def render_due_date_reminder_email(user, item, checkout, days_until_due: int) -> tuple:
        """Render due date reminder email."""
        subject = f"Due Date Reminder: {item.title}"
        due_date_str = checkout.due_date.strftime("%B %d, %Y")
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Due Date Reminder</h2>
            <p>Hi {user.first_name},</p>
            <p>This is a friendly reminder that the following item is due in {days_until_due} day(s):</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
                {author_line}

                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Due Date:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please return or renew this item before the due date.
                Need more time? You can easily renew online or at the library!
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/my-account/checkouts"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    Renew or View Checkouts
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return subject, html

    @staticmethod
    def render_overdue_notice_email(
        user, item, checkout, days_overdue: int, fine_amount: Optional[float] = None
    ) -> tuple:
        """Render overdue notice email."""
        subject = f"Overdue Notice: {item.title}"
        due_date_str = checkout.due_date.strftime("%B %d, %Y")
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )
        fine_section = ""

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #C0392B;">Overdue Notice</h2>
            <p>Hi {user.first_name},</p>
            <p>The following item is now <strong>{days_overdue} day(s) overdue</strong>. Please return it as soon as possible.</p>

            <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
                {author_line}

                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Was Due:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Days Overdue:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{days_overdue}</td>
                    </tr>
                    {fine_section}
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                We know life gets busy! Please return this item when you can so others can enjoy it.
                You can return items at any library branch or book drop. Need help? Just ask!
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/my-account/checkouts"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    View My Checkouts
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return subject, html

    @staticmethod
    def render_hold_ready_email(user, item, hold) -> tuple:
        """Render hold ready email."""
        subject = f"Your Hold is Ready: {item.title}"
        expires_at_str = hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "Soon"
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )

        location_section = ""
        if item.location:
            location_section = f"""
            <tr>
                <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup Location:</td>
                <td style="padding: 10px 0; color: {COLORS['body']};">{item.location}</td>
            </tr>
            """

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Your Hold is Ready!</h2>
            <p>Hi {user.first_name},</p>
            <p>Great news! The item you placed on hold is now available for pickup.</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
                {author_line}

                <table style="width: 100%; margin-top: 15px;">
                    {location_section}
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup By:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{expires_at_str}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please pick up your item by the date shown above. After this date,
                the hold will expire and the item will be made available to the next patron in line.
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/my-account/holds"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    View My Holds
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return subject, html

    @staticmethod
    def render_hold_expiring_email(user, item, hold, days_until_expiry: int) -> tuple:
        """Render hold expiring warning email."""
        subject = f"Hold Expiring Soon: {item.title}"
        expires_at_str = hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "Soon"
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #E89B44;">Hold Expiring Soon</h2>
            <p>Hi {user.first_name},</p>
            <p>Your hold will expire in {days_until_expiry} day(s). Please pick up your item soon!</p>

            <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E89B44;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
                {author_line}

                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Expires:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{expires_at_str}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                If you don't pick up this item before it expires, it will be made available to the next patron in line.
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/my-account/holds"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    View My Holds
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return subject, html

    async def send_hold_ready_sms(
        self,
        user_id: int,
        item_title: str,
        expires_date: str,
        db: AsyncSession,
    ) -> bool:
        """Send SMS notification when a hold is ready for pickup."""
        from .sms_service import sms_service, SMSNotificationType, DEFAULT_TEMPLATES

        if not settings.sms_enabled:
            return False

        prefs = await self.get_or_create_preferences(user_id, db)

        if not prefs.sms_notifications_enabled or not prefs.sms_phone_verified:
            return False

        if not prefs.sms_hold_ready:
            return False

        if len(item_title) > 30:
            item_title = item_title[:27] + "..."

        template = DEFAULT_TEMPLATES.get(SMSNotificationType.HOLD_READY, "")
        message = sms_service.render_template(template, {
            "title": item_title,
            "expires_date": expires_date,
            "phone": "",
        })

        try:
            await sms_service.queue_sms(
                user_id=user_id,
                phone_number=prefs.sms_phone_number,
                notification_type=SMSNotificationType.HOLD_READY,
                message=message,
                context_data={"item_title": item_title},
                db=db,
            )
            return True
        except Exception as e:
            logger.warning(f"Failed to queue hold ready SMS: {e}")
            return False

    # =========================================================================
    # Alert notifications (from alert_notification_service.py)
    # =========================================================================

    async def notify_privacy_alert(self, alert, db: AsyncSession) -> bool:
        """Send notification for a privacy alert."""
        from ..models.monitoring import AlertSeverity

        try:
            if alert.severity not in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                return False

            admins = await self._get_admin_users(db)
            if not admins:
                return False

            subject = f"Privacy Alert: {alert.alert_type.value.replace('_', ' ').title()}"
            body = self._format_privacy_alert_email(alert)

            for admin in admins:
                if admin.email:
                    context = {
                        "severity": alert.severity.value,
                        "user_id": alert.user_id,
                        "change_count": alert.change_count,
                    }
                    await self.send_notification(
                        notification_type=NotificationType.PRIVACY_ALERT,
                        recipient_email=admin.email,
                        subject=subject,
                        html_body=body,
                        context_data=context,
                    )

            logger.info(
                f"Privacy alert notification sent for alert {alert.id}",
                extra={"severity": alert.severity, "user_id": alert.user_id}
            )
            return True

        except Exception as e:
            logger.error(
                f"Failed to send privacy alert notification: {e}",
                exc_info=True,
                extra={"alert_id": alert.id}
            )
            return False

    async def notify_moderation_alert(self, alert, db: AsyncSession) -> bool:
        """Send notification for a moderation alert."""
        from ..models.monitoring import AlertSeverity

        try:
            if alert.severity not in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                return False

            admins = await self._get_admin_users(db)
            if not admins:
                return False

            subject = f"Moderation Alert: {alert.alert_type.replace('_', ' ').title()}"
            body = self._format_moderation_alert_email(alert)

            for admin in admins:
                if admin.email:
                    context = {
                        "severity": alert.severity.value,
                        "pending_count": alert.pending_count,
                    }
                    await self.send_notification(
                        notification_type=NotificationType.MODERATION_ALERT,
                        recipient_email=admin.email,
                        subject=subject,
                        html_body=body,
                        context_data=context,
                    )

            logger.info(
                f"Moderation alert notification sent for alert {alert.id}",
                extra={"severity": alert.severity, "pending_count": alert.pending_count}
            )
            return True

        except Exception as e:
            logger.error(
                f"Failed to send moderation alert notification: {e}",
                exc_info=True,
                extra={"alert_id": alert.id}
            )
            return False

    async def send_daily_digest(self, db: AsyncSession) -> bool:
        """Send daily digest of all alerts to admins."""
        from ..models.monitoring import AlertSeverity, ModerationAlert, PrivacyAlert

        try:
            one_day_ago = datetime.now(timezone.utc) - timedelta(hours=24)

            privacy_result = await db.execute(
                select(PrivacyAlert).where(PrivacyAlert.detected_at >= one_day_ago)
            )
            privacy_alerts = privacy_result.scalars().all()

            mod_result = await db.execute(
                select(ModerationAlert).where(ModerationAlert.triggered_at >= one_day_ago)
            )
            mod_alerts = mod_result.scalars().all()

            admins = await self._get_admin_users(db)
            if not admins:
                return False

            subject = f"Daily Alert Digest - {datetime.now().strftime('%Y-%m-%d')}"
            body = self._format_daily_digest_email(privacy_alerts, mod_alerts)

            for admin in admins:
                if admin.email:
                    context = {
                        "privacy_alerts": len(privacy_alerts),
                        "moderation_alerts": len(mod_alerts),
                    }
                    await self.send_notification(
                        notification_type=NotificationType.DAILY_DIGEST,
                        recipient_email=admin.email,
                        subject=subject,
                        html_body=body,
                        context_data=context,
                    )

            logger.info(
                "Daily alert digest sent",
                extra={
                    "privacy_alerts": len(privacy_alerts),
                    "moderation_alerts": len(mod_alerts),
                    "recipients": len(admins)
                }
            )
            return True

        except Exception as e:
            logger.error(f"Failed to send daily digest: {e}", exc_info=True)
            return False

    # =========================================================================
    # Emergency notifications (from emergency_notification_service.py)
    # =========================================================================

    async def notify_police_911(
        self,
        panic_alert,
        db: AsyncSession,
        emergency_type: str = "security_emergency",
        location_details: Optional[str] = None,
    ):
        """Notify police/911 dispatch of emergency."""
        from ..models.panic_alert import (
            EmergencyNotification, EmergencyNotificationType,
            EmergencyNotificationStatus
        )

        try:
            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.POLICE_911,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name="911 Dispatch",
                recipient_phone="911",
                message=self._generate_911_message(panic_alert, emergency_type, location_details),
            )

            db.add(notification)
            await db.flush()
            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.warning(f"911 dispatch notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify 911: {str(e)}")
            return None

    async def notify_security_company(
        self,
        panic_alert,
        db: AsyncSession,
        company_name: str = "Building Security Company",
        phone: Optional[str] = None,
    ):
        """Notify security company of emergency."""
        from ..models.panic_alert import (
            EmergencyNotification, EmergencyNotificationType,
            EmergencyNotificationStatus
        )

        try:
            if not phone:
                phone = "+1-555-SEC-COMPANY"

            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.SECURITY_COMPANY,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name=company_name,
                recipient_phone=phone,
                message=self._generate_security_company_message(panic_alert),
            )

            db.add(notification)
            await db.flush()
            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.info(f"Security company {company_name} notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify security company: {str(e)}")
            return None

    async def notify_building_staff(self, panic_alert, db: AsyncSession) -> List:
        """Notify building staff members of emergency."""
        from ..models.panic_alert import (
            EmergencyNotification, EmergencyNotificationType,
            EmergencyNotificationStatus
        )

        notifications = []

        try:
            result = await db.execute(
                select(User).where(
                    User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN])
                )
            )
            staff = result.scalars().all()

            for staff_member in staff:
                notification = EmergencyNotification(
                    panic_alert_id=panic_alert.id,
                    notification_type=EmergencyNotificationType.BUILDING_STAFF,
                    status=EmergencyNotificationStatus.QUEUED,
                    recipient_name=staff_member.name,
                    recipient_email=staff_member.email,
                    message=self._generate_staff_message(panic_alert),
                )

                db.add(notification)
                notifications.append(notification)

                if staff_member.email:
                    await self.send_notification(
                        notification_type=NotificationType.BUILDING_STAFF_ALERT,
                        recipient_email=staff_member.email,
                        subject="EMERGENCY ALERT",
                        html_body=notification.message,
                        context_data={"staff_member": staff_member.name},
                    )

                notification.status = EmergencyNotificationStatus.SENT
                notification.sent_at = datetime.now(timezone.utc)

            await db.flush()
            logger.info(f"Notified {len(notifications)} staff members for alert {panic_alert.alert_number}")
            return notifications

        except Exception as e:
            logger.error(f"Failed to notify building staff: {str(e)}")
            return notifications

    # =========================================================================
    # Makerspace notifications (from makerspace_notification_service.py)
    # =========================================================================

    @staticmethod
    async def notify_reservation_created(db: AsyncSession, reservation) -> bool:
        """Send confirmation when a makerspace reservation is created."""
        from ..models.makerspace import MakerspaceResource

        user = reservation.user or await db.get(User, reservation.user_id)
        if not user or not user.email:
            return False

        resource = reservation.resource or await db.get(MakerspaceResource, reservation.resource_id)
        resource_name = resource.name if resource else "Equipment"
        start_time = reservation.start_time.strftime("%A, %B %d, %Y at %I:%M %p")

        subject = f"Makerspace Reservation Confirmed - {resource_name}"
        body = f"Your reservation for {resource_name} is confirmed for {start_time}."

        return await send_email(user.email, subject, body)

    @staticmethod
    async def notify_reservation_reminder(db: AsyncSession, reservation) -> bool:
        """Send a reminder 24 hours before the reservation."""
        from ..models.makerspace import MakerspaceResource

        user = reservation.user or await db.get(User, reservation.user_id)
        if not user or not user.email:
            return False

        resource = reservation.resource or await db.get(MakerspaceResource, reservation.resource_id)
        resource_name = resource.name if resource else "Equipment"
        start_time = reservation.start_time.strftime("%A, %B %d, %Y at %I:%M %p")

        subject = f"Reminder: Makerspace Reservation Tomorrow - {resource_name}"
        body = f"Your reservation for {resource_name} is tomorrow at {start_time}."

        success = await send_email(user.email, subject, body)

        if success:
            reservation.reminder_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    @staticmethod
    async def notify_job_submitted(db: AsyncSession, job) -> bool:
        """Notify user their job has been submitted."""
        email = job.contact_email or (job.user.email if job.user else None)
        if not email:
            return False

        subject = f"Job Submitted: {job.job_number}"
        body = f"Your job {job.job_number} has been submitted and is awaiting review."

        return await send_email(email, subject, body)

    @staticmethod
    async def notify_job_approved(db: AsyncSession, job) -> bool:
        """Notify user their job has been approved."""
        email = job.contact_email or (job.user.email if job.user else None)
        if not email:
            return False

        subject = f"Job Approved: {job.job_number}"
        body = f"Great news! Your job {job.job_number} has been approved and added to the queue."

        return await send_email(email, subject, body)

    @staticmethod
    async def notify_job_rejected(db: AsyncSession, job) -> bool:
        """Notify user their job has been rejected."""
        email = job.contact_email or (job.user.email if job.user else None)
        if not email:
            return False

        subject = f"Job Review Update: {job.job_number}"
        reason = job.rejection_reason or "Please contact staff for details."
        body = f"Your job {job.job_number} could not be approved. Reason: {reason}"

        return await send_email(email, subject, body)

    @staticmethod
    async def notify_job_ready_pickup(db: AsyncSession, job) -> bool:
        """Notify user their job is ready for pickup."""
        email = job.contact_email or (job.user.email if job.user else None)
        if not email:
            return False

        subject = f"Ready for Pickup: {job.job_number}"
        body = f"Your print job {job.job_number} is ready for pickup. Please pick up within 7 days."

        success = await send_email(email, subject, body)

        if success:
            job.pickup_notified_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    @staticmethod
    async def notify_waitlist_joined(db: AsyncSession, waitlist_entry) -> bool:
        """Notify user they've been added to the waitlist."""
        from ..models.makerspace import MakerspaceResource

        user = waitlist_entry.user or await db.get(User, waitlist_entry.user_id)
        if not user or not user.email:
            return False

        resource = waitlist_entry.resource or await db.get(MakerspaceResource, waitlist_entry.resource_id)
        resource_name = resource.name if resource else "Equipment"

        subject = f"Waitlist Confirmation - {resource_name}"
        body = f"You've been added to the waitlist for {resource_name}. We'll notify you when a slot becomes available."

        return await send_email(user.email, subject, body)

    @staticmethod
    async def notify_waitlist_slot_available(
        db: AsyncSession, waitlist_entry, expires_in_hours: int = 24
    ) -> bool:
        """Notify user that a slot is available."""
        from ..models.makerspace import MakerspaceResource, WaitlistStatus

        user = waitlist_entry.user or await db.get(User, waitlist_entry.user_id)
        if not user or not user.email:
            return False

        resource = waitlist_entry.resource or await db.get(MakerspaceResource, waitlist_entry.resource_id)
        resource_name = resource.name if resource else "Equipment"

        subject = f"A Slot is Available! - {resource_name}"
        body = f"Great news! A slot has opened up for {resource_name}. Please book within {expires_in_hours} hours to secure your spot."

        success = await send_email(user.email, subject, body)

        if success:
            waitlist_entry.status = WaitlistStatus.notified
            waitlist_entry.notified_at = datetime.now(timezone.utc)
            waitlist_entry.notification_expires_at = datetime.now(timezone.utc) + timedelta(hours=expires_in_hours)
            await db.commit()

        return success

    @staticmethod
    async def notify_workshop_registration(
        db: AsyncSession, registration, is_waitlisted: bool = False
    ) -> bool:
        """Notify user of workshop registration."""
        from ..models.makerspace import MakerspaceWorkshop

        user = registration.user or await db.get(User, registration.user_id)
        workshop = registration.workshop or await db.get(MakerspaceWorkshop, registration.workshop_id)

        if not user or not user.email or not workshop:
            return False

        if is_waitlisted:
            subject = f"Waitlisted: {workshop.title}"
            body = f"The workshop {workshop.title} is currently full, but you've been added to the waitlist."
        else:
            subject = f"Registration Confirmed: {workshop.title}"
            body = f"You're registered for {workshop.title}! It's scheduled for {workshop.start_time.strftime('%A, %B %d, %Y at %I:%M %p')}."

        success = await send_email(user.email, subject, body)

        if success:
            registration.confirmation_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    @staticmethod
    async def notify_workshop_reminder(db: AsyncSession, registration) -> bool:
        """Send workshop reminder 24 hours before."""
        from ..models.makerspace import MakerspaceWorkshop

        user = registration.user or await db.get(User, registration.user_id)
        workshop = registration.workshop or await db.get(MakerspaceWorkshop, registration.workshop_id)

        if not user or not user.email or not workshop:
            return False

        subject = f"Reminder: {workshop.title} is Tomorrow!"
        body = f"This is a reminder that {workshop.title} is tomorrow at {workshop.start_time.strftime('%I:%M %p')}."

        success = await send_email(user.email, subject, body)

        if success:
            registration.reminder_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    @staticmethod
    async def notify_certification_expiring(
        db: AsyncSession, certification, days_until_expiry: int
    ) -> bool:
        """Notify user their certification is expiring soon."""
        user = certification.user or await db.get(User, certification.user_id)
        if not user or not user.email:
            return False

        cert_name = certification.certification_type.name if certification.certification_type else "Equipment"

        subject = f"Certification Expiring Soon: {cert_name}"
        body = f"Your {cert_name} certification expires in {days_until_expiry} days. Please renew before expiration."

        return await send_email(user.email, subject, body)

    @staticmethod
    async def notify_certification_completed(db: AsyncSession, certification) -> bool:
        """Notify user their certification is complete."""
        user = certification.user or await db.get(User, certification.user_id)
        if not user or not user.email:
            return False

        cert_name = certification.certification_type.name if certification.certification_type else "Equipment"

        subject = f"Congratulations! Certification Complete: {cert_name}"
        body = f"You've successfully completed your {cert_name} certification! You can now use this equipment."

        return await send_email(user.email, subject, body)

    @staticmethod
    async def send_reservation_reminders(db: AsyncSession) -> int:
        """Send reminders for reservations happening tomorrow. Returns count sent."""
        from ..models.makerspace import MakerspaceReservation, MakerspaceResource, ReservationStatus

        tomorrow_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        ) + timedelta(days=1)
        tomorrow_end = tomorrow_start + timedelta(days=1)

        result = await db.execute(
            select(MakerspaceReservation)
            .options(
                selectinload(MakerspaceReservation.user),
                selectinload(MakerspaceReservation.resource)
            )
            .where(MakerspaceReservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed
            ]))
            .where(MakerspaceReservation.start_time >= tomorrow_start)
            .where(MakerspaceReservation.start_time < tomorrow_end)
            .where(MakerspaceReservation.reminder_sent_at.is_(None))
        )
        reservations = result.scalars().all()

        count = 0
        for reservation in reservations:
            if await UnifiedNotificationService.notify_reservation_reminder(db, reservation):
                count += 1

        logger.info(f"Sent {count} makerspace reservation reminders")
        return count

    @staticmethod
    async def send_workshop_reminders(db: AsyncSession) -> int:
        """Send reminders for workshops happening tomorrow. Returns count sent."""
        from ..models.makerspace import (
            MakerspaceWorkshop, WorkshopRegistration,
            WorkshopStatus, RegistrationStatus,
        )

        tomorrow_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        ) + timedelta(days=1)
        tomorrow_end = tomorrow_start + timedelta(days=1)

        workshops_result = await db.execute(
            select(MakerspaceWorkshop)
            .where(MakerspaceWorkshop.status == WorkshopStatus.published)
            .where(MakerspaceWorkshop.start_time >= tomorrow_start)
            .where(MakerspaceWorkshop.start_time < tomorrow_end)
        )
        workshops = workshops_result.scalars().all()

        count = 0
        for workshop in workshops:
            reg_result = await db.execute(
                select(WorkshopRegistration)
                .options(selectinload(WorkshopRegistration.user))
                .where(WorkshopRegistration.workshop_id == workshop.id)
                .where(WorkshopRegistration.status.in_([
                    RegistrationStatus.registered,
                    RegistrationStatus.confirmed
                ]))
                .where(WorkshopRegistration.reminder_sent_at.is_(None))
            )
            registrations = reg_result.scalars().all()

            for registration in registrations:
                registration.workshop = workshop
                if await UnifiedNotificationService.notify_workshop_reminder(db, registration):
                    count += 1

        logger.info(f"Sent {count} workshop reminders")
        return count

    @staticmethod
    async def send_certification_expiry_warnings(
        db: AsyncSession, days_before: int = 30
    ) -> int:
        """Send warnings for certifications expiring soon. Returns count sent."""
        from ..models.makerspace import MakerspaceCertification, CertificationStatus

        warning_date = datetime.now(timezone.utc) + timedelta(days=days_before)

        result = await db.execute(
            select(MakerspaceCertification)
            .options(
                selectinload(MakerspaceCertification.user),
                selectinload(MakerspaceCertification.certification_type)
            )
            .where(MakerspaceCertification.status == CertificationStatus.active)
            .where(MakerspaceCertification.expires_at.isnot(None))
            .where(MakerspaceCertification.expires_at <= warning_date)
            .where(MakerspaceCertification.expires_at > datetime.now(timezone.utc))
        )
        certifications = result.scalars().all()

        count = 0
        for cert in certifications:
            days_until = (cert.expires_at - datetime.now(timezone.utc)).days
            if await UnifiedNotificationService.notify_certification_expiring(db, cert, days_until):
                count += 1

        logger.info(f"Sent {count} certification expiry warnings")
        return count

    # =========================================================================
    # Payout notifications (from payout_notification_service.py)
    # =========================================================================

    @staticmethod
    async def send_payout_notification(
        author_name: str,
        author_email: str,
        amount: float,
        transfer_id: str,
        ebook_count: int,
        checkout_count: int,
    ) -> bool:
        """Send email notification that author has been paid."""
        subject = f"Royalty Payout Received - ${amount:.2f}"

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: {COLORS['heading']};">Congratulations, {author_name}!</h2>

                    <p>Your royalty payout has been processed and transferred to your Stripe account.</p>

                    <div style="background: {COLORS['border']}; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #27ae60; margin-top: 0;">Payout Summary</h3>
                        <p><strong>Amount:</strong> ${amount:.2f}</p>
                        <p><strong>Checkouts Included:</strong> {checkout_count}</p>
                        <p><strong>Books Earning:</strong> {ebook_count}</p>
                        <p><strong>Transfer ID:</strong> <code>{transfer_id}</code></p>
                        <p><strong>Status:</strong> Completed</p>
                    </div>

                    <p>
                        The funds should be available in your Stripe dashboard immediately.
                        You can withdraw to your bank account anytime through your Stripe account.
                    </p>

                    <p>
                        <a href="https://dashboard.stripe.com" style="color: #27ae60; text-decoration: none;">
                            View Your Stripe Dashboard &rarr;
                        </a>
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["payout", "author-notification"]
            )

            if success:
                logger.info(
                    f"Payout notification sent to {author_name} ({author_email}): "
                    f"${amount:.2f} transfer {transfer_id}"
                )
            else:
                logger.error(
                    f"Failed to send payout notification to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send payout notification to {author_email}: {e}",
                exc_info=True
            )
            return False

    @staticmethod
    async def send_earnings_summary(
        author_name: str,
        author_email: str,
        period: str,
        total_checkouts: int,
        total_earnings: float,
        top_ebooks: List[dict],
    ) -> bool:
        """Send monthly/weekly earnings summary to author."""
        period_name = period.capitalize()
        subject = f"Your {period_name} Royalty Earnings Summary"

        ebook_list_html = ""
        for ebook in top_ebooks:
            ebook_list_html += f"""
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px;">{ebook['title']}</td>
                <td style="padding: 10px; text-align: right;">{ebook['checkouts']}</td>
                <td style="padding: 10px; text-align: right;">${ebook['earnings']:.2f}</td>
            </tr>
            """

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: {COLORS['heading']};">{period_name} Earnings Summary</h2>

                    <p>Hello {author_name},</p>

                    <p>Here's your {period} royalty earnings report:</p>

                    <div style="background: {COLORS['border']}; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #27ae60; margin-top: 0;">Overview</h3>
                        <p><strong>Total Checkouts:</strong> {total_checkouts}</p>
                        <p><strong>Total Earnings:</strong> ${total_earnings:.2f}</p>
                    </div>

                    <h3>Top Earning Books</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f5f5f5;">
                                <th style="padding: 10px; text-align: left;">Book Title</th>
                                <th style="padding: 10px; text-align: right;">Checkouts</th>
                                <th style="padding: 10px; text-align: right;">Earnings</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ebook_list_html}
                        </tbody>
                    </table>

                    <p style="margin-top: 20px;">
                        Your earnings are accumulating in your account. Once you reach the minimum payout
                        amount, your royalties will be automatically transferred to your Stripe account based
                        on your payout settings.
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["earnings-summary", "author-notification"]
            )

            if success:
                logger.info(
                    f"{period_name} earnings summary sent to {author_name} ({author_email}): "
                    f"${total_earnings:.2f} from {total_checkouts} checkouts"
                )
            else:
                logger.error(
                    f"Failed to send earnings summary to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send earnings summary to {author_email}: {e}",
                exc_info=True
            )
            return False

    @staticmethod
    async def send_payout_failed_notification(
        author_name: str,
        author_email: str,
        amount: float,
        error_reason: str,
    ) -> bool:
        """Send notification that payout failed."""
        subject = "Royalty Payout Issue - Action May Be Required"

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #e74c3c;">Payout Transfer Failed</h2>

                    <p>Hello {author_name},</p>

                    <p>We attempted to transfer your royalty earnings, but the transfer failed:</p>

                    <div style="background: #ffe6e6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #e74c3c;">
                        <p><strong>Amount:</strong> ${amount:.2f}</p>
                        <p><strong>Error:</strong> {error_reason}</p>
                    </div>

                    <h3>What to do:</h3>
                    <ol>
                        <li>Check that your Stripe account is still active and verified</li>
                        <li>Ensure your account accepts incoming transfers</li>
                        <li>Contact support if you need help with your Stripe account</li>
                    </ol>

                    <p>
                        Your earnings are safely held in your author account and we'll retry the
                        payout during the next processing cycle.
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["payout-failed", "author-notification"]
            )

            if success:
                logger.info(
                    f"Payout failure notification sent to {author_name} ({author_email}): "
                    f"${amount:.2f} - {error_reason}"
                )
            else:
                logger.error(
                    f"Failed to send payout failure notification to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send payout failure notification to {author_email}: {e}",
                exc_info=True
            )
            return False

    # =========================================================================
    # Review response notifications (from review_response_notification_service.py)
    # =========================================================================

    @staticmethod
    async def notify_cannabis_response_created(
        db: AsyncSession, response, responder: User
    ) -> Optional[NotificationQueue]:
        """Send notification when author responds to a cannabis review."""
        from ..models.review_response import CannabisStrainReviewResponse
        from ..models.cannabis_strain import StrainReview

        try:
            review = await db.get(StrainReview, response.review_id)
            if not review:
                return None

            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                return None

            subject = "New Response to Your Review"
            html = f"<p>{responder.full_name} responded to your cannabis review: '{review.title or 'Untitled'}'</p>"

            return await UnifiedNotificationService().queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={
                    "responder_name": responder.full_name,
                    "review_title": review.title or "Untitled",
                },
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for cannabis response {response.id}: {str(e)}")
            return None

    @staticmethod
    async def notify_ebook_response_created(
        db: AsyncSession, response, responder: User
    ) -> Optional[NotificationQueue]:
        """Send notification when author responds to an ebook review."""
        from ..models.review_response import EbookReviewResponse, IndieEbookReview

        try:
            review = await db.get(IndieEbookReview, response.review_id)
            if not review or review.is_anonymous:
                return None

            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                return None

            subject = "New Response to Your Book Review"
            html = f"<p>{responder.full_name} responded to your review of '{review.title or 'Untitled'}'</p>"

            return await UnifiedNotificationService().queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={
                    "responder_name": responder.full_name,
                    "book_title": review.title,
                },
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for ebook response {response.id}: {str(e)}")
            return None

    @staticmethod
    async def notify_event_response_created(
        db: AsyncSession, response, responder: User
    ) -> Optional[NotificationQueue]:
        """Send notification when staff responds to an event review."""
        from ..models.event_review import EventReview

        try:
            review = await db.get(EventReview, response.review_id)
            if not review:
                return None

            user_query = select(User).where(User.email == review.patron_email)
            user_result = await db.execute(user_query)
            reviewer = user_result.scalar()

            if not reviewer:
                return None

            subject = "New Response to Your Event Review"
            html = "<p>The library staff responded to your event review</p>"

            return await UnifiedNotificationService().queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={"responder_name": responder.full_name},
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for event response {response.id}: {str(e)}")
            return None

    # =========================================================================
    # Delivery notifications (from delivery_notification_service.py)
    # =========================================================================

    async def send_delivery_notification_to_recipient(
        self,
        notification_type: str,
        recipient: NotificationRecipient,
        context: dict,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> List[NotificationResult]:
        """Send a delivery notification through unified service."""
        if channels is None:
            channels = [recipient.preferred_channel]

        results = []

        if NotificationChannel.EMAIL in channels and recipient.email:
            try:
                await self.send_templated(
                    notification_type=NotificationType.DELIVERY_REMINDER,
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

    async def send_delivery_reminders(self, db: AsyncSession) -> List[NotificationResult]:
        """Send reminders for deliveries scheduled for tomorrow."""
        from ..models.homebound import (
            Delivery, DeliveryStatus, HomeboundEnrollment
        )

        tomorrow = date.today() + timedelta(days=1)

        result = await db.execute(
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

            if delivery.scheduled_time_start and delivery.scheduled_time_end:
                time_window = f"{delivery.scheduled_time_start} - {delivery.scheduled_time_end}"
            elif delivery.scheduled_time_start:
                time_window = f"after {delivery.scheduled_time_start}"
            elif delivery.scheduled_time_end:
                time_window = f"before {delivery.scheduled_time_end}"
            else:
                time_window = "during business hours"

            context = {
                "patron_name": patron.first_name,
                "delivery_date": tomorrow.strftime("%A, %B %d"),
                "time_window": time_window,
                "delivery_address": delivery.delivery_address,
                "item_count": delivery.items_count or 0
            }

            notification_results = await self.send_delivery_notification_to_recipient(
                "delivery_reminder",
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    async def send_feedback_requests(self, db: AsyncSession, feedback_delay_hours: int = 24) -> List[NotificationResult]:
        """Send feedback requests for completed deliveries."""
        from ..models.homebound import (
            Delivery, DeliveryStatus, HomeboundEnrollment
        )

        cutoff = datetime.now(timezone.utc) - timedelta(hours=feedback_delay_hours)

        result = await db.execute(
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

            notification_results = await self.send_delivery_notification_to_recipient(
                "feedback_request",
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    # =========================================================================
    # Private helper methods
    # =========================================================================

    @staticmethod
    async def _get_admin_users(db: AsyncSession) -> List[User]:
        """Get all admin/super-admin users."""
        result = await db.execute(
            select(User).where(
                User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
            )
        )
        admins = result.scalars().all()
        if not admins:
            logger.warning("No admin users found for notification")
        return admins

    @staticmethod
    def _format_privacy_alert_email(alert) -> str:
        return f"""
Privacy Alert Notification
===========================

Severity: {alert.severity.value.upper()}
Type: {alert.alert_type.value.replace('_', ' ').title()}
User ID: {alert.user_id}
Detected: {alert.detected_at.isoformat()}

Description:
{alert.description}

Details:
- Changes Made: {alert.change_count}
- Time Window: {alert.time_window_minutes} minutes
- Resource Type: {alert.resource_type}
- Anomalous Pattern: {alert.is_anomalous}

Action Required:
Please review this alert in the monitoring dashboard and take appropriate action.

Alert ID: {alert.id}
"""

    @staticmethod
    def _format_moderation_alert_email(alert) -> str:
        return f"""
Moderation Alert Notification
==============================

Severity: {alert.severity.value.upper()}
Type: {alert.alert_type.replace('_', ' ').title()}
Triggered: {alert.triggered_at.isoformat()}

Description:
{alert.description}

Queue Metrics:
- Pending Items: {alert.pending_count}
- Overdue Items: {alert.overdue_count}
- Oldest Item Age: {alert.oldest_item_age_hours} hours
- Average Turnaround: {alert.average_turnaround_hours:.1f} hours

Threshold Exceeded:
{alert.threshold_exceeded}: {alert.actual_value} (threshold: {alert.threshold_value})

Action Required:
Please address the moderation backlog immediately.

Alert ID: {alert.id}
"""

    @staticmethod
    def _format_daily_digest_email(privacy_alerts, mod_alerts) -> str:
        from ..models.monitoring import AlertSeverity

        privacy_by_severity = {}
        for alert in privacy_alerts:
            severity = alert.severity.value
            privacy_by_severity[severity] = privacy_by_severity.get(severity, 0) + 1

        mod_by_severity = {}
        for alert in mod_alerts:
            severity = alert.severity.value
            mod_by_severity[severity] = mod_by_severity.get(severity, 0) + 1

        def _format_section(title, by_severity):
            if not by_severity:
                return f"{title}: None"
            lines = [f"{title}:"]
            for sev in [AlertSeverity.CRITICAL.value, AlertSeverity.HIGH.value,
                        AlertSeverity.MEDIUM.value, AlertSeverity.LOW.value]:
                count = by_severity.get(sev, 0)
                if count > 0:
                    lines.append(f"  - {sev.title()}: {count}")
            return "\n".join(lines)

        privacy_section = _format_section("Privacy Alerts", privacy_by_severity)
        mod_section = _format_section("Moderation Alerts", mod_by_severity)

        return f"""
Daily Alert Digest
==================

Generated: {datetime.now().isoformat()}

{privacy_section}

{mod_section}

Summary:
- Total Privacy Alerts: {len(privacy_alerts)}
- Total Moderation Alerts: {len(mod_alerts)}
- Critical Issues: {sum(1 for a in privacy_alerts if a.severity == AlertSeverity.CRITICAL) + sum(1 for a in mod_alerts if a.severity == AlertSeverity.CRITICAL)}

Please review the monitoring dashboard for details on all alerts.
"""

    @staticmethod
    def _generate_911_message(panic_alert, emergency_type, location_details) -> str:
        from ..models.panic_alert import AlertType

        alert_type_map = {
            AlertType.PANIC_BUTTON: "Panic Button Activated",
            AlertType.ACTIVE_SHOOTER: "Active Shooter Report",
            AlertType.BOMB_THREAT: "Bomb Threat",
            AlertType.FIRE_ALARM: "Fire Alarm",
            AlertType.MEDICAL_EMERGENCY: "Medical Emergency",
            AlertType.SECURITY_THREAT: "Security Threat",
        }

        alert_description = alert_type_map.get(panic_alert.alert_type, "Emergency Alert")

        return f"""
EMERGENCY DISPATCH NOTIFICATION
================================
Alert Number: {panic_alert.alert_number}
Type: {alert_description}
Severity: {panic_alert.severity.value.upper()}
Time: {panic_alert.triggered_at.isoformat()}
Location: {panic_alert.location or 'Unknown'}
{"Details: " + location_details if location_details else ""}
Description: {panic_alert.description or "No description provided"}

IMMEDIATE RESPONSE REQUIRED
"""

    @staticmethod
    def _generate_security_company_message(panic_alert) -> str:
        return f"""
SECURITY ALERT NOTIFICATION
============================
Alert Number: {panic_alert.alert_number}
Type: {panic_alert.alert_type.value}
Severity: {panic_alert.severity.value.upper()}
Time Triggered: {panic_alert.triggered_at.isoformat()}
Location: {panic_alert.location or "Building"}

Description:
{panic_alert.description or "No description provided"}

Affected Areas: {", ".join(panic_alert.affected_areas) if panic_alert.affected_areas else "Full Building"}

Please dispatch immediate response.
Reference: {panic_alert.alert_number}
"""

    @staticmethod
    def _generate_staff_message(panic_alert) -> str:
        from ..models.panic_alert import AlertType

        instructions = {
            AlertType.ACTIVE_SHOOTER: """
ACTIVE SHOOTER PROTOCOL:
1. Evacuate if safe to do so
2. If trapped, barricade yourself
3. Silence phones, remain quiet
4. Wait for emergency personnel instructions
""",
            AlertType.BOMB_THREAT: """
BOMB THREAT PROTOCOL:
1. Evacuate building immediately
2. Use designated evacuation routes
3. Assembly point: [SPECIFY LOCATION]
4. Do not return until all-clear given
""",
            AlertType.FIRE_ALARM: """
FIRE EMERGENCY PROTOCOL:
1. Evacuate immediately using nearest exit
2. Close doors behind you
3. Proceed to assembly area
4. Do not use elevators
""",
            AlertType.MEDICAL_EMERGENCY: """
MEDICAL EMERGENCY PROTOCOL:
1. Medical personnel are responding
2. Clear pathways for paramedics
3. Do not move injured persons
4. Provide information to first responders
""",
        }

        protocol = instructions.get(panic_alert.alert_type, "Follow emergency procedures")

        return f"""
BUILDING EMERGENCY ALERT
========================
Alert Number: {panic_alert.alert_number}
Type: {panic_alert.alert_type.value.replace('_', ' ').title()}
Time: {panic_alert.triggered_at.isoformat()}
Location: {panic_alert.location or "Building"}

{protocol}

This is an automated emergency notification.
Follow building emergency procedures.

For more information, check building PA system and emergency alerts.
"""

    @staticmethod
    def _map_to_db_type(notification_type: NotificationType) -> DBNotificationType:
        """Map UnifiedNotificationType to database NotificationType."""
        mapping = {
            NotificationType.CHECKOUT_RECEIPT: DBNotificationType.CHECKOUT_RECEIPT,
            NotificationType.DUE_DATE_REMINDER: DBNotificationType.DUE_DATE_REMINDER,
            NotificationType.OVERDUE_NOTICE: DBNotificationType.OVERDUE_NOTICE,
            NotificationType.HOLD_READY: DBNotificationType.HOLD_READY,
            NotificationType.HOLD_EXPIRING: DBNotificationType.HOLD_EXPIRING,
            NotificationType.REVIEW_RESPONSE: DBNotificationType.REVIEW_RESPONSE,
        }
        return mapping.get(notification_type, DBNotificationType.CHECKOUT_RECEIPT)


# =============================================================================
# Factory (backward compat)
# =============================================================================


class NotificationFactory:
    """Factory for creating domain-specific notification handlers."""

    _unified_service = UnifiedNotificationService()

    @classmethod
    def get_unified_service(cls) -> UnifiedNotificationService:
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
        return await cls._unified_service.send_templated(
            notification_type=notification_type,
            recipient_email=recipient_email,
            context_data=context_data,
            db=db,
        )

    @classmethod
    async def send_delivery_notification(
        cls,
        notification_type: NotificationType,
        recipient_email: str,
        context_data: Dict,
        db: Optional[AsyncSession] = None,
    ) -> bool:
        return await cls._unified_service.send_templated(
            notification_type=notification_type,
            recipient_email=recipient_email,
            context_data=context_data,
            db=db,
        )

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
        result = await cls._unified_service.send_notification(
            notification_type=notification_type,
            recipient_email=recipient_email,
            subject="EMERGENCY ALERT",
            html_body=message,
            context_data=context_data,
            db=db,
        )
        return result is not None


# =============================================================================
# Singleton instances
# =============================================================================

notification_service = UnifiedNotificationService()
notification_factory = NotificationFactory()
