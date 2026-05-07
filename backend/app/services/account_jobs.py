# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Background job handlers for account management.

This module provides scheduled tasks for:
- Child-to-adult account transitions
- Patron suspension expiration processing
"""

from datetime import date, datetime, timezone

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.frontend_routes import routes
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.audit_log import AuditAction, AuditLog
from ..models.multi_branch import SystemSettings
from ..models.permission import RoleSettings
from ..models.user import User, UserRole

settings = get_settings()
logger = get_logger(__name__)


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
            today = date.today()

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
                forgive_reading_minutes = system_settings.forgive_reading_minutes_on_transition

            if not auto_transition_enabled:
                logger.info("Automatic child-to-adult transitions are disabled")
                return

            # Calculate the cutoff birth date - users born on or before this date are eligible
            # They must have turned `transition_age` today or earlier
            cutoff_birth_date = date(
                today.year - transition_age,
                today.month,
                today.day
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
            patron_settings_result.scalar_one_or_none()

            for user in users_to_transition:
                try:
                    # Store previous state for audit
                    previous_role = str(user.role)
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
                            notification_sent = await _send_account_transition_notification(
                                user=user,
                                reading_minutes_forgiven=reading_minutes_forgiven,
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
                            parent_notification_sent = await _send_parent_transition_notification(
                                parent_email=parent_guardian_email,
                                child_name=user.full_name,
                                child_age=user.age or transition_age,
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
        logger.error(f"Fatal error in child-to-adult transition job: {e}", exc_info=True)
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
            <a href="{routes.url(settings.frontend_url, routes.account)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Account
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - {settings.library_name}
        </p>
    </div>
    """

    try:
        return await send_email(user.email, subject, html_content)
    except Exception as e:
        logger.error(
            "Failed to send account transition notification email",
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
            {settings.app_name} - {settings.library_name}
        </p>
    </div>
    """

    try:
        return await send_email(parent_email, subject, html_content)
    except Exception as e:
        logger.error(
            "Failed to send parent transition notification email",
            extra={
                "parent_email": parent_email,
                "child_name": child_name,
                "error": str(e),
            },
            exc_info=True,
        )
        return False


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
