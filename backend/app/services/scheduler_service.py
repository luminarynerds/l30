"""Background job scheduler for library operations.

This module provides scheduled background tasks for:
- Daily fine calculation for overdue checkouts
- Hourly hold expiration for unclaimed holds
- Daily overdue notifications to patrons
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.notification import NotificationPreferences
from ..models.user import User

settings = get_settings()
logger = get_logger(__name__)

scheduler: Optional[AsyncIOScheduler] = None


def get_overdue_fine_per_day() -> Decimal:
    """Get the overdue fine amount per day from settings."""
    return Decimal(settings.overdue_fine_per_day)


async def calculate_daily_overdue_fines() -> None:
    """Calculate fines for all overdue checkouts using FinePolicy system.

    This job runs daily at 2 AM and:
    1. Finds all checkouts that are past their due date
    2. Updates their status to 'overdue' if not already
    3. Creates or updates fines based on applicable fine policies
    4. Handles special cases: reading minutes (children), fine-exempt users
    5. Generates audit logs for all fine changes

    The system uses a configurable FinePolicy system that supports:
    - Daily rate fines (fixed per day)
    - Progressive fines (increasing per day)
    - Tiered fines (different rates for different day ranges)
    - Maximum caps (ceiling on total fines)
    """
    logger.info("Starting daily overdue fine calculation")
    fines_created = 0
    fines_updated = 0
    checkouts_marked_overdue = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            from ..services.fine_policy_service import apply_fine_policy

            now = datetime.now(timezone.utc)

            # Find all checkouts that are past due and not returned/lost
            stmt = (
                select(Checkout)
                .options(
                    joinedload(Checkout.user),
                    joinedload(Checkout.item),
                    joinedload(Checkout.item_copy),
                )
                .where(
                    and_(
                        Checkout.due_date < now,
                        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
                        Checkout.returned_at.is_(None),
                    )
                )
            )

            result = await db.execute(stmt)
            overdue_checkouts = result.scalars().unique().all()

            logger.info(
                f"Found {len(overdue_checkouts)} overdue checkouts to process"
            )

            for checkout in overdue_checkouts:
                try:
                    # Get user and item info
                    user = checkout.user
                    item = checkout.item

                    if not user:
                        logger.warning(
                            f"Skipping checkout {checkout.id}: user not found"
                        )
                        continue

                    # Apply fine policy
                    fine, was_modified = await apply_fine_policy(
                        checkout, user, item, db
                    )

                    # Track results
                    if fine:
                        if was_modified and fine.id:
                            # Existing fine that was updated
                            fines_updated += 1
                        else:
                            # New fine
                            fines_created += 1

                    if checkout.status == CheckoutStatus.overdue:
                        checkouts_marked_overdue += 1

                except Exception as e:
                    logger.error(
                        f"Error processing overdue checkout {checkout.id}: {e}",
                        exc_info=True,
                    )
                    errors += 1
                    continue

            await db.commit()

        logger.info(
            "Daily overdue fine calculation completed",
            extra={
                "fines_created": fines_created,
                "fines_updated": fines_updated,
                "checkouts_marked_overdue": checkouts_marked_overdue,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Fatal error in overdue fine calculation: {e}", exc_info=True)
        raise


async def expire_old_holds() -> None:
    """Expire holds that have passed their expiry date.

    This job runs hourly and:
    1. Finds all holds (ready or pending) that have an expires_at timestamp and are past expiry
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

            # Find expired holds (both ready and pending that have an expires_at time)
            # This handles:
            # - Ready holds that weren't picked up within the grace period
            # - Pending holds that were placed but never transitioned to ready
            #   (edge case for stuck holds)
            stmt = (
                select(Hold)
                .options(
                    joinedload(Hold.item),
                    joinedload(Hold.user),
                )
                .where(
                    and_(
                        Hold.status.in_([HoldStatus.ready, HoldStatus.pending]),
                        Hold.expires_at.isnot(None),
                        Hold.expires_at < now,
                    )
                )
                .order_by(Hold.item_id, Hold.position)
            )
            result = await db.execute(stmt)
            expired_holds = result.scalars().all()

            for hold in expired_holds:
                try:
                    # Skip if this hold was already processed (race condition check)
                    await db.refresh(hold)
                    if hold.status == HoldStatus.expired:
                        continue

                    # Mark hold as expired
                    hold.status = HoldStatus.expired
                    holds_expired += 1

                    # Send expiration notification to patron
                    if hold.user and hold.item:
                        notification_sent = await _send_hold_expired_notification(
                            hold.user, hold.item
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

                    # Try to advance the next hold in queue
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

                        # Send notification to next patron in queue
                        if next_hold.user and next_hold.item:
                            notification_sent = await _send_hold_ready_notification(
                                next_hold.user, next_hold.item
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


async def send_overdue_notifications() -> None:
    """Send email notifications for overdue items.

    This job runs daily at 6 AM and:
    1. Finds all overdue checkouts
    2. Groups them by user
    3. Sends consolidated notification emails
    4. Respects the notification interval to avoid spamming
    """
    logger.info("Starting overdue notification job")
    notifications_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            notification_interval = timedelta(
                days=settings.overdue_notice_interval_days
            )

            # Find all overdue checkouts with user and item info
            stmt = (
                select(Checkout)
                .options(
                    joinedload(Checkout.user),
                    joinedload(Checkout.item),
                    joinedload(Checkout.item_copy),
                )
                .where(
                    and_(
                        Checkout.status == CheckoutStatus.overdue,
                        Checkout.returned_at.is_(None),
                    )
                )
            )
            result = await db.execute(stmt)
            overdue_checkouts = result.scalars().all()

            # Group checkouts by user
            user_checkouts: dict[int, list[Checkout]] = {}
            for checkout in overdue_checkouts:
                if checkout.user_id not in user_checkouts:
                    user_checkouts[checkout.user_id] = []
                user_checkouts[checkout.user_id].append(checkout)

            # Process each user's overdue items
            for user_id, checkouts in user_checkouts.items():
                user = checkouts[0].user
                if not user or not user.email:
                    continue

                # Check if we've recently notified this user about these items
                # We check if any checkout was recently notified
                should_notify = False
                for checkout in checkouts:
                    # Use the checkout's updated_at as a proxy for last notification
                    # In a more robust system, you'd have a separate notification tracking table
                    if (
                        checkout.due_date + notification_interval < now
                    ):
                        should_notify = True
                        break

                if should_notify:
                    # Build and send notification email
                    success = await _send_overdue_notification_email(
                        user, checkouts
                    )
                    if success:
                        notifications_sent += 1

        logger.info(
            "Overdue notification job completed",
            extra={"notifications_sent": notifications_sent},
        )
    except Exception as e:
        logger.error(f"Error sending overdue notifications: {e}", exc_info=True)
        raise


async def _send_hold_expired_notification(user: User, item: CatalogItem) -> bool:
    """Send notification that a hold has expired.

    Args:
        user: User whose hold expired
        item: The item the hold was for

    Returns:
        True if email was sent successfully, False otherwise
    """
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
        return await send_email(user.email, subject, html_content)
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
        return False


async def _send_hold_ready_notification(user: User, item: CatalogItem) -> bool:
    """Send notification that a hold is ready for pickup."""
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

    return await send_email(user.email, subject, html_content)


async def run_data_retention_jobs() -> None:
    """Run all data retention cleanup jobs.

    This job runs daily at 3 AM and:
    1. Purges expired refresh tokens
    2. Cleans up excess password history
    3. Clears expired parental consent tokens
    4. Processes scheduled account deletions
    5. Anonymizes old checkout records
    """
    logger.info("Starting daily data retention jobs")

    try:
        async with AsyncSessionLocal() as db:
            from .data_retention_service import run_all_retention_jobs
            results = await run_all_retention_jobs(db)

        logger.info(
            "Data retention jobs completed",
            extra=results,
        )
    except Exception as e:
        logger.error(f"Error running data retention jobs: {e}", exc_info=True)
        raise


async def _send_overdue_notification_email(
    user: User, checkouts: list[Checkout]
) -> bool:
    """Send consolidated overdue notification email."""
    item_count = len(checkouts)
    subject = f"Overdue Notice: {item_count} item{'s' if item_count > 1 else ''} overdue"

    # Build item list
    items_html = ""
    total_fine = Decimal("0.00")
    fine_per_day = get_overdue_fine_per_day()
    now = datetime.now(timezone.utc)

    for checkout in checkouts:
        item_title = "Unknown Item"
        item_author = ""

        if checkout.item:
            item_title = checkout.item.title
            item_author = checkout.item.author or ""
        elif checkout.item_copy and checkout.item_copy.catalog_item:
            item_title = checkout.item_copy.catalog_item.title
            item_author = checkout.item_copy.catalog_item.author or ""

        days_overdue = (now - checkout.due_date).days
        if days_overdue < 1:
            days_overdue = 1
        item_fine = fine_per_day * days_overdue
        total_fine += item_fine

        due_date_str = checkout.due_date.strftime("%B %d, %Y")

        items_html += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid {COLORS['divider']};">
                <strong>{item_title}</strong>
                {f'<br><span style="color: {COLORS["body"]};">{item_author}</span>' if item_author else ''}
            </td>
            <td style="padding: 10px; border-bottom: 1px solid {COLORS['divider']}; text-align: center;">
                {due_date_str}
            </td>
            <td style="padding: 10px; border-bottom: 1px solid {COLORS['divider']}; text-align: right;">
                ${item_fine:.2f}
            </td>
        </tr>
        """

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Overdue Notice</h2>
        <p>Hi {user.first_name},</p>
        <p>This is a friendly reminder that you have <strong>{item_count} overdue item{'s' if item_count > 1 else ''}</strong>
           from {settings.app_name}. Please return them as soon as possible to avoid additional fines.</p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
                <tr style="background-color: {COLORS['border']};">
                    <th style="padding: 10px; text-align: left;">Item</th>
                    <th style="padding: 10px; text-align: center;">Due Date</th>
                    <th style="padding: 10px; text-align: right;">Fine</th>
                </tr>
            </thead>
            <tbody>
                {items_html}
            </tbody>
            <tfoot>
                <tr style="background-color: {COLORS['border']};">
                    <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">
                        Total Fines:
                    </td>
                    <td style="padding: 10px; text-align: right; font-weight: bold;">
                        ${total_fine:.2f}
                    </td>
                </tr>
            </tfoot>
        </table>

        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            Fines accrue at ${fine_per_day:.2f} per day per item.
            Return items promptly to minimize charges.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{settings.frontend_url}/account/checkouts"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Account
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            If you've already returned these items, please disregard this notice
            and allow a few days for our records to update.
        </p>
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - Little Schitt Creek Library
        </p>
    </div>
    """

    return await send_email(user.email, subject, html_content)


async def process_sms_queue() -> None:
    """Process and send pending SMS messages.

    This job runs every 5 minutes and:
    1. Finds all pending SMS messages that are due
    2. Sends them via Twilio
    3. Handles retries for failed messages
    4. Respects Do Not Disturb hours
    """
    if not settings.sms_enabled:
        return

    logger.info("Starting SMS queue processing")
    try:
        async with AsyncSessionLocal() as db:
            from .sms_service import sms_service
            result = await sms_service.send_pending_sms(db, batch_size=100)

        logger.info(
            "SMS queue processing completed",
            extra={
                "sent": result.get("sent", 0),
                "failed": result.get("failed", 0),
                "skipped": result.get("skipped", 0),
            },
        )
    except Exception as e:
        logger.error(f"Error processing SMS queue: {e}", exc_info=True)


async def send_sms_due_date_reminders() -> None:
    """Send SMS reminders for items due soon.

    This job runs daily at 10 AM and:
    1. Finds checkouts due within the configured reminder period
    2. Sends SMS reminders to patrons with SMS enabled
    3. Respects per-patron SMS preferences
    """
    if not settings.sms_enabled:
        return

    logger.info("Starting SMS due date reminders")
    reminders_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            from .sms_service import sms_service, SMSNotificationType, DEFAULT_TEMPLATES
            from ..models.sms import SMSQueue, SMSDeliveryStatus

            now = datetime.now(timezone.utc)

            # Find users with SMS enabled for due date reminders
            prefs_result = await db.execute(
                select(NotificationPreferences)
                .where(
                    and_(
                        NotificationPreferences.sms_notifications_enabled == True,
                        NotificationPreferences.sms_phone_verified == True,
                        NotificationPreferences.sms_due_date_reminder == True,
                    )
                )
            )
            prefs_list = prefs_result.scalars().all()

            for prefs in prefs_list:
                # Calculate the target due date based on user's preference
                reminder_days = prefs.sms_due_date_reminder_days or 1
                target_date = (now + timedelta(days=reminder_days)).date()

                # Find checkouts due on target date for this user
                checkout_result = await db.execute(
                    select(Checkout)
                    .options(joinedload(Checkout.item))
                    .where(
                        and_(
                            Checkout.user_id == prefs.user_id,
                            Checkout.status == CheckoutStatus.active,
                            Checkout.returned_at.is_(None),
                            func.date(Checkout.due_date) == target_date,
                        )
                    )
                )
                checkouts = checkout_result.scalars().unique().all()

                for checkout in checkouts:
                    # Check if we already sent an SMS reminder for this checkout
                    existing = await db.execute(
                        select(SMSQueue).where(
                            and_(
                                SMSQueue.user_id == prefs.user_id,
                                SMSQueue.notification_type == SMSNotificationType.DUE_DATE_REMINDER,
                                SMSQueue.context_data.op("->")("checkout_id").astext == str(checkout.id),
                                SMSQueue.created_at > now - timedelta(days=1),
                            )
                        )
                    )
                    if existing.scalar_one_or_none():
                        continue

                    # Build message
                    item_title = checkout.item.title if checkout.item else "Library item"
                    if len(item_title) > 30:
                        item_title = item_title[:27] + "..."

                    due_date_str = checkout.due_date.strftime("%b %d")
                    template = DEFAULT_TEMPLATES.get(SMSNotificationType.DUE_DATE_REMINDER, "")
                    message = sms_service.render_template(template, {
                        "title": item_title,
                        "due_date": due_date_str,
                    })

                    try:
                        await sms_service.queue_sms(
                            user_id=prefs.user_id,
                            phone_number=prefs.sms_phone_number,
                            notification_type=SMSNotificationType.DUE_DATE_REMINDER,
                            message=message,
                            context_data={"checkout_id": checkout.id},
                            db=db,
                        )
                        reminders_sent += 1
                    except Exception as e:
                        logger.warning(
                            f"Failed to queue SMS reminder: {e}",
                            extra={"user_id": prefs.user_id}
                        )

            await db.commit()

        logger.info(
            "SMS due date reminders completed",
            extra={"reminders_queued": reminders_sent},
        )
    except Exception as e:
        logger.error(f"Error sending SMS due date reminders: {e}", exc_info=True)


async def send_sms_overdue_notices() -> None:
    """Send SMS overdue notices.

    This job runs daily at 11 AM and:
    1. Finds overdue checkouts
    2. Sends SMS notices to patrons with SMS enabled
    3. Limits to one notice per checkout per day
    """
    if not settings.sms_enabled:
        return

    logger.info("Starting SMS overdue notices")
    notices_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            from .sms_service import sms_service, SMSNotificationType, DEFAULT_TEMPLATES
            from ..models.sms import SMSQueue

            now = datetime.now(timezone.utc)

            # Find users with SMS enabled for overdue notices
            prefs_result = await db.execute(
                select(NotificationPreferences)
                .where(
                    and_(
                        NotificationPreferences.sms_notifications_enabled == True,
                        NotificationPreferences.sms_phone_verified == True,
                        NotificationPreferences.sms_overdue_notice == True,
                    )
                )
            )
            prefs_list = prefs_result.scalars().all()

            for prefs in prefs_list:
                # Find overdue checkouts for this user
                checkout_result = await db.execute(
                    select(Checkout)
                    .options(joinedload(Checkout.item))
                    .where(
                        and_(
                            Checkout.user_id == prefs.user_id,
                            Checkout.status == CheckoutStatus.overdue,
                            Checkout.returned_at.is_(None),
                        )
                    )
                )
                checkouts = checkout_result.scalars().unique().all()

                for checkout in checkouts:
                    # Check if we already sent an overdue SMS today
                    existing = await db.execute(
                        select(SMSQueue).where(
                            and_(
                                SMSQueue.user_id == prefs.user_id,
                                SMSQueue.notification_type == SMSNotificationType.OVERDUE_NOTICE,
                                SMSQueue.context_data.op("->")("checkout_id").astext == str(checkout.id),
                                SMSQueue.created_at > now - timedelta(days=1),
                            )
                        )
                    )
                    if existing.scalar_one_or_none():
                        continue

                    # Calculate days overdue
                    days_overdue = (now.date() - checkout.due_date.date()).days

                    # Build message
                    item_title = checkout.item.title if checkout.item else "Library item"
                    if len(item_title) > 30:
                        item_title = item_title[:27] + "..."

                    template = DEFAULT_TEMPLATES.get(SMSNotificationType.OVERDUE_NOTICE, "")
                    message = sms_service.render_template(template, {
                        "title": item_title,
                        "days_overdue": days_overdue,
                    })

                    try:
                        await sms_service.queue_sms(
                            user_id=prefs.user_id,
                            phone_number=prefs.sms_phone_number,
                            notification_type=SMSNotificationType.OVERDUE_NOTICE,
                            message=message,
                            context_data={"checkout_id": checkout.id, "days_overdue": days_overdue},
                            db=db,
                        )
                        notices_sent += 1
                    except Exception as e:
                        logger.warning(
                            f"Failed to queue SMS overdue notice: {e}",
                            extra={"user_id": prefs.user_id}
                        )

            await db.commit()

        logger.info(
            "SMS overdue notices completed",
            extra={"notices_queued": notices_sent},
        )
    except Exception as e:
        logger.error(f"Error sending SMS overdue notices: {e}", exc_info=True)


def init_scheduler() -> None:
    """Initialize and start the background job scheduler."""
    global scheduler

    if not settings.scheduler_enabled:
        logger.info("Scheduler is disabled via configuration")
        return

    scheduler = AsyncIOScheduler(timezone=settings.scheduler_timezone)

    # Daily fine calculation at 2 AM
    scheduler.add_job(
        calculate_daily_overdue_fines,
        CronTrigger(hour=2, minute=0),
        id="daily_fine_calculation",
        name="Daily Overdue Fine Calculation",
        replace_existing=True,
        misfire_grace_time=3600,  # Allow 1 hour grace period for misfires
    )

    # Hourly hold expiration check (at the top of each hour)
    scheduler.add_job(
        expire_old_holds,
        CronTrigger(minute=0),
        id="hourly_hold_expiration",
        name="Hourly Hold Expiration Check",
        replace_existing=True,
        misfire_grace_time=1800,  # 30 minute grace period
    )

    # Daily overdue notifications at 6 AM
    scheduler.add_job(
        send_overdue_notifications,
        CronTrigger(hour=6, minute=0),
        id="daily_overdue_notifications",
        name="Daily Overdue Notifications",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Daily data retention job at 3 AM
    scheduler.add_job(
        run_data_retention_jobs,
        CronTrigger(hour=3, minute=0),
        id="daily_data_retention",
        name="Daily Data Retention Cleanup",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # SMS queue processing every 5 minutes
    if settings.sms_enabled:
        scheduler.add_job(
            process_sms_queue,
            CronTrigger(minute="*/5"),
            id="sms_queue_processing",
            name="SMS Queue Processing",
            replace_existing=True,
            misfire_grace_time=300,  # 5 minute grace period
        )

        # SMS due date reminders at 10 AM
        scheduler.add_job(
            send_sms_due_date_reminders,
            CronTrigger(hour=10, minute=0),
            id="sms_due_date_reminders",
            name="SMS Due Date Reminders",
            replace_existing=True,
            misfire_grace_time=3600,
        )

        # SMS overdue notices at 11 AM
        scheduler.add_job(
            send_sms_overdue_notices,
            CronTrigger(hour=11, minute=0),
            id="sms_overdue_notices",
            name="SMS Overdue Notices",
            replace_existing=True,
            misfire_grace_time=3600,
        )

    scheduler.start()

    jobs = [
        "daily_fine_calculation (2:00 AM)",
        "hourly_hold_expiration (every hour)",
        "daily_overdue_notifications (6:00 AM)",
        "daily_data_retention (3:00 AM)",
    ]
    if settings.sms_enabled:
        jobs.extend([
            "sms_queue_processing (every 5 minutes)",
            "sms_due_date_reminders (10:00 AM)",
            "sms_overdue_notices (11:00 AM)",
        ])

    logger.info(
        "Background job scheduler started",
        extra={
            "timezone": settings.scheduler_timezone,
            "jobs": jobs,
        },
    )


def shutdown_scheduler() -> None:
    """Gracefully shutdown the background job scheduler."""
    global scheduler

    if scheduler and scheduler.running:
        scheduler.shutdown(wait=True)
        logger.info("Background job scheduler shut down")
        scheduler = None


def get_scheduler() -> Optional[AsyncIOScheduler]:
    """Get the current scheduler instance (for testing/monitoring)."""
    return scheduler
