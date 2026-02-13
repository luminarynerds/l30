"""Scheduled jobs for Patron lifecycle transitions and status updates."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ...core.config import get_settings
from ...core.database import AsyncSessionLocal, engine
from ...core.email import send_email, COLORS
from ...core.logging import get_logger
from ...models.audit_log import AuditAction, AuditLog
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.event import Event
from ...models.event_registration import EventRegistration, RegistrationStatus
from ...models.event_review import EventReview
from ...models.fine import Fine, FineStatus, FineType
from ...models.job_failure import JobSeverity
from ...models.multi_branch import BranchClosure, SystemSettings
from ...models.notification import NotificationPreferences, NotificationType
from ...models.permission import RoleSettings
from ...models.reading import ReadingAchievement
from ...models.sms import SMSNotificationType
from ...models.room import Room, RoomReservation, ReservationStatus
from ...models.user import User, UserRole
from ..job_failure_service import (
    JobExecutionContext,
    cleanup_old_job_logs,
    process_retry_queue,
)

settings = get_settings()
logger = get_logger(__name__)


def get_overdue_fine_per_day() -> Decimal:
    """Get the overdue fine amount per day from settings."""
    return Decimal(settings.overdue_fine_per_day)



async def process_expired_suspensions() -> None:
    """Process patron suspensions that have reached their expiry date.

    This job runs hourly and:
    1. Finds all suspended patrons whose suspended_until date has passed
    2. Auto-lifts their suspension
    3. Restores their account to active status
    4. Logs the auto-lift for audit purposes

    Uses FOR UPDATE SKIP LOCKED to prevent duplicate processing when
    multiple scheduler instances run concurrently.
    """
    logger.info("Starting expired suspension processing")
    suspensions_lifted = 0

    try:
        async with AsyncSessionLocal() as db:
            from .suspension_service import process_expired_suspensions as lift_expired

            suspensions_lifted = await lift_expired(db)
            await db.commit()

        logger.info(
            "Expired suspension processing completed",
            extra={"suspensions_lifted": suspensions_lifted},
        )
    except Exception as e:
        logger.error(f"Error processing expired suspensions: {e}", exc_info=True)
        raise


async def send_homebound_delivery_reminders() -> None:
    """Send reminder notifications for homebound deliveries scheduled for tomorrow.

    This job runs daily at 8 AM and:
    1. Finds all deliveries scheduled for the next day
    2. Sends email/SMS reminders to patrons
    3. Includes delivery time window and item count
    4. Respects patron notification preferences

    Configurable via HOMEBOUND_DELIVERY_REMINDER_DAYS setting.
    """
    logger.info("Starting homebound delivery reminder job")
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
                email_from_name="Library Homebound Services",
                reminder_days_before=settings.homebound_delivery_reminder_days,
                feedback_delay_hours=settings.homebound_feedback_delay_hours,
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
                        f"Failed to send delivery reminder",
                        extra={
                            "recipient_id": result.recipient_id,
                            "channel": result.channel.value,
                            "error": result.error_message,
                        },
                    )

        logger.info(
            "Homebound delivery reminder job completed",
            extra={
                "reminders_sent": reminders_sent,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Error sending homebound delivery reminders: {e}", exc_info=True)
        raise


async def send_homebound_feedback_requests() -> None:
    """Send feedback request notifications for completed homebound deliveries.

    This job runs daily at 10 AM and:
    1. Finds deliveries completed 24+ hours ago (configurable)
    2. Skips deliveries that already have feedback
    3. Sends feedback request emails/SMS to patrons
    4. Links to the feedback submission page

    Configurable via HOMEBOUND_FEEDBACK_DELAY_HOURS setting.
    """
    logger.info("Starting homebound feedback request job")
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
                email_from_name="Library Homebound Services",
                reminder_days_before=settings.homebound_delivery_reminder_days,
                feedback_delay_hours=settings.homebound_feedback_delay_hours,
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
                        f"Failed to send feedback request",
                        extra={
                            "recipient_id": result.recipient_id,
                            "channel": result.channel.value,
                            "error": result.error_message,
                        },
                    )

        logger.info(
            "Homebound feedback request job completed",
            extra={
                "requests_sent": requests_sent,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Error sending homebound feedback requests: {e}", exc_info=True)
        raise


async def process_child_to_adult_transitions() -> None:
    """Process automatic child-to-adult account transitions.

    This job runs daily at 4 AM and:
    1. Finds all users with role=CHILD who have reached the transition age threshold
    2. Transitions them to PATRON role
    3. Updates their RoleSettings appropriately
    4. Clears parental consent requirements
    5. Optionally forgives or converts reading minutes owed
    6. Sends notification to the transitioned patron
    7. Sends notification to parent/guardian
    8. Creates audit log entry

    Uses FOR UPDATE SKIP LOCKED to prevent duplicate processing when
    multiple scheduler instances run concurrently.
    """
    logger.info("Starting child-to-adult account transition job")
    transitions_completed = 0
    notifications_sent = 0
    parent_notifications_sent = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            from datetime import date

            today = date.today()
            now = datetime.now(timezone.utc)

            # Get system settings for transition age threshold
            # Default to 18 if no settings configured
            settings_result = await db.execute(select(SystemSettings).limit(1))
            system_settings = settings_result.scalar_one_or_none()

            transition_age = 18  # Default
            auto_transition_enabled = True
            forgive_reading_minutes = True

            if system_settings:
                transition_age = system_settings.age_transition_threshold or 18
                auto_transition_enabled = system_settings.auto_transition_enabled
                forgive_reading_minutes = (
                    system_settings.forgive_reading_minutes_on_transition
                )

            if not auto_transition_enabled:
                logger.info("Automatic child-to-adult transitions are disabled")
                return

            # Calculate the cutoff birth date - users born on or before this date are eligible
            # They must have turned `transition_age` today or earlier
            cutoff_birth_date = date(
                today.year - transition_age, today.month, today.day
            )

            # Find all CHILD users who have reached the transition age
            stmt = (
                select(User)
                .where(
                    and_(
                        User.role == UserRole.CHILD,
                        User.is_active == True,
                        User.date_of_birth.isnot(None),
                        User.date_of_birth <= cutoff_birth_date,
                    )
                )
                .with_for_update(skip_locked=True)
            )

            result = await db.execute(stmt)
            users_to_transition = result.scalars().all()

            logger.info(
                f"Found {len(users_to_transition)} child accounts eligible for transition",
                extra={"transition_age": transition_age},
            )

            # Get PATRON role settings for reference
            patron_settings_result = await db.execute(
                select(RoleSettings).where(RoleSettings.role == UserRole.PATRON)
            )
            patron_role_settings = patron_settings_result.scalar_one_or_none()

            for user in users_to_transition:
                try:
                    # Store previous state for audit
                    previous_role = user.role.value
                    previous_reading_minutes_owed = user.reading_minutes_owed
                    parent_guardian_id = user.parent_guardian_id
                    parent_guardian_email = None

                    # Get parent/guardian email for notification
                    if parent_guardian_id:
                        parent_result = await db.execute(
                            select(User).where(User.id == parent_guardian_id)
                        )
                        parent = parent_result.scalar_one_or_none()
                        if parent:
                            parent_guardian_email = parent.email

                    # Transition the user
                    user.role = UserRole.PATRON

                    # Clear parental consent requirements (no longer needed for adults)
                    user.parental_consent_given = False
                    user.parental_consent_date = None
                    user.parental_consent_email = None
                    user.parental_consent_token = None
                    user.parental_consent_token_expires = None
                    # Keep parent_guardian_id for historical reference but clear dependency

                    # Handle reading minutes
                    reading_minutes_forgiven = 0
                    if forgive_reading_minutes and user.reading_minutes_owed > 0:
                        reading_minutes_forgiven = user.reading_minutes_owed
                        user.reading_minutes_owed = 0
                        user.reading_minutes_logged = 0

                    # Update patron type if exists
                    if user.patron_type == "child":
                        user.patron_type = "adult"

                    # Create audit log entry
                    audit_entry = AuditLog(
                        admin_id=None,  # System automated
                        target_user_id=user.id,
                        action=AuditAction.CHILD_TO_ADULT_TRANSITION,
                        details={
                            "previous_role": previous_role,
                            "new_role": UserRole.PATRON.value,
                            "transition_age": transition_age,
                            "date_of_birth": str(user.date_of_birth),
                            "age_at_transition": user.age,
                            "reading_minutes_forgiven": reading_minutes_forgiven,
                            "previous_reading_minutes_owed": previous_reading_minutes_owed,
                            "parent_guardian_id": parent_guardian_id,
                            "parental_consent_cleared": True,
                        },
                        ip_address=None,
                        user_agent="ChildToAdultTransitionScheduler/1.0",
                    )
                    db.add(audit_entry)

                    transitions_completed += 1

                    # Send notification to the transitioned user
                    if user.email:
                        try:
                            notification_sent = (
                                await _send_account_transition_notification(
                                    user=user,
                                    reading_minutes_forgiven=reading_minutes_forgiven,
                                )
                            )
                            if notification_sent:
                                notifications_sent += 1
                        except Exception as e:
                            logger.warning(
                                f"Failed to send transition notification to user {user.id}: {e}"
                            )

                    # Send notification to parent/guardian
                    if parent_guardian_email:
                        try:
                            parent_notification_sent = (
                                await _send_parent_transition_notification(
                                    parent_email=parent_guardian_email,
                                    child_name=user.full_name,
                                    child_age=user.age or transition_age,
                                )
                            )
                            if parent_notification_sent:
                                parent_notifications_sent += 1
                        except Exception as e:
                            logger.warning(
                                f"Failed to send parent notification for user {user.id}: {e}"
                            )

                    logger.info(
                        f"Transitioned user {user.id} from CHILD to PATRON",
                        extra={
                            "user_id": user.id,
                            "age": user.age,
                            "reading_minutes_forgiven": reading_minutes_forgiven,
                        },
                    )

                except Exception as e:
                    logger.error(
                        f"Error transitioning user {user.id}: {e}",
                        exc_info=True,
                    )
                    errors += 1
                    continue

            await db.commit()

        logger.info(
            "Child-to-adult transition job completed",
            extra={
                "transitions_completed": transitions_completed,
                "notifications_sent": notifications_sent,
                "parent_notifications_sent": parent_notifications_sent,
                "errors": errors,
            },
        )

    except Exception as e:
        logger.error(
            f"Fatal error in child-to-adult transition job: {e}", exc_info=True
        )
        raise


async def _send_account_transition_notification(
    user: User,
    reading_minutes_forgiven: int = 0,
) -> bool:
    """Send notification to patron that their account has transitioned to adult.

    Args:
        user: User whose account was transitioned
        reading_minutes_forgiven: Number of reading minutes that were forgiven

    Returns:
        True if email was sent successfully, False otherwise
    """
    subject = "Welcome to Your Adult Library Account!"

    reading_minutes_message = ""
    if reading_minutes_forgiven > 0:
        reading_minutes_message = f"""
        <div style="background-color: #E8F5E9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: {COLORS['heading']};">
                <strong>Good news!</strong> As part of your transition, we've cleared
                {reading_minutes_forgiven} reading minutes from your account.
                You're starting fresh!
            </p>
        </div>
        """

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Congratulations, {user.first_name}!</h2>
        <p>Happy Birthday! Now that you've turned 18, your library account has been
           automatically upgraded to a full adult patron account.</p>

        <div style="background-color: {COLORS['border']}; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">What's Changed?</h3>
            <ul style="color: {COLORS['body']}; padding-left: 20px;">
                <li>Full access to our entire collection, including adult materials</li>
                <li>Extended checkout limits and loan periods</li>
                <li>Ability to book meeting rooms</li>
                <li>Access to additional digital resources</li>
                <li>No more parental consent requirements</li>
            </ul>
        </div>

        {reading_minutes_message}

        <p style="color: {COLORS['body']};">
            Your library card number and login credentials remain the same.
            If you have any questions about your new account privileges,
            please don't hesitate to ask any staff member.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{settings.frontend_url}/account"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Account
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - Little Schitt Creek Library
        </p>
    </div>
    """

    try:
        return await send_email(user.email, subject, html_content)
    except Exception as e:
        logger.error(
            f"Failed to send account transition notification email",
            extra={
                "user_id": user.id,
                "error": str(e),
            },
            exc_info=True,
        )
        return False


