"""
Patron Notification Service

Handles creation, queuing, and sending of patron notifications.
Supports customizable email templates and batch processing.
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_email, COLORS
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, Hold
from ..models.fine import Fine
from ..models.notification import (
    NotificationPreferences,
    NotificationQueue,
    NotificationHistory,
    NotificationType,
    NotificationStatus,
)
from ..models.user import User

settings = get_settings()
logger = logging.getLogger(__name__)


class NotificationService:
    """Service for managing patron notifications"""

    @staticmethod
    async def get_or_create_preferences(
        user_id: int, db: AsyncSession
    ) -> NotificationPreferences:
        """Get or create notification preferences for a user"""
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
        """Update notification preferences for a user"""
        prefs = await NotificationService.get_or_create_preferences(user_id, db)

        for key, value in preferences_data.items():
            if hasattr(prefs, key):
                setattr(prefs, key, value)

        await db.commit()
        await db.refresh(prefs)
        return prefs

    @staticmethod
    def render_checkout_receipt_email(
        user: User, item: CatalogItem, checkout: Checkout
    ) -> tuple[str, str]:
        """Render checkout receipt email"""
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
                Please return this item by the due date to avoid late fees.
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
    def render_due_date_reminder_email(
        user: User, item: CatalogItem, checkout: Checkout, days_until_due: int
    ) -> tuple[str, str]:
        """Render due date reminder email"""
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
                Please return or renew this item before the due date to avoid late fees.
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
        user: User, item: CatalogItem, checkout: Checkout, days_overdue: int, fine_amount: Optional[float] = None
    ) -> tuple[str, str]:
        """Render overdue notice email"""
        subject = f"Overdue Notice: {item.title}"

        due_date_str = checkout.due_date.strftime("%B %d, %Y")
        author_line = (
            f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
            if item.author
            else ""
        )

        fine_section = ""
        if fine_amount is not None and fine_amount > 0:
            fine_section = f"""
            <tr>
                <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Current Fine:</td>
                <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">${fine_amount:.2f}</td>
            </tr>
            """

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
                Continued overdue items may result in additional fines and account restrictions.
                Please return the item to any library branch or book drop.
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
    def render_hold_ready_email(
        user: User, item: CatalogItem, hold: Hold
    ) -> tuple[str, str]:
        """Render hold ready email"""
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
    def render_hold_expiring_email(
        user: User, item: CatalogItem, hold: Hold, days_until_expiry: int
    ) -> tuple[str, str]:
        """Render hold expiring warning email"""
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

    @staticmethod
    async def queue_notification(
        user_id: int,
        notification_type: NotificationType,
        recipient_email: str,
        subject: str,
        html_body: str,
        context_data: dict,
        scheduled_for: Optional[datetime] = None,
        db: AsyncSession = None,
    ) -> NotificationQueue:
        """Queue a notification for sending"""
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

    @staticmethod
    async def send_queued_notifications(db: AsyncSession, batch_size: int = 50) -> dict:
        """Process and send queued notifications (for nightly batch job)"""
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
                        # Reschedule for retry (1 hour later)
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
    async def send_hold_ready_sms(
        user_id: int,
        item_title: str,
        expires_date: str,
        db: AsyncSession,
    ) -> bool:
        """
        Send SMS notification when a hold is ready for pickup.

        Args:
            user_id: Patron's user ID
            item_title: Title of the item
            expires_date: Formatted expiration date
            db: Database session

        Returns:
            True if SMS was queued successfully
        """
        from .sms_service import sms_service, SMSNotificationType, DEFAULT_TEMPLATES
        from ..core.config import get_settings

        settings = get_settings()
        if not settings.sms_enabled:
            return False

        # Get user's SMS preferences
        prefs = await NotificationService.get_or_create_preferences(user_id, db)

        if not prefs.sms_notifications_enabled or not prefs.sms_phone_verified:
            return False

        if not prefs.sms_hold_ready:
            return False

        # Truncate title if needed
        if len(item_title) > 30:
            item_title = item_title[:27] + "..."

        # Build message
        template = DEFAULT_TEMPLATES.get(SMSNotificationType.HOLD_READY, "")
        message = sms_service.render_template(template, {
            "title": item_title,
            "expires_date": expires_date,
            "phone": "",  # Library phone would go here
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


# Singleton instance
notification_service = NotificationService()
