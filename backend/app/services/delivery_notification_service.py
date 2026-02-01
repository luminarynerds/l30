"""
Delivery Notification Service for Homebound Deliveries

Provides automated notifications for:
- Delivery reminders (upcoming deliveries)
- Delivery status updates (packed, out for delivery, delivered)
- Schedule changes (rescheduled deliveries)
- Volunteer assignments
- Feedback requests

Integrates with:
- SendGrid for email notifications
- Twilio for SMS notifications
"""
import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from typing import Optional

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


class NotificationType(str, Enum):
    """Types of delivery notifications."""
    DELIVERY_REMINDER = "delivery_reminder"
    DELIVERY_SCHEDULED = "delivery_scheduled"
    DELIVERY_RESCHEDULED = "delivery_rescheduled"
    DELIVERY_PACKED = "delivery_packed"
    DELIVERY_OUT_FOR_DELIVERY = "delivery_out_for_delivery"
    DELIVERY_COMPLETED = "delivery_completed"
    DELIVERY_FAILED = "delivery_failed"
    FEEDBACK_REQUEST = "feedback_request"
    VOLUNTEER_ASSIGNED = "volunteer_assigned"
    ENROLLMENT_APPROVED = "enrollment_approved"
    ENROLLMENT_PAUSED = "enrollment_paused"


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
class NotificationContent:
    """Content of a notification."""
    subject: str
    body: str
    html_body: Optional[str] = None
    sms_body: Optional[str] = None  # Shorter version for SMS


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
    sms_provider: Optional[str] = None  # twilio, vonage, etc.
    sms_from_number: Optional[str] = None
    reminder_days_before: int = 1
    feedback_delay_hours: int = 24