async def _send_parent_transition_notification(
    parent_email: str,
    child_name: str,
    child_age: int,
) -> bool:
    """Send notification to parent/guardian that their child's account has transitioned.

    Args:
        parent_email: Parent/guardian email address
        child_name: Name of the child who transitioned
        child_age: Age of the child at transition

    Returns:
        True if email was sent successfully, False otherwise
    """
    subject = f"Library Account Update: {child_name}'s Account Has Transitioned"

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Account Transition Notice</h2>
        <p>Hello,</p>

        <p>We wanted to let you know that <strong>{child_name}</strong>'s library account
           has been automatically upgraded to an adult patron account now that they have
           turned {child_age}.</p>

        <div style="background-color: {COLORS['border']}; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">What This Means:</h3>
            <ul style="color: {COLORS['body']}; padding-left: 20px;">
                <li>Their account is now managed independently</li>
                <li>Parental consent is no longer required for their library activities</li>
                <li>They now have full access to adult library services</li>
                <li>Any outstanding reading minutes have been cleared</li>
            </ul>
        </div>

        <p style="color: {COLORS['body']};">
            Thank you for being part of our library family and for supporting
            {child_name}'s reading journey throughout their childhood.
            We hope they continue to be an active library patron!
        </p>

        <p style="color: {COLORS['text_light']};">
            If you have any questions about this transition, please contact the library.
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - Little Schitt Creek Library
        </p>
    </div>
    """

    try:
        return await send_email(parent_email, subject, html_content)
    except Exception as e:
        logger.error(
            f"Failed to send parent transition notification email",
            extra={
                "parent_email": parent_email,
                "child_name": child_name,
                "error": str(e),
            },
            exc_info=True,
        )
        return False


# =============================================================================
# Outreach Program Scheduled Jobs
# =============================================================================

