"""Background job handlers for hold management.

This module provides scheduled tasks for:
- Hourly hold expiration for unclaimed holds
- Hold ready notifications to patrons
- Hold expiration reminder notifications
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.catalog import CatalogItem
from ..models.circulation import Hold, HoldStatus
from ..models.sms import SMSNotificationType
from ..models.user import User

settings = get_settings()
logger = get_logger(__name__)


async def expire_old_holds() -> None:
    """Expire holds that have passed their expiry date.

    This job runs hourly and:
    1. Finds all holds (ready or pending) that have an expires_at timestamp and are past expiry
       OR have NULL expires_at but notified_at + hold_expiry_days has passed (legacy data)
    2. Updates their status to 'expired'
    3. Notifies patrons that their holds have expired
    4. Advances the hold queue by promoting the next pending hold to ready
    5. Updates item availability if no more holds remain

    Handles concurrency safely using FOR UPDATE SKIP LOCKED pattern to prevent
    duplicate processing when multiple scheduler instances run concurrently.
    """
    logger.info("Starting hold expiration check")
    holds_expired = 0
    notifications_sent = 0
    queue_advances = 0
    items_released = 0

    try:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            # Threshold for notified_at fallback (for legacy NULL expires_at)
            notified_at_expiry_threshold = now - timedelta(days=settings.hold_expiry_days)

            # Find expired holds with FOR UPDATE SKIP LOCKED to prevent
            # duplicate processing by concurrent scheduler instances
            # Include holds where:
            #   1. expires_at is set and has passed, OR
            #   2. expires_at is NULL but notified_at + hold_expiry_days has passed
            #      (handles legacy data with missing expires_at)
            stmt = (
                select(Hold)
                .options(
                    joinedload(Hold.item),
                    joinedload(Hold.user),
                )
                .where(
                    and_(
                        Hold.status.in_([HoldStatus.ready, HoldStatus.pending]),
                        or_(
                            # Case 1: Normal expiration (expires_at is set)
                            and_(
                                Hold.expires_at.isnot(None),
                                Hold.expires_at < now,
                            ),
                            # Case 2: Legacy holds with NULL expires_at but valid notified_at
                            and_(
                                Hold.expires_at.is_(None),
                                Hold.notified_at.isnot(None),
                                Hold.notified_at < notified_at_expiry_threshold,
                            ),
                        ),
                    )
                )
                .order_by(Hold.item_id, Hold.position)
                .with_for_update(skip_locked=True)
            )
            result = await db.execute(stmt)
            expired_holds = result.unique().scalars().all()

            for hold in expired_holds:
                try:
                    # Double-check status after acquiring lock
                    if hold.status == HoldStatus.expired:
                        continue

                    # Mark hold as expired
                    hold.status = HoldStatus.expired
                    holds_expired += 1

                    # Send expiration notification to patron (email + SMS if enabled)
                    if hold.user and hold.item:
                        notification_sent = await _send_hold_expired_notification(
                            hold.user, hold.item, db
                        )
                        if notification_sent:
                            notifications_sent += 1
                        else:
                            logger.warning(
                                f"Failed to send hold expiration notification",
                                extra={
                                    "user_id": hold.user_id,
                                    "hold_id": hold.id,
                                    "item_id": hold.item_id,
                                },
                            )

                    # Try to advance the next hold in queue with lock
                    next_hold_stmt = (
                        select(Hold)
                        .where(
                            and_(
                                Hold.item_id == hold.item_id,
                                Hold.status == HoldStatus.pending,
                            )
                        )
                        .order_by(Hold.position)
                        .limit(1)
                        .with_for_update()
                    )
                    next_hold_result = await db.execute(next_hold_stmt)
                    next_hold = next_hold_result.scalar_one_or_none()

                    if next_hold:
                        # Promote next pending hold to ready
                        next_hold.status = HoldStatus.ready
                        next_hold.notified_at = now
                        next_hold.expires_at = now + timedelta(
                            days=settings.hold_expiry_days
                        )
                        queue_advances += 1

                        # Send notification to next patron in queue (email + SMS if enabled)
                        if next_hold.user and next_hold.item:
                            notification_sent = await _send_hold_ready_notification(
                                next_hold.user, next_hold.item, db
                            )
                            if notification_sent:
                                notifications_sent += 1
                            else:
                                logger.warning(
                                    f"Failed to send hold ready notification",
                                    extra={
                                        "user_id": next_hold.user_id,
                                        "hold_id": next_hold.id,
                                        "item_id": next_hold.item_id,
                                    },
                                )
                    else:
                        # No more holds in queue - release item back to available
                        if hold.item:
                            from ..models.catalog import CatalogItem
                            item_stmt = (
                                update(CatalogItem)
                                .where(CatalogItem.id == hold.item_id)
                                .values(status="available")
                            )
                            await db.execute(item_stmt)
                            items_released += 1

                except Exception as e:
                    logger.error(
                        f"Error processing expired hold: {e}",
                        extra={"hold_id": hold.id},
                        exc_info=True,
                    )
                    # Continue processing other holds despite this error
                    continue

            await db.commit()

        logger.info(
            "Hold expiration check completed",
            extra={
                "holds_expired": holds_expired,
                "queue_advances": queue_advances,
                "items_released": items_released,
                "notifications_sent": notifications_sent,
            },
        )
    except Exception as e:
        logger.error(f"Error expiring holds: {e}", exc_info=True)
        raise


async def _send_hold_expired_notification(
    user: User,
    item: CatalogItem,
    db: Optional[AsyncSession] = None
) -> bool:
    """Send notification that a hold has expired.

    Sends email notification and optionally SMS if user has SMS enabled
    and a database session is provided.

    Args:
        user: User whose hold expired
        item: The item the hold was for
        db: Optional database session for SMS notification

    Returns:
        True if email was sent successfully, False otherwise
    """
    from .sms_service import SMSService

    subject = f"Your hold has expired: {item.title}"

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Hold Expired</h2>
        <p>Hi {user.first_name},</p>
        <p>Unfortunately, your hold has expired because it was not picked up within the allowed timeframe.</p>
        <div style="background-color: {COLORS['border']}; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <strong style="color: {COLORS['heading']};">{item.title}</strong>
            {f'<br><span style="color: {COLORS["body"]};">by {item.author}</span>' if item.author else ''}
        </div>
        <p>The item is now available to other patrons. If you would like to request this item again,
           you can place a new hold from your account.</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{settings.frontend_url}/account/holds"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                Place a New Hold
            </a>
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - Little Schitt Creek Library
        </p>
    </div>
    """

    try:
        email_sent = await send_email(user.email, subject, html_content)
    except Exception as e:
        logger.error(
            f"Failed to send hold expired notification email",
            extra={
                "user_id": user.id,
                "item_id": item.id,
                "error": str(e),
            },
            exc_info=True,
        )
        email_sent = False

    # Send SMS notification if db session provided and user has SMS enabled
    if db is not None:
        try:
            prefs = await SMSService.get_sms_preferences(user.id, db)
            if (
                prefs
                and prefs.sms_notifications_enabled
                and prefs.sms_hold_expired
                and prefs.sms_phone_number
                and prefs.sms_phone_verified
            ):
                # Get or render the SMS template
                template = await SMSService.get_or_create_template(
                    SMSNotificationType.HOLD_EXPIRED, db
                )
                message = SMSService.render_template(
                    template.template_body,
                    {
                        "title": item.title[:50],  # Truncate long titles
                    }
                )

                # Queue the SMS
                await SMSService.queue_sms(
                    user_id=user.id,
                    phone_number=prefs.sms_phone_number,
                    notification_type=SMSNotificationType.HOLD_EXPIRED,
                    message=message,
                    context_data={"item_id": item.id, "item_title": item.title},
                    db=db,
                )
                logger.info(
                    "SMS queued for hold expired notification",
                    extra={
                        "user_id": user.id,
                        "item_id": item.id,
                    },
                )
        except Exception as e:
            # SMS failure should not affect email notification success
            logger.warning(
                "Failed to queue SMS for hold expired notification",
                extra={
                    "user_id": user.id,
                    "item_id": item.id,
                    "error": str(e),
                },
            )

    return email_sent