class DeliveryNotificationService:
    """Service for sending delivery-related notifications."""

    def __init__(self, config: Optional[NotificationConfig] = None):
        self.config = config or NotificationConfig()
        self._templates = self._load_templates()

    def _load_templates(self) -> dict[NotificationType, dict]:
        """Load notification templates."""
        return {
            NotificationType.DELIVERY_REMINDER: {
                "subject": "Reminder: Library Delivery Tomorrow",
                "body": """Hello {patron_name},

This is a friendly reminder that your library delivery is scheduled for tomorrow, {delivery_date}.

Scheduled Time: {time_window}
Address: {delivery_address}

If you need to make any changes, please contact us as soon as possible.

Items to be delivered: {item_count} items

Thank you for using our homebound delivery service!

Best regards,
Library Homebound Services""",
                "sms": "Library delivery reminder: Your delivery is scheduled for tomorrow ({delivery_date}) between {time_window}. {item_count} items."
            },

            NotificationType.DELIVERY_SCHEDULED: {
                "subject": "Your Library Delivery Has Been Scheduled",
                "body": """Hello {patron_name},

Your next library delivery has been scheduled!

Date: {delivery_date}
Time: {time_window}
Address: {delivery_address}

We will send you a reminder the day before your delivery.

Thank you for using our homebound delivery service!

Best regards,
Library Homebound Services""",
                "sms": "Library delivery scheduled for {delivery_date} between {time_window}."
            },

            NotificationType.DELIVERY_RESCHEDULED: {
                "subject": "Your Library Delivery Has Been Rescheduled",
                "body": """Hello {patron_name},

Your library delivery has been rescheduled.

Original Date: {original_date}
New Date: {delivery_date}
Time: {time_window}
Address: {delivery_address}

{reschedule_reason}

If this new date doesn't work for you, please contact us.

Best regards,
Library Homebound Services""",
                "sms": "Library delivery rescheduled from {original_date} to {delivery_date}. Time: {time_window}."
            },

            NotificationType.DELIVERY_OUT_FOR_DELIVERY: {
                "subject": "Your Library Delivery is On Its Way!",
                "body": """Hello {patron_name},

Great news! Your library delivery is now on its way.

Estimated Arrival: {time_window}
Address: {delivery_address}
Items: {item_count} items

Our volunteer will arrive within the scheduled time window.

Best regards,
Library Homebound Services""",
                "sms": "Your library delivery is on its way! Estimated arrival: {time_window}. {item_count} items."
            },

            NotificationType.DELIVERY_COMPLETED: {
                "subject": "Your Library Delivery Has Arrived",
                "body": """Hello {patron_name},

Your library delivery has been completed!

Delivered: {delivered_at}
Items Delivered: {items_delivered}

Enjoy your reading materials! Items are due back on {due_date}.

If you have any issues with your delivery, please let us know.

Best regards,
Library Homebound Services""",
                "sms": "Library delivery complete! {items_delivered} items delivered. Due: {due_date}."
            },

            NotificationType.DELIVERY_FAILED: {
                "subject": "Library Delivery Could Not Be Completed",
                "body": """Hello {patron_name},

Unfortunately, we were unable to complete your library delivery today.

Reason: {failure_reason}

We have rescheduled your delivery for: {reschedule_date}

If this date doesn't work for you, please contact us to arrange an alternative.

We apologize for any inconvenience.

Best regards,
Library Homebound Services""",
                "sms": "Library delivery unsuccessful: {failure_reason}. Rescheduled for {reschedule_date}."
            },

            NotificationType.FEEDBACK_REQUEST: {
                "subject": "How Was Your Library Delivery?",
                "body": """Hello {patron_name},

We hope you're enjoying your library materials!

We'd love to hear about your delivery experience. Your feedback helps us improve our service.

Please take a moment to rate your delivery: {feedback_link}

Thank you for your time!

Best regards,
Library Homebound Services""",
                "sms": "How was your library delivery? Share feedback: {feedback_link}"
            },

            NotificationType.VOLUNTEER_ASSIGNED: {
                "subject": "Meet Your Delivery Volunteer",
                "body": """Hello {patron_name},

We're pleased to introduce your delivery volunteer!

Volunteer: {volunteer_name}

{volunteer_name} will be handling your regular deliveries. If you have any special instructions or preferences, please let us know.

Best regards,
Library Homebound Services""",
                "sms": "Your library delivery volunteer is {volunteer_name}."
            },

            NotificationType.ENROLLMENT_APPROVED: {
                "subject": "Welcome to Library Homebound Services!",
                "body": """Hello {patron_name},

Great news! Your application for homebound delivery service has been approved.

Your first delivery is scheduled for: {first_delivery_date}
Delivery Frequency: {delivery_frequency}

We're excited to bring the library to you!

If you have any questions, please don't hesitate to contact us.

Best regards,
Library Homebound Services""",
                "sms": "Welcome to Library Homebound Services! Your application is approved. First delivery: {first_delivery_date}."
            },

            NotificationType.ENROLLMENT_PAUSED: {
                "subject": "Your Homebound Service Has Been Paused",
                "body": """Hello {patron_name},

Your homebound delivery service has been paused as requested.

{pause_reason}

Service will automatically resume on: {resume_date}

To resume service earlier, please contact us.

Best regards,
Library Homebound Services""",
                "sms": "Library homebound service paused. Resumes: {resume_date}."
            },
        }

    async def send_notification(
        self,
        notification_type: NotificationType,
        recipient: NotificationRecipient,
        context: dict,
        channels: Optional[list[NotificationChannel]] = None
    ) -> list[NotificationResult]:
        """
        Send a notification through specified channels.

        Args:
            notification_type: Type of notification to send
            recipient: Notification recipient
            context: Template context variables
            channels: Channels to use (defaults to recipient's preference)

        Returns:
            List of notification results for each channel
        """
        if channels is None:
            channels = [recipient.preferred_channel]

        results = []
        content = self._build_content(notification_type, context)

        for channel in channels:
            result = await self._send_via_channel(channel, recipient, content)
            results.append(result)

        return results

    def _build_content(
        self,
        notification_type: NotificationType,
        context: dict
    ) -> NotificationContent:
        """Build notification content from template."""
        template = self._templates.get(notification_type, {})

        subject = template.get("subject", "Library Notification")
        body = template.get("body", "")
        sms = template.get("sms", "")

        # Format templates with context
        try:
            subject = subject.format(**context)
            body = body.format(**context)
            sms = sms.format(**context)
        except KeyError as e:
            # Log missing key but continue with partial formatting
            pass

        return NotificationContent(
            subject=subject,
            body=body,
            sms_body=sms
        )

    async def _send_via_channel(
        self,
        channel: NotificationChannel,
        recipient: NotificationRecipient,
        content: NotificationContent
    ) -> NotificationResult:
        """Send notification via specific channel."""
        if channel == NotificationChannel.EMAIL:
            return await self._send_email(recipient, content)
        elif channel == NotificationChannel.SMS:
            return await self._send_sms(recipient, content)
        elif channel == NotificationChannel.IN_APP:
            return await self._send_in_app(recipient, content)
        elif channel == NotificationChannel.PUSH:
            return await self._send_push(recipient, content)
        else:
            return NotificationResult(
                success=False,
                channel=channel,
                recipient_id=recipient.user_id,
                error_message=f"Unknown channel: {channel}"
            )

    async def _send_email(
        self,
        recipient: NotificationRecipient,
        content: NotificationContent
    ) -> NotificationResult:
        """Send notification via email using SendGrid."""
        settings = get_settings()

        if not self.config.email_enabled:
            return NotificationResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                recipient_id=recipient.user_id,
                error_message="Email notifications disabled"
            )

        if not recipient.email:
            return NotificationResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                recipient_id=recipient.user_id,
                error_message="No email address for recipient"
            )

        # Check if SendGrid is configured
        if not settings.sendgrid_api_key:
            logger.warning(f"SendGrid not configured, skipping email to {recipient.email}")
            return NotificationResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                recipient_id=recipient.user_id,
                error_message="SendGrid API key not configured"
            )

        try:
            from sendgrid import SendGridAPIClient
            from sendgrid.helpers.mail import Mail, Email, To, Content

            message = Mail(
                from_email=Email(settings.from_email, self.config.email_from_name),
                to_emails=To(recipient.email, recipient.name),
                subject=content.subject,
                plain_text_content=Content("text/plain", content.body)
            )

            if content.html_body:
                message.add_content(Content("text/html", content.html_body))

            sg = SendGridAPIClient(settings.sendgrid_api_key)
            response = sg.send(message)

            if response.status_code in [200, 201, 202]:
                logger.info(f"Email sent successfully to {recipient.email}")
                return NotificationResult(
                    success=True,
                    channel=NotificationChannel.EMAIL,
                    recipient_id=recipient.user_id,
                    sent_at=datetime.now(timezone.utc)
                )
            else:
                logger.error(f"SendGrid error: {response.status_code}")
                return NotificationResult(
                    success=False,
                    channel=NotificationChannel.EMAIL,
                    recipient_id=recipient.user_id,
                    error_message=f"SendGrid returned status {response.status_code}"
                )

        except ImportError:
            logger.warning("SendGrid package not installed, logging email instead")
            logger.info(f"[EMAIL] To: {recipient.email}, Subject: {content.subject}")
            return NotificationResult(
                success=True,
                channel=NotificationChannel.EMAIL,
                recipient_id=recipient.user_id,
                sent_at=datetime.now(timezone.utc)
            )
        except Exception as e:
            logger.error(f"Failed to send email: {e}")
            return NotificationResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                recipient_id=recipient.user_id,
                error_message=str(e)
            )

    async def _send_sms(
        self,
        recipient: NotificationRecipient,
        content: NotificationContent
    ) -> NotificationResult:
        """Send notification via SMS using Twilio."""
        settings = get_settings()

        if not self.config.sms_enabled and not settings.sms_enabled:
            return NotificationResult(
                success=False,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                error_message="SMS notifications disabled"
            )

        if not recipient.phone:
            return NotificationResult(
                success=False,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                error_message="No phone number for recipient"
            )

        # Check if Twilio is configured
        if not settings.twilio_account_sid or not settings.twilio_auth_token:
            logger.warning(f"Twilio not configured, skipping SMS to {recipient.phone}")
            return NotificationResult(
                success=False,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                error_message="Twilio credentials not configured"
            )

        sms_text = content.sms_body or content.body[:160]

        try:
            from twilio.rest import Client

            client = Client(settings.twilio_account_sid, settings.twilio_auth_token)

            # Use messaging service if available, otherwise use phone number
            if settings.twilio_messaging_service_sid:
                message = client.messages.create(
                    body=sms_text,
                    messaging_service_sid=settings.twilio_messaging_service_sid,
                    to=recipient.phone
                )
            else:
                message = client.messages.create(
                    body=sms_text,
                    from_=settings.twilio_phone_number,
                    to=recipient.phone
                )

            logger.info(f"SMS sent successfully to {recipient.phone}, SID: {message.sid}")
            return NotificationResult(
                success=True,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                sent_at=datetime.now(timezone.utc)
            )

        except ImportError:
            logger.warning("Twilio package not installed, logging SMS instead")
            logger.info(f"[SMS] To: {recipient.phone}, Message: {sms_text}")
            return NotificationResult(
                success=True,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                sent_at=datetime.now(timezone.utc)
            )
        except Exception as e:
            logger.error(f"Failed to send SMS: {e}")
            return NotificationResult(
                success=False,
                channel=NotificationChannel.SMS,
                recipient_id=recipient.user_id,
                error_message=str(e)
            )

    async def _send_in_app(
        self,
        recipient: NotificationRecipient,
        content: NotificationContent
    ) -> NotificationResult:
        """Send in-app notification."""
        # Placeholder for in-app notification
        # This would create a notification record in the database

        return NotificationResult(
            success=True,
            channel=NotificationChannel.IN_APP,
            recipient_id=recipient.user_id,
            sent_at=datetime.now(timezone.utc)
        )

    async def _send_push(
        self,
        recipient: NotificationRecipient,
        content: NotificationContent
    ) -> NotificationResult:
        """Send push notification."""
        if not self.config.push_enabled:
            return NotificationResult(
                success=False,
                channel=NotificationChannel.PUSH,
                recipient_id=recipient.user_id,
                error_message="Push notifications disabled"
            )

        # Placeholder for push notification
        # This would integrate with:
        # - Firebase Cloud Messaging
        # - Apple Push Notification Service
        # - etc.

        return NotificationResult(
            success=True,
            channel=NotificationChannel.PUSH,
            recipient_id=recipient.user_id,
            sent_at=datetime.now(timezone.utc)
        )