async def _send_hold_ready_notification(
    user: User,
    item: CatalogItem,
    db: Optional[AsyncSession] = None
) -> bool:
    """Send notification that a hold is ready for pickup.

    Sends email notification and optionally SMS if user has SMS enabled
    and a database session is provided.

    Args:
        user: User whose hold is ready
        item: The item that is ready for pickup
        db: Optional database session for SMS notification

    Returns:
        True if email was sent successfully, False otherwise
    """
    from .sms_service import SMSService

    subject = f"Your hold is ready: {item.title}"

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Your Hold is Ready!</h2>
        <p>Hi {user.first_name},</p>
        <p>Great news! The item you placed on hold is now available for pickup:</p>
        <div style="background-color: {COLORS['border']}; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <strong style="color: {COLORS['heading']};">{item.title}</strong>
            {f'<br><span style="color: {COLORS["body"]};">by {item.author}</span>' if item.author else ''}
        </div>
        <p>Please pick up your item within <strong>{settings.hold_expiry_days} days</strong>
           or your hold will expire and the item will be made available to other patrons.</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{settings.frontend_url}/account/holds"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Holds
            </a>
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - Little Schitt Creek Library
        </p>
    </div>
    """

    email_sent = await send_email(user.email, subject, html_content)

    # Send SMS notification if db session provided and user has SMS enabled
    if db is not None:
        try:
            prefs = await SMSService.get_sms_preferences(user.id, db)
            if (
                prefs
                and prefs.sms_notifications_enabled
                and prefs.sms_hold_ready
                and prefs.sms_phone_number
                and prefs.sms_phone_verified
            ):
                # Calculate expiry date for the SMS message
                expires_date = (
                    datetime.now(timezone.utc) + timedelta(days=settings.hold_expiry_days)
                ).strftime("%B %d")

                # Get or render the SMS template
                template = await SMSService.get_or_create_template(
                    SMSNotificationType.HOLD_READY, db
                )
                message = SMSService.render_template(
                    template.template_body,
                    {
                        "title": item.title[:50],  # Truncate long titles
                        "expires_date": expires_date,
                        "phone": getattr(settings, 'library_phone', ""),
                    }
                )

                # Queue the SMS
                await SMSService.queue_sms(
                    user_id=user.id,
                    phone_number=prefs.sms_phone_number,
                    notification_type=SMSNotificationType.HOLD_READY,
                    message=message,
                    context_data={"item_id": item.id, "item_title": item.title},
                    db=db,
                )
                logger.info(
                    "SMS queued for hold ready notification",
                    extra={
                        "user_id": user.id,
                        "item_id": item.id,
                    },
                )
        except Exception as e:
            # SMS failure should not affect email notification success
            logger.warning(
                "Failed to queue SMS for hold ready notification",
                extra={
                    "user_id": user.id,
                    "item_id": item.id,
                    "error": str(e),
                },
            )

    return email_sent


async def send_hold_expiration_reminders() -> None:
    """Send reminder notifications for holds expiring in 2 days.

    This job runs daily at 8 AM and:
    1. Finds all holds with status='ready' that expire within 2 days
    2. Skips holds that have already received a reminder (reminder_sent_at set)
    3. Sends email notification with hold details and pickup location
    4. Updates reminder_sent_at to prevent duplicate reminders

    Uses FOR UPDATE SKIP LOCKED to prevent duplicate processing when
    multiple scheduler instances run concurrently.
    """
    logger.info("Starting hold expiration reminder job")
    reminders_sent = 0
    holds_checked = 0

    try:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            # Find holds expiring within 2 days (48 hours from now)
            reminder_threshold = now + timedelta(days=2)

            # Find ready holds that:
            # 1. Have an expires_at date within 2 days
            # 2. Have NOT already received a reminder (reminder_sent_at is NULL)
            stmt = (
                select(Hold)
                .options(
                    joinedload(Hold.item),
                    joinedload(Hold.user),
                )
                .where(
                    and_(
                        Hold.status == HoldStatus.ready,
                        Hold.expires_at.isnot(None),
                        Hold.expires_at <= reminder_threshold,
                        Hold.expires_at > now,  # Not already expired
                        Hold.reminder_sent_at.is_(None),  # No reminder sent yet
                    )
                )
                .with_for_update(skip_locked=True)
            )

            result = await db.execute(stmt)
            holds_to_remind = result.unique().scalars().all()

            logger.info(f"Found {len(holds_to_remind)} holds needing expiration reminders")

            for hold in holds_to_remind:
                holds_checked += 1
                try:
                    if not hold.user or not hold.item:
                        logger.warning(
                            f"Skipping hold {hold.id}: missing user or item",
                            extra={"hold_id": hold.id},
                        )
                        continue

                    if not hold.user.email:
                        logger.warning(
                            f"Skipping hold {hold.id}: user has no email",
                            extra={"hold_id": hold.id, "user_id": hold.user_id},
                        )
                        continue

                    # Send reminder notification
                    notification_sent = await _send_hold_expiration_reminder_notification(
                        user=hold.user,
                        item=hold.item,
                        expires_at=hold.expires_at,
                    )

                    if notification_sent:
                        # Mark reminder as sent
                        hold.reminder_sent_at = now
                        reminders_sent += 1
                        logger.debug(
                            f"Sent hold expiration reminder for hold {hold.id}",
                            extra={
                                "hold_id": hold.id,
                                "user_id": hold.user_id,
                                "item_id": hold.item_id,
                                "expires_at": hold.expires_at.isoformat(),
                            },
                        )
                    else:
                        logger.warning(
                            f"Failed to send hold expiration reminder",
                            extra={
                                "hold_id": hold.id,
                                "user_id": hold.user_id,
                            },
                        )

                except Exception as e:
                    logger.error(
                        f"Error processing hold expiration reminder: {e}",
                        extra={"hold_id": hold.id},
                        exc_info=True,
                    )
                    continue

            await db.commit()

        logger.info(
            "Hold expiration reminder job completed",
            extra={
                "holds_checked": holds_checked,
                "reminders_sent": reminders_sent,
            },
        )
    except Exception as e:
        logger.error(f"Error in hold expiration reminder job: {e}", exc_info=True)
        raise


async def _send_hold_expiration_reminder_notification(
    user: User, item: CatalogItem, expires_at: datetime
) -> bool:
    """Send reminder notification that a hold is expiring soon.

    Args:
        user: User whose hold is expiring
        item: The item the hold is for
        expires_at: When the hold expires

    Returns:
        True if email was sent successfully, False otherwise
    """
    subject = "Reminder: Your hold expires soon"

    # Format expiration date nicely
    expires_date_str = expires_at.strftime("%B %d, %Y")
    days_until_expiry = (expires_at - datetime.now(timezone.utc)).days
    if days_until_expiry <= 0:
        days_message = "today"
    elif days_until_expiry == 1:
        days_message = "tomorrow"
    else:
        days_message = f"in {days_until_expiry} days"

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Hold Expiration Reminder</h2>
        <p>Hi {user.first_name},</p>
        <p>This is a friendly reminder that your hold is expiring <strong>{days_message}</strong>!</p>
        <div style="background-color: {COLORS['border']}; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <strong style="color: {COLORS['heading']};">{item.title}</strong>
            {f'<br><span style="color: {COLORS["body"]};">by {item.author}</span>' if item.author else ''}
        </div>
        <div style="background-color: #FFF3E0; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF9800;">
            <p style="margin: 0;">
                <strong style="color: #E65100;">Expiration Date:</strong> {expires_date_str}
            </p>
        </div>
        <p>Please visit the library to pick up your item before it expires.
           If you're unable to pick it up, you may cancel your hold from your account.</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{settings.frontend_url}/account/holds"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Holds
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
            f"Failed to send hold expiration reminder email",
            extra={
                "user_id": user.id,
                "item_id": item.id,
                "error": str(e),
            },
            exc_info=True,
        )
        return False