class DeliveryNotificationScheduler:
    """Scheduler for automated delivery notifications."""

    def __init__(
        self,
        notification_service: DeliveryNotificationService,
        db: AsyncSession
    ):
        self.notification_service = notification_service
        self.db = db

    async def send_delivery_reminders(self) -> list[NotificationResult]:
        """
        Send reminders for deliveries scheduled for tomorrow.

        Should be called daily by a scheduled task.
        """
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
                NotificationType.DELIVERY_REMINDER,
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    async def send_out_for_delivery_notifications(
        self,
        route_id: int
    ) -> list[NotificationResult]:
        """
        Send notifications when a route starts (deliveries are out for delivery).
        """
        from ..models.homebound import DeliveryRoute

        result = await self.db.execute(
            select(Delivery)
            .options(
                joinedload(Delivery.enrollment).joinedload(HomeboundEnrollment.patron)
            )
            .where(Delivery.route_id == route_id)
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
                "time_window": time_window,
                "delivery_address": delivery.delivery_address,
                "item_count": delivery.items_count or 0
            }

            notification_results = await self.notification_service.send_notification(
                NotificationType.DELIVERY_OUT_FOR_DELIVERY,
                recipient,
                context
            )
            results.extend(notification_results)

        return results

    async def send_delivery_completed_notification(
        self,
        delivery_id: int
    ) -> list[NotificationResult]:
        """Send notification when delivery is completed."""
        result = await self.db.execute(
            select(Delivery)
            .options(
                joinedload(Delivery.enrollment).joinedload(HomeboundEnrollment.patron),
                joinedload(Delivery.items)
            )
            .where(Delivery.id == delivery_id)
        )
        delivery = result.unique().scalar_one_or_none()

        if not delivery or not delivery.enrollment.patron:
            return []

        patron = delivery.enrollment.patron
        recipient = NotificationRecipient(
            user_id=patron.id,
            email=patron.email,
            phone=getattr(patron, 'phone', None),
            name=patron.full_name
        )

        # Calculate due date (typically 28 days from delivery)
        due_date = date.today() + timedelta(days=28)

        context = {
            "patron_name": patron.first_name,
            "delivered_at": delivery.delivered_at.strftime("%B %d at %I:%M %p") if delivery.delivered_at else "today",
            "items_delivered": delivery.items_delivered or len(delivery.items),
            "due_date": due_date.strftime("%B %d, %Y")
        }

        return await self.notification_service.send_notification(
            NotificationType.DELIVERY_COMPLETED,
            recipient,
            context
        )

    async def send_feedback_requests(self) -> list[NotificationResult]:
        """
        Send feedback requests for deliveries completed 24+ hours ago.

        Should be called daily by a scheduled task.
        """
        cutoff = datetime.now(timezone.utc) - timedelta(
            hours=self.notification_service.config.feedback_delay_hours
        )

        result = await self.db.execute(
            select(Delivery)
            .options(
                joinedload(Delivery.enrollment).joinedload(HomeboundEnrollment.patron),
                joinedload(Delivery.feedback)
            )
            .where(
                Delivery.status == DeliveryStatus.delivered,
                Delivery.delivered_at <= cutoff,
                Delivery.delivered_at >= cutoff - timedelta(days=7)  # Within last week
            )
        )
        deliveries = result.unique().scalars().all()

        results = []
        for delivery in deliveries:
            # Skip if feedback already submitted
            if delivery.feedback:
                continue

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
                NotificationType.FEEDBACK_REQUEST,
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
