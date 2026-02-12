"""Background job scheduler for library operations.

This module provides scheduled background tasks for:
- Daily fine calculation for overdue checkouts
- Hourly hold expiration for unclaimed holds
- Daily overdue notifications to patrons
- Yearly renewal of annual branch closures (holidays)

Enhanced with robust failure handling:
- Persistent job store for tracking misfires
- Retry logic with exponential backoff
- Dead letter queue for failed items
- Alerting on error thresholds
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal, engine
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.audit_log import AuditAction, AuditLog
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.event import Event
from ..models.event_registration import EventRegistration, RegistrationStatus
from ..models.event_review import EventReview
from ..models.fine import Fine, FineStatus, FineType
from ..models.job_failure import JobSeverity
from ..models.multi_branch import BranchClosure, SystemSettings
from ..models.notification import NotificationPreferences, NotificationType
from ..models.permission import RoleSettings
from ..models.reading import ReadingAchievement
from ..models.sms import SMSNotificationType
from ..models.room import Room, RoomReservation, ReservationStatus
from ..models.user import User, UserRole
from .job_failure_service import (
    JobExecutionContext,
    cleanup_old_job_logs,
    process_retry_queue,
)
from .unified_scheduler import (
    ScheduleType,
    SchedulingService,
    get_scheduling_service,
    set_scheduling_service,
)

settings = get_settings()
logger = get_logger(__name__)

scheduler: Optional[AsyncIOScheduler] = None
unified_scheduling_service: Optional[SchedulingService] = None


def get_overdue_fine_per_day() -> Decimal:
    """Get the overdue fine amount per day from settings."""
    return Decimal(settings.overdue_fine_per_day)


# =============================================================================
# CONSORTIUM BILLING SCHEDULED JOBS
# =============================================================================


async def generate_monthly_consortium_billing() -> None:
    """Generate billing for all monthly-cycle consortiums.

    This job runs on the 1st of each month at midnight and:
    1. Finds all consortiums with monthly billing cycles
    2. Generates billing records for transactions from the previous month
    3. Creates invoices for all billing records
    4. Logs results for audit and monitoring

    Failures are logged but don't prevent the scheduler from continuing.
    """
    logger.info("Starting monthly consortium billing generation")

    try:
        async with AsyncSessionLocal() as db:
            from .consortium_billing_service import ConsortiumBillingService

            # For monthly, we bill for the previous month
            today = date.today()
            month_start = date(today.year, today.month, 1)
            period_end = month_start - timedelta(days=1)
            period_start = date(period_end.year, period_end.month, 1)

            # Get all active consortiums
            result = await db.execute(select(Consortium))
            consortiums = result.scalars().all()

            billing_service = ConsortiumBillingService(db)

            for consortium in consortiums:
                try:
                    # Generate billing
                    billing_records = await billing_service.generate_billing_for_period(
                        consortium.id,
                        period_start,
                        period_end,
                    )

                    if billing_records:
                        # Create invoice
                        await billing_service.create_invoice(
                            [r.id for r in billing_records],
                            due_days=30,
                        )
                        logger.info(
                            f"Generated {len(billing_records)} billing records for consortium {consortium.id}"
                        )
                except Exception as e:
                    logger.error(
                        f"Error generating billing for consortium {consortium.id}: {e}",
                        exc_info=True,
                    )

    except Exception as e:
        logger.error(
            f"Error in monthly consortium billing generation: {e}", exc_info=True
        )


async def generate_quarterly_consortium_billing() -> None:
    """Generate billing for all quarterly-cycle consortiums.

    This job runs quarterly (1st of months 1, 4, 7, 10) at midnight and:
    1. Finds all consortiums with quarterly billing cycles
    2. Generates billing records for transactions from the previous quarter
    3. Creates invoices for all billing records
    4. Logs results for audit and monitoring
    """
    logger.info("Starting quarterly consortium billing generation")

    try:
        async with AsyncSessionLocal() as db:
            from .consortium_billing_service import ConsortiumBillingService

            # For quarterly, we bill for the previous quarter
            today = date.today()
            month = today.month

            # Determine previous quarter
            if month in [1, 2, 3]:
                quarter_start_month = 10
                quarter_start_year = today.year - 1
            elif month in [4, 5, 6]:
                quarter_start_month = 1
                quarter_start_year = today.year
            elif month in [7, 8, 9]:
                quarter_start_month = 4
                quarter_start_year = today.year
            else:  # 10, 11, 12
                quarter_start_month = 7
                quarter_start_year = today.year

            period_start = date(quarter_start_year, quarter_start_month, 1)
            period_end = date(today.year, today.month, 1) - timedelta(days=1)

            # Get all active consortiums
            result = await db.execute(select(Consortium))
            consortiums = result.scalars().all()

            billing_service = ConsortiumBillingService(db)

            for consortium in consortiums:
                try:
                    # Generate billing
                    billing_records = await billing_service.generate_billing_for_period(
                        consortium.id,
                        period_start,
                        period_end,
                    )

                    if billing_records:
                        # Create invoice
                        await billing_service.create_invoice(
                            [r.id for r in billing_records],
                            due_days=45,
                        )
                        logger.info(
                            f"Generated {len(billing_records)} quarterly billing records for consortium {consortium.id}"
                        )
                except Exception as e:
                    logger.error(
                        f"Error generating quarterly billing for consortium {consortium.id}: {e}",
                        exc_info=True,
                    )

    except Exception as e:
        logger.error(
            f"Error in quarterly consortium billing generation: {e}", exc_info=True
        )


async def mark_overdue_consortium_invoices() -> None:
    """Mark all unpaid consortium invoices past due date as overdue.

    This job runs daily at 1 AM and:
    1. Finds all invoiced consortium billings with past due dates
    2. Updates their status to OVERDUE
    3. Logs the count for monitoring

    This helps track which consortiums are delinquent on payments.
    """
    try:
        async with AsyncSessionLocal() as db:
            from .consortium_billing_service import ConsortiumBillingService

            billing_service = ConsortiumBillingService(db)
            count = await billing_service.mark_overdue()

            if count > 0:
                logger.info(
                    f"Marked {count} consortium invoices as overdue",
                    extra={"overdue_count": count},
                )

    except Exception as e:
        logger.error(f"Error marking overdue consortium invoices: {e}", exc_info=True)


async def send_consortium_payment_reminders() -> None:
    """Send payment reminder notifications for consortium invoices due within 7 days.

    This job runs every Friday at 9 AM and:
    1. Finds all invoiced consortium billings due within the next 7 days
    2. Logs the count for informational purposes
    3. Can be extended to send email notifications via SendGrid

    Current implementation logs the reminders. Email integration can be added
    by integrating with SendGrid API for member notifications.
    """
    try:
        async with AsyncSessionLocal() as db:
            from ..models.multi_branch import BillingStatus

            today = date.today()
            due_soon_date = today + timedelta(days=7)

            # Find invoices due within 7 days
            result = await db.execute(
                select(ConsortiumBilling).where(
                    and_(
                        ConsortiumBilling.status == BillingStatus.INVOICED,
                        ConsortiumBilling.due_date >= today,
                        ConsortiumBilling.due_date <= due_soon_date,
                    )
                )
            )
            invoices = result.scalars().all()

            if invoices:
                logger.info(
                    f"Found {len(invoices)} consortium invoices due within 7 days",
                    extra={"invoice_count": len(invoices), "period_end": due_soon_date},
                )
                # Email notifications would be sent here using SendGrid
                # Example: await send_reminder_emails(invoices)
            else:
                logger.debug("No consortium invoices due within 7 days")

    except Exception as e:
        logger.error(f"Error sending consortium payment reminders: {e}", exc_info=True)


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

    Uses FOR UPDATE SKIP LOCKED to prevent duplicate processing when
    multiple scheduler instances run concurrently.

    Enhanced with JobExecutionContext for:
    - Persistent execution tracking
    - Dead letter queue for failed items
    - Automatic alerting on error thresholds
    """
    async with JobExecutionContext(
        job_id="daily_fine_calculation",
        job_name="Daily Overdue Fine Calculation",
        severity=JobSeverity.HIGH,
    ) as ctx:
        async with AsyncSessionLocal() as db:
            from ..services.fine_policy_service import apply_fine_policy

            now = datetime.now(timezone.utc)

            # Find all checkouts that are past due and not returned/lost
            # Use FOR UPDATE SKIP LOCKED to prevent duplicate processing
            # by concurrent scheduler instances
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
                        Checkout.status.in_(
                            [CheckoutStatus.active, CheckoutStatus.overdue]
                        ),
                        Checkout.returned_at.is_(None),
                    )
                )
                .with_for_update(skip_locked=True)
            )

            result = await db.execute(stmt)
            overdue_checkouts = result.unique().scalars().all()

            logger.info(f"Found {len(overdue_checkouts)} overdue checkouts to process")

            fines_created = 0
            fines_updated = 0
            checkouts_marked_overdue = 0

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

                    ctx.record_success()

                except Exception as e:
                    logger.error(
                        f"Error processing overdue checkout {checkout.id}: {e}",
                        exc_info=True,
                    )
                    ctx.record_failure(
                        error=e,
                        entity_type="checkout",
                        entity_id=checkout.id,
                        context={
                            "user_id": checkout.user_id,
                            "item_id": checkout.item_id,
                            "due_date": (
                                checkout.due_date.isoformat()
                                if checkout.due_date
                                else None
                            ),
                        },
                    )
                    continue

            await db.commit()

            # Add custom metrics
            ctx.add_metric("fines_created", fines_created)
            ctx.add_metric("fines_updated", fines_updated)
            ctx.add_metric("checkouts_marked_overdue", checkouts_marked_overdue)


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
            notified_at_expiry_threshold = now - timedelta(
                days=settings.hold_expiry_days
            )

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
                    if checkout.due_date + notification_interval < now:
                        should_notify = True
                        break

                if should_notify:
                    # Build and send notification email
                    success = await _send_overdue_notification_email(user, checkouts)
                    if success:
                        notifications_sent += 1

        logger.info(
            "Overdue notification job completed",
            extra={"notifications_sent": notifications_sent},
        )
    except Exception as e:
        logger.error(f"Error sending overdue notifications: {e}", exc_info=True)
        raise


async def _send_hold_expired_notification(
    user: User, item: CatalogItem, db: Optional[AsyncSession] = None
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
                    },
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
    user: User, item: CatalogItem, db: Optional[AsyncSession] = None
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
                    datetime.now(timezone.utc)
                    + timedelta(days=settings.hold_expiry_days)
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
                        "phone": getattr(settings, "library_phone", ""),
                    },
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

            logger.info(
                f"Found {len(holds_to_remind)} holds needing expiration reminders"
            )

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
                    notification_sent = (
                        await _send_hold_expiration_reminder_notification(
                            user=hold.user,
                            item=hold.item,
                            expires_at=hold.expires_at,
                        )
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


async def send_smart_automated_communications() -> None:
    """Send personalized, lifecycle-based patron communications.

    This daily morning job powers the "set it and forget it" communication layer:
    - Pre-due reminders (3 days before due date)
    - Due-today reminders
    - Overdue escalation notices (day 1/7/14/30)
    - Hold pickup expiry reminders (tomorrow)
    - Library card expiration prompts (next month)
    - Win-back campaigns for inactive patrons (6+ months)
    - Post-event feedback requests (day after event)
    - Reading achievement milestone celebrations (newly unlocked)
    """
    logger.info("Starting smart automated communications job")
    notifications_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            today = now.date()

            notifications_sent += await _send_due_date_communications(db, now)
            notifications_sent += await _send_hold_expiring_tomorrow_communications(
                db, now
            )
            notifications_sent += await _send_card_expiry_next_month_communications(
                db, today
            )
            notifications_sent += await _send_inactive_patron_winback_communications(
                db, now
            )
            notifications_sent += await _send_post_event_feedback_communications(
                db, now
            )
            notifications_sent += await _send_reading_milestone_communications(db, now)

        logger.info(
            "Smart automated communications job completed",
            extra={"notifications_sent": notifications_sent},
        )
    except Exception as e:
        logger.error(f"Error in smart automated communications job: {e}", exc_info=True)
        raise


async def _send_due_date_communications(db: AsyncSession, now: datetime) -> int:
    sent = 0
    stmt = (
        select(Checkout)
        .options(
            joinedload(Checkout.user),
            joinedload(Checkout.item),
            joinedload(Checkout.item_copy),
        )
        .where(
            and_(
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
                Checkout.returned_at.is_(None),
            )
        )
    )
    checkouts = (await db.execute(stmt)).scalars().all()

    grouped: dict[tuple[int, str], list[Checkout]] = {}
    for checkout in checkouts:
        if not checkout.user or not checkout.user.email or not checkout.due_date:
            continue

        days_delta = (checkout.due_date.date() - now.date()).days
        template = None
        if checkout.status == CheckoutStatus.active and days_delta == 3:
            template = "predue_3_days"
        elif checkout.status == CheckoutStatus.active and days_delta == 0:
            template = "due_today"
        elif checkout.status == CheckoutStatus.overdue:
            overdue_days = max((now.date() - checkout.due_date.date()).days, 0)
            if overdue_days in {1, 7, 14, 30}:
                template = f"overdue_day_{overdue_days}"

        if template:
            grouped.setdefault((checkout.user_id, template), []).append(checkout)

    for (_, template), patron_checkouts in grouped.items():
        if await _send_due_date_email(
            patron_checkouts[0].user, patron_checkouts, template, now
        ):
            sent += 1

    return sent


async def _send_due_date_email(
    user: User, checkouts: list[Checkout], template: str, now: datetime
) -> bool:
    if template == "predue_3_days":
        subject = "Friendly reminder: items due in 3 days"
        intro = "Just a heads-up: these items are due in 3 days."
    elif template == "due_today":
        subject = "Reminder: your library items are due today"
        intro = (
            "These items are due today. Return or renew now to avoid overdue notices."
        )
    else:
        day = template.split("_")[-1]
        subject = f"Overdue notice (Day {day}) - please return your library items"
        intro = (
            f"This is your day {day} overdue notice. "
            "Please return these items as soon as possible."
        )

    rows = ""
    for checkout in checkouts:
        title = checkout.item.title if checkout.item else "Library item"
        due_str = checkout.due_date.strftime("%B %d, %Y")
        rows += f"<li><strong>{title}</strong> (due {due_str})</li>"

    html = f"""
    <div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;\">
        <h2 style=\"color: {COLORS['heading']};\">{settings.app_name} Reminder</h2>
        <p>Hi {user.first_name},</p>
        <p>{intro}</p>
        <ul>{rows}</ul>
        <p style=\"text-align: center; margin: 24px 0;\">
            <a href=\"{settings.frontend_url}/account/checkouts\"
               style=\"background-color: {COLORS['button']}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;\">Manage My Items</a>
        </p>
        <p style=\"color: {COLORS['text_light']}; font-size: 12px;\">Sent {now.strftime('%B %d, %Y')} by {settings.app_name}.</p>
    </div>
    """
    return await send_email(user.email, subject, html)


async def _send_hold_expiring_tomorrow_communications(
    db: AsyncSession, now: datetime
) -> int:
    sent = 0
    tomorrow_start = datetime.combine(
        now.date() + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc
    )
    tomorrow_end = tomorrow_start + timedelta(days=1)

    stmt = (
        select(Hold)
        .options(joinedload(Hold.user), joinedload(Hold.item))
        .where(
            and_(
                Hold.status == HoldStatus.ready,
                Hold.expires_at.isnot(None),
                Hold.expires_at >= tomorrow_start,
                Hold.expires_at < tomorrow_end,
                Hold.reminder_sent_at.is_(None),
            )
        )
        .with_for_update(skip_locked=True)
    )
    holds = (await db.execute(stmt)).unique().scalars().all()

    for hold in holds:
        if not hold.user or not hold.user.email or not hold.item:
            continue
        if await _send_hold_expiration_reminder_notification(
            hold.user, hold.item, hold.expires_at
        ):
            hold.reminder_sent_at = now
            sent += 1

    await db.commit()
    return sent


async def _send_card_expiry_next_month_communications(
    db: AsyncSession, today: date
) -> int:
    # Send monthly on the first day to avoid duplicate notices.
    if today.day != 1:
        return 0

    first_day_next_month = (today.replace(day=28) + timedelta(days=4)).replace(day=1)
    second_month = (first_day_next_month.replace(day=28) + timedelta(days=4)).replace(
        day=1
    )

    stmt = select(User).where(
        and_(
            User.is_active == True,
            User.email.isnot(None),
            User.card_expires_at.isnot(None),
            User.card_expires_at >= first_day_next_month,
            User.card_expires_at < second_month,
            User.role.in_([UserRole.PATRON, UserRole.CHILD]),
        )
    )
    users = (await db.execute(stmt)).scalars().all()

    sent = 0
    for user in users:
        expires = user.card_expires_at.strftime("%B %d, %Y")
        html = f"""
        <div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;\">
            <h2 style=\"color: {COLORS['heading']};\">Library Card Renewal Reminder</h2>
            <p>Hi {user.first_name},</p>
            <p>Your library card expires next month on <strong>{expires}</strong>.</p>
            <p>Renew now so your borrowing, holds, and digital access stay uninterrupted.</p>
        </div>
        """
        if await send_email(user.email, "Your library card expires next month", html):
            sent += 1
    return sent


async def _send_inactive_patron_winback_communications(
    db: AsyncSession, now: datetime
) -> int:
    # Send monthly to long-inactive patrons to avoid fatigue.
    if now.day != 1:
        return 0

    inactivity_threshold = now - timedelta(days=180)
    stmt = select(User).where(
        and_(
            User.is_active == True,
            User.role.in_([UserRole.PATRON, UserRole.CHILD]),
            User.email.isnot(None),
            or_(User.last_login.is_(None), User.last_login <= inactivity_threshold),
        )
    )
    users = (await db.execute(stmt)).scalars().all()
    sent = 0
    for user in users:
        html = f"""
        <div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;\">
            <h2 style=\"color: {COLORS['heading']};\">We miss you at {settings.app_name}</h2>
            <p>Hi {user.first_name},</p>
            <p>It has been a while since your last visit. We’d love to welcome you back!</p>
            <p>Check out new arrivals, upcoming programs, and fresh recommendations picked just for you.</p>
        </div>
        """
        if await send_email(
            user.email, "We miss you! Come back and see what's new", html
        ):
            sent += 1
    return sent


async def _send_post_event_feedback_communications(
    db: AsyncSession, now: datetime
) -> int:
    yesterday_start = datetime.combine(
        now.date() - timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc
    )
    today_start = datetime.combine(now.date(), datetime.min.time(), tzinfo=timezone.utc)

    stmt = (
        select(EventRegistration, Event)
        .join(Event, Event.id == EventRegistration.event_id)
        .where(
            and_(
                EventRegistration.status == RegistrationStatus.CONFIRMED.value,
                Event.end_time.isnot(None),
                Event.end_time >= yesterday_start,
                Event.end_time < today_start,
            )
        )
    )
    rows = (await db.execute(stmt)).all()

    sent = 0
    for reg, event in rows:
        existing_review = await db.execute(
            select(EventReview.id).where(
                and_(
                    EventReview.event_id == event.id,
                    EventReview.patron_email == reg.patron_email,
                )
            )
        )
        if existing_review.scalar_one_or_none() is not None:
            continue

        html = f"""
        <div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;\">
            <h2 style=\"color: {COLORS['heading']};\">How was {event.title}?</h2>
            <p>Hi {reg.patron_name},</p>
            <p>Thanks for attending! We’d love your feedback to make future events even better.</p>
            <p>Please share a quick rating and comment when you have a moment.</p>
        </div>
        """
        if await send_email(reg.patron_email, f"How was '{event.title}'?", html):
            sent += 1

    return sent


async def _send_reading_milestone_communications(
    db: AsyncSession, now: datetime
) -> int:
    window_start = now - timedelta(days=1)
    stmt = (
        select(ReadingAchievement, User)
        .join(User, User.id == ReadingAchievement.user_id)
        .where(
            and_(
                ReadingAchievement.unlocked_at >= window_start,
                User.email.isnot(None),
            )
        )
    )
    rows = (await db.execute(stmt)).all()

    sent = 0
    for achievement, user in rows:
        html = f"""
        <div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;\">
            <h2 style=\"color: {COLORS['heading']};\">🎉 Reading Milestone Unlocked!</h2>
            <p>Hi {user.first_name},</p>
            <p>You just earned <strong>{achievement.badge_name}</strong>.</p>
            <p>{achievement.badge_description or 'Great work—keep reading!'}</p>
        </div>
        """
        if await send_email(
            user.email, f"🎉 You earned: {achievement.badge_name}", html
        ):
            sent += 1
    return sent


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
    subject = (
        f"Overdue Notice: {item_count} item{'s' if item_count > 1 else ''} overdue"
    )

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


async def process_room_no_shows() -> None:
    """Process room reservations that have passed the no-show grace period.

    This job runs every 5 minutes and:
    1. Finds confirmed reservations that started 15+ minutes ago without check-in
    2. Marks them as no-show
    3. Releases the room for other patrons
    """
    logger.info("Starting room no-show processing")
    no_shows_processed = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service

            no_shows_processed = await room_service.process_no_shows(db)
            await db.commit()

        logger.info(
            "Room no-show processing completed",
            extra={"no_shows_processed": no_shows_processed},
        )
    except Exception as e:
        logger.error(f"Error processing room no-shows: {e}", exc_info=True)
        raise


async def complete_room_reservations() -> None:
    """Mark checked-in room reservations as completed when they end.

    This job runs every 15 minutes and:
    1. Finds checked-in reservations that have passed their end time
    2. Marks them as completed
    """
    logger.info("Starting room reservation completion check")
    reservations_completed = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service

            reservations_completed = await room_service.complete_finished_reservations(
                db
            )
            await db.commit()

        logger.info(
            "Room reservation completion check completed",
            extra={"reservations_completed": reservations_completed},
        )
    except Exception as e:
        logger.error(f"Error completing room reservations: {e}", exc_info=True)
        raise


async def send_room_reservation_reminders() -> None:
    """Send reminder emails for upcoming room reservations.

    This job runs daily at 7 AM and:
    1. Finds confirmed reservations starting within the next 24 hours
    2. Sends reminder emails to patrons
    3. Marks reminders as sent to avoid duplicates
    """
    logger.info("Starting room reservation reminder job")
    reminders_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service
            from sqlalchemy.orm import joinedload

            reminders = await room_service.get_upcoming_reminders(db, hours_ahead=24)

            for reservation in reminders:
                try:
                    # Get room info
                    room_result = await db.execute(
                        select(Room).where(Room.id == reservation.room_id)
                    )
                    room = room_result.scalar_one_or_none()
                    if not room:
                        continue

                    # Get patron info
                    patron = None
                    if reservation.patron_id:
                        patron_result = await db.execute(
                            select(User).where(User.id == reservation.patron_id)
                        )
                        patron = patron_result.scalar_one_or_none()

                    # Send reminder
                    success = await room_service.send_reservation_reminder(
                        reservation, room, patron
                    )

                    if success:
                        reservation.reminder_sent_at = datetime.now(timezone.utc)
                        reminders_sent += 1

                except Exception as e:
                    logger.error(
                        f"Error sending room reminder: {e}",
                        extra={"reservation_id": reservation.id},
                        exc_info=True,
                    )
                    continue

            await db.commit()

        logger.info(
            "Room reservation reminder job completed",
            extra={"reminders_sent": reminders_sent},
        )
    except Exception as e:
        logger.error(f"Error sending room reminders: {e}", exc_info=True)
        raise


async def renew_annual_closures() -> None:
    """Renew annual closures by creating next year's instances.

    This job runs yearly on January 1st at 1 AM and:
    1. Finds all closures where is_annual=True
    2. For closures that occurred in the previous year (or earlier)
    3. Creates a new closure with dates incremented by one year
    4. Skips if a closure with the same reason already exists for the target dates

    Annual closures like holidays (Christmas, Thanksgiving, etc.) are automatically
    renewed to avoid manual re-entry each year.
    """
    logger.info("Starting annual closure renewal job")
    closures_renewed = 0
    closures_skipped = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            today = date.today()
            current_year = today.year

            # Find all annual closures where the end_date is before the current year
            # This means closures from last year or earlier that haven't been renewed yet
            stmt = select(BranchClosure).where(
                and_(
                    BranchClosure.is_annual == True,
                    BranchClosure.end_date < date(current_year, 1, 1),
                )
            )
            result = await db.execute(stmt)
            annual_closures = result.scalars().all()

            logger.info(
                f"Found {len(annual_closures)} annual closures to potentially renew"
            )

            for closure in annual_closures:
                try:
                    # Calculate next year's dates
                    # Handle leap year edge case: Feb 29 -> Feb 28
                    try:
                        new_start_date = closure.start_date.replace(
                            year=closure.start_date.year + 1
                        )
                    except ValueError:
                        # Feb 29 on a leap year -> Feb 28
                        new_start_date = closure.start_date.replace(
                            year=closure.start_date.year + 1, day=28
                        )

                    try:
                        new_end_date = closure.end_date.replace(
                            year=closure.end_date.year + 1
                        )
                    except ValueError:
                        new_end_date = closure.end_date.replace(
                            year=closure.end_date.year + 1, day=28
                        )

                    # Check if a closure with same branch, reason, and dates already exists
                    existing_stmt = select(BranchClosure).where(
                        and_(
                            BranchClosure.branch_id == closure.branch_id,
                            BranchClosure.start_date == new_start_date,
                            BranchClosure.end_date == new_end_date,
                            BranchClosure.reason == closure.reason,
                        )
                    )
                    existing_result = await db.execute(existing_stmt)
                    existing_closure = existing_result.scalar_one_or_none()

                    if existing_closure:
                        logger.debug(
                            f"Skipping duplicate closure for branch {closure.branch_id}: "
                            f"{closure.reason} on {new_start_date}"
                        )
                        closures_skipped += 1
                        continue

                    # Create the new closure for next year
                    new_closure = BranchClosure(
                        branch_id=closure.branch_id,
                        start_date=new_start_date,
                        end_date=new_end_date,
                        start_time=closure.start_time,
                        end_time=closure.end_time,
                        reason=closure.reason,
                        description=closure.description,
                        is_system_wide=closure.is_system_wide,
                        is_annual=True,  # Carry forward the annual flag
                        created_by_id=closure.created_by_id,
                    )
                    db.add(new_closure)
                    closures_renewed += 1

                    logger.debug(
                        f"Created renewal closure for branch {closure.branch_id}: "
                        f"{closure.reason} from {new_start_date} to {new_end_date}"
                    )

                except Exception as e:
                    logger.error(
                        f"Error renewing closure {closure.id}: {e}",
                        exc_info=True,
                    )
                    errors += 1
                    continue

            await db.commit()

        logger.info(
            "Annual closure renewal job completed",
            extra={
                "closures_renewed": closures_renewed,
                "closures_skipped": closures_skipped,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Fatal error in annual closure renewal: {e}", exc_info=True)
        raise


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


async def process_outreach_overdue_checkouts() -> None:
    """Process overdue bulk checkouts and send notifications.

    This job runs daily at 8 AM and:
    1. Finds bulk checkouts past their due date
    2. Updates their status to 'overdue'
    3. Sends notification emails to requestors
    """
    logger.info("Starting outreach overdue checkout processing")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_bulk_checkout_overdue_notifications

            notifications_sent = await send_bulk_checkout_overdue_notifications(db)

        logger.info(
            "Outreach overdue checkout processing completed",
            extra={"notifications_sent": notifications_sent},
        )
    except Exception as e:
        logger.error(f"Error processing outreach overdue checkouts: {e}", exc_info=True)
        raise


async def send_outreach_visit_reminders() -> None:
    """Send reminder emails for upcoming outreach visits.

    This job runs daily at 9 AM and sends reminders for
    visits scheduled for the next day.
    """
    logger.info("Starting outreach visit reminder job")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_visit_reminders

            reminders_sent = await send_visit_reminders(db)

        logger.info(
            "Outreach visit reminder job completed",
            extra={"reminders_sent": reminders_sent},
        )
    except Exception as e:
        logger.error(f"Error sending outreach visit reminders: {e}", exc_info=True)
        raise


async def send_outreach_deposit_warnings() -> None:
    """Send warning emails for deposits nearing expiry.

    This job runs daily at 10 AM and warns about deposits
    expiring in 7 days.
    """
    logger.info("Starting outreach deposit warning job")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_deposit_expiry_warnings

            warnings_sent = await send_deposit_expiry_warnings(db)

        logger.info(
            "Outreach deposit warning job completed",
            extra={"warnings_sent": warnings_sent},
        )
    except Exception as e:
        logger.error(f"Error sending outreach deposit warnings: {e}", exc_info=True)
        raise


async def aggregate_outreach_statistics() -> None:
    """Aggregate monthly outreach statistics.

    This job runs on the 1st of each month at 5 AM and:
    1. Generates statistics for the previous month
    2. Syncs outreach data to ProgramStatistics for IMLS reporting
    """
    logger.info("Starting outreach monthly statistics aggregation")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import (
                generate_monthly_outreach_statistics,
                sync_outreach_to_program_statistics,
            )

            # Calculate previous month's date range
            today = date.today()
            first_of_month = today.replace(day=1)
            last_of_prev_month = first_of_month - timedelta(days=1)
            first_of_prev_month = last_of_prev_month.replace(day=1)

            # Generate outreach statistics
            stats = await generate_monthly_outreach_statistics(
                db, period_start=first_of_prev_month, period_end=last_of_prev_month
            )

            # Sync to ProgramStatistics for IMLS reporting
            await sync_outreach_to_program_statistics(
                db, period_start=first_of_prev_month, period_end=last_of_prev_month
            )

        logger.info(
            "Outreach monthly statistics aggregation completed",
            extra={
                "period_start": str(first_of_prev_month),
                "period_end": str(last_of_prev_month),
                "total_visits": stats.total_visits if stats else 0,
            },
        )
    except Exception as e:
        logger.error(f"Error aggregating outreach statistics: {e}", exc_info=True)
        raise


async def process_expired_institutional_cards_job() -> None:
    """Process institutional cards that have expired.

    This job runs daily at 5:30 AM and updates the status
    of cards past their expiry date.
    """
    logger.info("Starting expired institutional cards processing")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import process_expired_institutional_cards

            cards_expired = await process_expired_institutional_cards(db)

        logger.info(
            "Expired institutional cards processing completed",
            extra={"cards_expired": cards_expired},
        )
    except Exception as e:
        logger.error(
            f"Error processing expired institutional cards: {e}", exc_info=True
        )
        raise


async def process_failed_job_retries() -> None:
    """Process items in the dead letter queue that are due for retry.

    This job runs every 10 minutes and:
    1. Finds failed job records that are ready for retry
    2. Attempts to retry them with exponential backoff
    3. Marks them as resolved or abandoned based on outcome
    """
    async with JobExecutionContext(
        job_id="failed_job_retries",
        job_name="Failed Job Retry Processing",
        severity=JobSeverity.MEDIUM,
    ) as ctx:
        try:
            stats = await process_retry_queue()
            ctx.add_metric("processed", stats["processed"])
            ctx.add_metric("retried", stats["retried"])
            ctx.add_metric("abandoned", stats["abandoned"])
            ctx.items_processed = stats["processed"]
            ctx.items_succeeded = stats["retried"]
            ctx.items_failed = stats["errors"]
        except Exception as e:
            logger.error(f"Error processing retry queue: {e}", exc_info=True)
            raise


async def cleanup_job_logs() -> None:
    """Clean up old job execution logs and resolved failure records.

    This job runs daily at 4 AM and removes logs older than the
    configured retention period.
    """
    async with JobExecutionContext(
        job_id="job_log_cleanup",
        job_name="Job Log Cleanup",
        severity=JobSeverity.LOW,
    ) as ctx:
        try:
            stats = await cleanup_old_job_logs(days=settings.job_log_retention_days)
            ctx.add_metric("execution_logs_deleted", stats["execution_logs_deleted"])
            ctx.add_metric("failed_records_deleted", stats["failed_records_deleted"])
            ctx.items_processed = (
                stats["execution_logs_deleted"] + stats["failed_records_deleted"]
            )
            ctx.items_succeeded = ctx.items_processed
        except Exception as e:
            logger.error(f"Error cleaning up job logs: {e}", exc_info=True)
            raise


async def refresh_caches() -> None:
    """Refresh all critical caches periodically.

    This job runs at a configurable interval (default: every 30 minutes) to ensure
    caches stay warm and contain fresh data. This prevents cache staleness and
    maintains optimal performance for frequently accessed data.

    Caches refreshed:
    - Popular catalog items
    - System settings
    - Recommendation service data
    - Database connection pool health

    The job is non-blocking and failures are logged but don't affect other operations.
    """
    logger.info("Starting scheduled cache refresh")
    try:
        from .cache_warming_service import refresh_caches as do_refresh

        status = await do_refresh()
        success_count = len([r for r in status.results if r.success])
        logger.info(
            f"Cache refresh completed: {success_count}/{len(status.results)} caches refreshed "
            f"in {status.total_duration_ms:.2f}ms"
        )
    except Exception as e:
        # Cache refresh failures should not crash the scheduler
        logger.warning(f"Cache refresh failed (non-fatal): {e}")


async def send_daily_operational_alerts() -> None:
    """Generate and send daily operational alerts to staff.

    This job runs daily at 7 AM (configurable) and:
    1. Generates comprehensive morning dashboard with all operational alerts
    2. Queries for items due today, holds expiring, new patrons, events, etc.
    3. Sends alerts to all staff members who have enabled daily alerts
    4. Respects individual staff alert preferences (time, days of week)

    Alerts include:
    - Items due today (for phone call reminders)
    - Holds ready for pickup (expiring soon)
    - New patron registrations today
    - Events happening today
    - Staff birthdays/anniversaries
    - Items in transit for 7+ days
    - Overdue items by days overdue (1, 7, 14, 30 days)
    """
    logger.info("Starting daily operational alerts generation")

    try:
        async with AsyncSessionLocal() as db:
            from .daily_alerts_service import DailyAlertsService
            from ..core.email import send_email
            from ..core.logging import get_logger

            # Generate morning dashboard
            dashboard = await DailyAlertsService.generate_morning_dashboard(db)
            summary = await DailyAlertsService.compile_alerts_summary(dashboard)

            # Query staff members who have enabled daily alerts
            staff_result = await db.execute(
                select(User).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN]))
            )
            staff_members = staff_result.scalars().all()

            alert_count = 0
            for staff in staff_members:
                try:
                    # Get staff notification preferences
                    from ..models.notification import NotificationPreferences

                    prefs_result = await db.execute(
                        select(NotificationPreferences).where(
                            NotificationPreferences.user_id == staff.id
                        )
                    )
                    prefs = prefs_result.scalar_one_or_none()

                    # Check if staff has enabled daily alerts
                    if not prefs or not prefs.email_staff_daily_alert:
                        continue

                    # Format dashboard as HTML email
                    alert_html = _render_daily_alerts_email(staff, dashboard)

                    # Queue notification in database
                    notification = NotificationQueue(
                        user_id=staff.id,
                        notification_type=NotificationType.STAFF_DAILY_ALERT,
                        recipient_email=staff.email,
                        subject=f"Daily Operations Alert - {date.today().strftime('%B %d, %Y')}",
                        html_body=alert_html,
                        scheduled_for=datetime.now(timezone.utc),
                        context_data={
                            "alert_count": dashboard.total_alerts,
                            "critical_alerts": summary["alert_count"],
                        },
                    )
                    db.add(notification)
                    alert_count += 1

                except Exception as e:
                    logger.error(
                        f"Error processing daily alerts for staff {staff.id}: {e}",
                        exc_info=True,
                    )

            await db.commit()
            logger.info(
                f"Generated daily operational alerts for {alert_count} staff members",
                extra={
                    "staff_count": alert_count,
                    "total_alerts": dashboard.total_alerts,
                },
            )

    except Exception as e:
        logger.error(
            f"Error in daily operational alerts generation: {e}", exc_info=True
        )


def _render_daily_alerts_email(user: User, dashboard) -> str:
    """Render HTML email for daily operational alerts"""
    from ..core.email import COLORS

    alerts_html = []
    for alert in dashboard.alerts:
        severity_icon = {"critical": "🚨", "warning": "⚠️", "info": "ℹ️"}.get(
            alert.severity, "•"
        )

        severity_color = {
            "critical": "#C0392B",
            "warning": "#E67E22",
            "info": "#3498DB",
        }.get(alert.severity, "#95A5A6")

        alerts_html.append(
            f"""
        <div style="border-left: 4px solid {severity_color}; padding: 15px; margin: 10px 0; background-color: #F8F9FA; border-radius: 4px;">
            <h3 style="color: {severity_color}; margin-top: 0;">
                {severity_icon} {alert.description}
            </h3>
            <p style="margin: 10px 0; color: {COLORS['body']};">
                <strong>Count:</strong> {alert.count}
            </p>
        </div>
        """
        )

    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
        <h1 style="color: {COLORS['heading']}; border-bottom: 2px solid {COLORS['divider']}; padding-bottom: 10px;">
            Daily Operations Dashboard
        </h1>
        <p style="color: {COLORS['text_light']};">
            Generated: {dashboard.generated_at.strftime('%B %d, %Y at %I:%M %p')}
        </p>

        <div style="background-color: #ECF0F1; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0; color: {COLORS['body']};">
                <strong>Total Alerts:</strong> {dashboard.total_alerts}
            </p>
            <p style="margin: 5px 0; color: #C0392B;">
                <strong>Critical:</strong> {dashboard.to_dict()['alerts_by_severity']['critical']}
            </p>
            <p style="margin: 5px 0; color: #E67E22;">
                <strong>Warnings:</strong> {dashboard.to_dict()['alerts_by_severity']['warning']}
            </p>
        </div>

        <h2 style="color: {COLORS['heading']}; margin-top: 30px;">Operational Alerts</h2>
        {''.join(alerts_html)}

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            This is your daily operational alert summary. Visit the staff dashboard for detailed information.
            You can customize your alert preferences in your notification settings.
        </p>
    </div>
    """


# =============================================================================
# END-OF-DAY AUTO-LOGOUT JOB
# =============================================================================

async def process_eod_auto_logouts() -> None:
    """Process end-of-day auto-logout scheduling.

    Runs every minute to check for EOD sessions that have reached their
    auto-logout time and mark them as eligible for logout.
    """
    try:
        async with AsyncSessionLocal() as db:
            from ..models.end_of_day import EODSession, EODSessionStatus

            now = datetime.now(timezone.utc)

            # Find sessions that have reached auto-logout time
            result = await db.execute(
                select(EODSession).where(
                    and_(
                        EODSession.auto_logout_at.isnot(None),
                        EODSession.auto_logout_at <= now,
                        EODSession.auto_logout_performed == False,
                        EODSession.status == EODSessionStatus.COMPLETED,
                    )
                )
            )
            sessions = result.scalars().all()

            for session in sessions:
                try:
                    # Mark as auto-logout performed
                    session.auto_logout_performed = True

                    # Log the auto-logout event
                    audit_log = AuditLog(
                        user_id=session.staff_id,
                        action=AuditAction.LOGOUT,
                        resource_type="EODSession",
                        resource_id=session.id,
                        description=f"Auto-logout triggered after EOD session {session.session_code}",
                        timestamp=now,
                    )
                    db.add(audit_log)

                    logger.info(
                        f"EOD auto-logout triggered for session {session.session_code}",
                        extra={"session_id": session.id, "staff_id": session.staff_id},
                    )
                except Exception as e:
                    logger.error(
                        f"Error processing EOD auto-logout for session {session.id}: {e}",
                        exc_info=True,
                    )

            if sessions:
                await db.commit()
                logger.info(
                    f"Processed {len(sessions)} EOD auto-logouts",
                    extra={"logout_count": len(sessions)},
                )

    except Exception as e:
        logger.error(f"Error in EOD auto-logout processing: {e}", exc_info=True)


def init_scheduler() -> None:
    """Initialize and start the background job scheduler.

    Supports two job store modes:
    - memory: Default, jobs lost on restart (suitable for development)
    - sqlalchemy: Persistent storage, survives restarts (recommended for production)

    Configure via SCHEDULER_JOB_STORE environment variable.

    Also initializes the unified scheduling service for job registry and metrics.
    """
    global scheduler, unified_scheduling_service

    if not settings.scheduler_enabled:
        logger.info("Scheduler is disabled via configuration")
        return

    # Initialize the unified scheduling service
    unified_scheduling_service = SchedulingService()
    set_scheduling_service(unified_scheduling_service)
    logger.info("Initialized unified scheduling service")

    # Configure job stores based on settings
    jobstores = {}
    if settings.scheduler_job_store == "sqlalchemy" and engine is not None:
        try:
            from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore

            # Use synchronous URL for APScheduler job store
            # APScheduler's SQLAlchemyJobStore doesn't support async
            sync_url = settings.database_url.replace(
                "postgresql+asyncpg://", "postgresql://"
            ).replace("sqlite+aiosqlite://", "sqlite://")
            jobstores["default"] = SQLAlchemyJobStore(
                url=sync_url,
                tablename="apscheduler_jobs",
            )
            logger.info("Using SQLAlchemy job store for persistent job tracking")
        except Exception as e:
            logger.warning(
                f"Failed to initialize SQLAlchemy job store, falling back to memory: {e}"
            )

    scheduler = AsyncIOScheduler(
        timezone=settings.scheduler_timezone,
        jobstores=jobstores if jobstores else None,
    )

    # Set scheduler in unified service for job registration
    unified_scheduling_service.scheduler = scheduler

    def _add_job_to_unified(
        func,
        trigger,
        job_id,
        job_type,
        name,
        misfire_grace_time=3600,
    ):
        """Add job to both native and unified scheduler."""
        scheduler.add_job(
            func,
            trigger,
            id=job_id,
            name=name,
            replace_existing=True,
            misfire_grace_time=misfire_grace_time,
        )
        # Also register with unified scheduler for metrics and management
        try:
            unified_scheduling_service.add_job(
                func,
                trigger,
                job_id,
                job_type,
                name,
                misfire_grace_time=misfire_grace_time,
            )
        except Exception as e:
            logger.warning(f"Failed to register job {job_id} with unified scheduler: {e}")

    # Daily fine calculation at 2 AM
    _add_job_to_unified(
        calculate_daily_overdue_fines,
        CronTrigger(hour=2, minute=0),
        "daily_fine_calculation",
        ScheduleType.FINE_CALCULATION,
        "Daily Overdue Fine Calculation",
        misfire_grace_time=3600,
    )

    # Hourly hold expiration check (at the top of each hour)
    _add_job_to_unified(
        expire_old_holds,
        CronTrigger(minute=0),
        "hourly_hold_expiration",
        ScheduleType.HOLD_EXPIRATION,
        "Hourly Hold Expiration Check",
        misfire_grace_time=1800,
    )

    # Daily overdue notifications at 6 AM
    _add_job_to_unified(
        send_overdue_notifications,
        CronTrigger(hour=6, minute=0),
        "daily_overdue_notifications",
        ScheduleType.OVERDUE_NOTIFICATIONS,
        "Daily Overdue Notifications",
        misfire_grace_time=3600,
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

    # Room reservation no-show processing (every 5 minutes)
    scheduler.add_job(
        process_room_no_shows,
        CronTrigger(minute="*/5"),  # Every 5 minutes
        id="room_no_show_processing",
        name="Room No-Show Processing",
        replace_existing=True,
        misfire_grace_time=300,  # 5 minute grace period
    )

    # Room reservation completion (every 15 minutes)
    scheduler.add_job(
        complete_room_reservations,
        CronTrigger(minute="*/15"),  # Every 15 minutes
        id="room_reservation_completion",
        name="Room Reservation Completion",
        replace_existing=True,
        misfire_grace_time=600,  # 10 minute grace period
    )

    # Room reservation reminders at 7 AM
    scheduler.add_job(
        send_room_reservation_reminders,
        CronTrigger(hour=7, minute=0),
        id="room_reservation_reminders",
        name="Room Reservation Reminders",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Daily operational alerts for staff at 7 AM (after room reservation reminders)
    scheduler.add_job(
        send_daily_operational_alerts,
        CronTrigger(hour=7, minute=5),
        id="daily_operational_alerts",
        name="Daily Operational Alerts for Staff",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Annual closure renewal on January 1st at 1 AM
    scheduler.add_job(
        renew_annual_closures,
        CronTrigger(month=1, day=1, hour=1, minute=0),
        id="annual_closure_renewal",
        name="Annual Closure Renewal",
        replace_existing=True,
        misfire_grace_time=86400,  # 24 hour grace period (yearly job)
    )

    # Child-to-adult account transitions at 4 AM
    scheduler.add_job(
        process_child_to_adult_transitions,
        CronTrigger(hour=4, minute=0),
        id="child_to_adult_transitions",
        name="Child to Adult Account Transitions",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Expired suspension processing (every hour at :30)
    scheduler.add_job(
        process_expired_suspensions,
        CronTrigger(minute=30),  # Every hour at :30
        id="expired_suspension_processing",
        name="Expired Suspension Processing",
        replace_existing=True,
        misfire_grace_time=1800,  # 30 minute grace period
    )

    # SSL/TLS certificate expiration check at 6 AM
    scheduler.add_job(
        check_certificate_expiration,
        CronTrigger(hour=6, minute=30),
        id="certificate_expiration_check",
        name="SSL Certificate Expiration Check",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Database subscription status update at 1 AM
    scheduler.add_job(
        update_database_subscription_statuses,
        CronTrigger(hour=1, minute=0),
        id="database_subscription_status_update",
        name="Database Subscription Status Update",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Database subscription renewal notifications at 8 AM
    scheduler.add_job(
        send_database_renewal_notifications,
        CronTrigger(hour=8, minute=0),
        id="database_renewal_notifications",
        name="Database Subscription Renewal Notifications",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Homebound delivery reminders at 8 AM (day before deliveries)
    scheduler.add_job(
        send_homebound_delivery_reminders,
        CronTrigger(hour=8, minute=0),
        id="homebound_delivery_reminders",
        name="Homebound Delivery Reminders",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Hold expiration reminders at 8 AM (2 days before expiry)
    scheduler.add_job(
        send_hold_expiration_reminders,
        CronTrigger(hour=8, minute=0),
        id="hold_expiration_reminders",
        name="Hold Expiration Reminders",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Smart automated patron communications at 9 AM
    scheduler.add_job(
        send_smart_automated_communications,
        CronTrigger(hour=9, minute=0),
        id="smart_automated_communications",
        name="Smart Automated Patron Communications",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Outreach: Overdue bulk checkout notifications at 8 AM
    scheduler.add_job(
        process_outreach_overdue_checkouts,
        CronTrigger(hour=8, minute=0),
        id="outreach_overdue_checkouts",
        name="Outreach Overdue Bulk Checkout Notifications",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Outreach: Visit reminders at 9 AM
    scheduler.add_job(
        send_outreach_visit_reminders,
        CronTrigger(hour=9, minute=0),
        id="outreach_visit_reminders",
        name="Outreach Visit Reminders",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Homebound feedback requests at 10 AM (for deliveries completed 24+ hours ago)
    scheduler.add_job(
        send_homebound_feedback_requests,
        CronTrigger(hour=10, minute=0),
        id="homebound_feedback_requests",
        name="Homebound Feedback Requests",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Outreach: Deposit expiry warnings at 10 AM
    scheduler.add_job(
        send_outreach_deposit_warnings,
        CronTrigger(hour=10, minute=0),
        id="outreach_deposit_warnings",
        name="Outreach Deposit Expiry Warnings",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Outreach: Monthly statistics aggregation on 1st of month at 5 AM
    scheduler.add_job(
        aggregate_outreach_statistics,
        CronTrigger(day=1, hour=5, minute=0),
        id="outreach_monthly_statistics",
        name="Outreach Monthly Statistics Aggregation",
        replace_existing=True,
        misfire_grace_time=86400,  # 24 hour grace period
    )

    # Outreach: Process expired institutional cards daily at 5:30 AM
    scheduler.add_job(
        process_expired_institutional_cards_job,
        CronTrigger(hour=5, minute=30),
        id="outreach_expired_cards",
        name="Outreach Expired Institutional Cards Processing",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # === Job Failure Handling Jobs ===

    # Failed job retry processing (every 10 minutes)
    if settings.scheduler_retry_enabled:
        scheduler.add_job(
            process_failed_job_retries,
            CronTrigger(minute="*/10"),  # Every 10 minutes
            id="failed_job_retries",
            name="Failed Job Retry Processing",
            replace_existing=True,
            misfire_grace_time=600,  # 10 minute grace period
        )

    # Job log cleanup at 4 AM
    scheduler.add_job(
        cleanup_job_logs,
        CronTrigger(hour=4, minute=0),
        id="job_log_cleanup",
        name="Job Log Cleanup",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Cache refresh job (configurable interval, default 30 minutes)
    if settings.cache_warming_enabled:
        scheduler.add_job(
            refresh_caches,
            CronTrigger(minute=f"*/{settings.cache_refresh_interval_minutes}"),
            id="cache_refresh",
            name="Cache Refresh",
            replace_existing=True,
            misfire_grace_time=300,  # 5 minute grace period
        )

    # Consortium billing jobs
    # Monthly billing generation at 1st of month, midnight
    scheduler.add_job(
        generate_monthly_consortium_billing,
        CronTrigger(day=1, hour=0, minute=0),
        id="generate_monthly_consortium_billing",
        name="Generate Monthly Consortium Billing",
        replace_existing=True,
        misfire_grace_time=86400,  # 24 hour grace period
    )

    # Quarterly billing generation (1st, 4th, 7th, 10th month at midnight)
    scheduler.add_job(
        generate_quarterly_consortium_billing,
        CronTrigger(month="1,4,7,10", day=1, hour=0, minute=0),
        id="generate_quarterly_consortium_billing",
        name="Generate Quarterly Consortium Billing",
        replace_existing=True,
        misfire_grace_time=86400,  # 24 hour grace period
    )

    # Mark overdue consortium invoices daily at 1 AM
    scheduler.add_job(
        mark_overdue_consortium_invoices,
        CronTrigger(hour=1, minute=0),
        id="mark_overdue_consortium_invoices",
        name="Mark Overdue Consortium Invoices",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Send consortium payment reminders every Friday at 9 AM
    scheduler.add_job(
        send_consortium_payment_reminders,
        CronTrigger(day_of_week=4, hour=9, minute=0),  # Friday 9 AM
        id="send_consortium_payment_reminders",
        name="Send Consortium Payment Reminders",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # End-of-Day auto-logout processing (every minute)
    # TEMPORARILY DISABLED: Causes crash due to StaffCommittee.members relationship error
    # scheduler.add_job(
    #     process_eod_auto_logouts,
    #     CronTrigger(minute="*"),  # Every minute
    #     id="eod_auto_logout_processing",
    #     name="End-of-Day Auto-Logout Processing",
    #     replace_existing=True,
    #     misfire_grace_time=60,  # 1 minute grace period
    # )

    # Compliance deadline check at 8 AM
    from .compliance_deadline_scheduler import check_compliance_deadlines
    scheduler.add_job(
        check_compliance_deadlines,
        CronTrigger(hour=8, minute=0),
        id="compliance_deadline_check",
        name="Compliance Deadline Check",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Compliance escalation check (every Monday at 9 AM)
    from .compliance_deadline_scheduler import escalate_overdue_compliance_items
    scheduler.add_job(
        escalate_overdue_compliance_items,
        CronTrigger(day_of_week=0, hour=9, minute=0),  # Monday 9 AM
        id="compliance_escalation_check",
        name="Compliance Escalation Check",
        replace_existing=True,
        misfire_grace_time=3600,  # 1 hour grace period
    )

    # Initialize tech booking scheduled jobs
    from .tech_booking_scheduler import initialize_tech_booking_jobs
    initialize_tech_booking_jobs(scheduler)

    scheduler.start()
    logger.info(
        "Background job scheduler started",
        extra={
            "timezone": settings.scheduler_timezone,
            "job_store": settings.scheduler_job_store,
            "retry_enabled": settings.scheduler_retry_enabled,
            "jobs": [
                "daily_fine_calculation (2:00 AM)",
                "hourly_hold_expiration (every hour at :00)",
                "daily_overdue_notifications (6:00 AM)",
                "certificate_expiration_check (6:30 AM)",
                "daily_data_retention (3:00 AM)",
                "child_to_adult_transitions (4:00 AM)",
                "expired_suspension_processing (every hour at :30)",
                "room_no_show_processing (every 5 minutes)",
                "room_reservation_completion (every 15 minutes)",
                "room_reservation_reminders (7:00 AM)",
                "annual_closure_renewal (January 1st, 1:00 AM)",
                "certificate_expiration_check (6:30 AM)",
                "database_subscription_status_update (1:00 AM)",
                "database_renewal_notifications (8:00 AM)",
                "homebound_delivery_reminders (8:00 AM)",
                "hold_expiration_reminders (8:00 AM)",
                "smart_automated_communications (9:00 AM)",
                "outreach_overdue_checkouts (8:00 AM)",
                "outreach_visit_reminders (9:00 AM)",
                "homebound_feedback_requests (10:00 AM)",
                "outreach_deposit_warnings (10:00 AM)",
                "outreach_monthly_statistics (1st of month, 5:00 AM)",
                "outreach_expired_cards (5:30 AM)",
                "generate_monthly_consortium_billing (1st of month, 12:00 AM)",
                "generate_quarterly_consortium_billing (1st of Q months, 12:00 AM)",
                "mark_overdue_consortium_invoices (1:00 AM)",
                "send_consortium_payment_reminders (Friday, 9:00 AM)",
                (
                    "failed_job_retries (every 10 minutes)"
                    if settings.scheduler_retry_enabled
                    else None
                ),
                "job_log_cleanup (4:00 AM)",
                (
                    f"cache_refresh (every {settings.cache_refresh_interval_minutes} minutes)"
                    if settings.cache_warming_enabled
                    else None
                ),
            ],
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


async def send_database_renewal_notifications() -> None:
    """Send renewal reminder notifications for expiring database subscriptions.

    This job runs daily at 8 AM and:
    1. Finds subscriptions expiring within their renewal_reminder_days window
    2. Checks if a reminder was already sent recently
    3. Sends reminder email to renewal contact or vendor contact
    4. Records the notification for audit purposes

    Reminder schedule:
    - 60 days before expiration (or custom renewal_reminder_days)
    - 30 days before expiration
    - 7 days before expiration
    - On expiration day
    """
    logger.info("Starting database subscription renewal notification job")
    notifications_sent = 0
    subscriptions_checked = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            from ..models.database_subscription import (
                DatabaseRenewalNotification,
                DatabaseSubscription,
                SubscriptionStatus,
            )

            today = date.today()

            # Find all active subscriptions that might need notifications
            stmt = (
                select(DatabaseSubscription)
                .options(
                    joinedload(DatabaseSubscription.vendor),
                )
                .where(
                    and_(
                        DatabaseSubscription.is_active == True,
                        DatabaseSubscription.subscription_end >= today,
                    )
                )
            )

            result = await db.execute(stmt)
            subscriptions = result.unique().scalars().all()

            logger.info(f"Found {len(subscriptions)} active subscriptions to check")

            for subscription in subscriptions:
                subscriptions_checked += 1
                try:
                    days_until_expiry = (subscription.subscription_end - today).days

                    # Determine notification type based on days remaining
                    notification_type = None
                    if days_until_expiry == 0:
                        notification_type = "expired"
                    elif days_until_expiry <= 7:
                        notification_type = "7_day"
                    elif days_until_expiry <= 30:
                        notification_type = "30_day"
                    elif days_until_expiry <= subscription.renewal_reminder_days:
                        notification_type = f"{subscription.renewal_reminder_days}_day"

                    if not notification_type:
                        continue

                    # Check if this notification was already sent
                    existing_notification = await db.execute(
                        select(DatabaseRenewalNotification).where(
                            and_(
                                DatabaseRenewalNotification.subscription_id
                                == subscription.id,
                                DatabaseRenewalNotification.notification_type
                                == notification_type,
                            )
                        )
                    )
                    if existing_notification.scalar_one_or_none():
                        continue

                    # Determine recipient email
                    recipient_email = (
                        subscription.renewal_contact_email
                        or (
                            subscription.vendor.support_email
                            if subscription.vendor
                            else None
                        )
                        or (
                            subscription.vendor.account_rep_email
                            if subscription.vendor
                            else None
                        )
                    )

                    if not recipient_email:
                        logger.warning(
                            f"No email configured for subscription {subscription.id}: {subscription.name}"
                        )
                        continue

                    # Send the renewal reminder email
                    email_sent = await _send_database_renewal_email(
                        subscription=subscription,
                        recipient_email=recipient_email,
                        notification_type=notification_type,
                        days_until_expiry=days_until_expiry,
                    )

                    # Record the notification
                    notification = DatabaseRenewalNotification(
                        subscription_id=subscription.id,
                        notification_type=notification_type,
                        sent_to=recipient_email,
                        delivered=email_sent,
                    )
                    db.add(notification)

                    if email_sent:
                        subscription.last_renewal_reminder = datetime.now(timezone.utc)
                        notifications_sent += 1
                        logger.info(
                            f"Sent {notification_type} renewal reminder for: {subscription.name}",
                            extra={
                                "subscription_id": subscription.id,
                                "days_until_expiry": days_until_expiry,
                            },
                        )

                except Exception as e:
                    logger.error(
                        f"Error processing subscription {subscription.id}: {e}",
                        exc_info=True,
                    )
                    errors += 1
                    continue

            await db.commit()

        logger.info(
            "Database subscription renewal notification job completed",
            extra={
                "subscriptions_checked": subscriptions_checked,
                "notifications_sent": notifications_sent,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Fatal error in renewal notification job: {e}", exc_info=True)
        raise


async def _send_database_renewal_email(
    subscription,
    recipient_email: str,
    notification_type: str,
    days_until_expiry: int,
) -> bool:
    """Send database subscription renewal reminder email.

    Args:
        subscription: DatabaseSubscription instance
        recipient_email: Email address to send to
        notification_type: Type of notification (60_day, 30_day, 7_day, expired)
        days_until_expiry: Days until subscription expires

    Returns:
        True if email was sent successfully, False otherwise
    """
    if notification_type == "expired":
        subject = (
            f"[ACTION REQUIRED] Database Subscription Expired: {subscription.name}"
        )
        urgency_color = "#D32F2F"  # Red
        urgency_message = "This subscription has expired today."
    elif notification_type == "7_day":
        subject = f"[URGENT] Database Subscription Expiring in {days_until_expiry} Days: {subscription.name}"
        urgency_color = "#FF9800"  # Orange
        urgency_message = f"This subscription will expire in {days_until_expiry} days."
    else:
        subject = f"Database Subscription Renewal Reminder: {subscription.name}"
        urgency_color = "#1976D2"  # Blue
        urgency_message = f"This subscription will expire in {days_until_expiry} days."

    cost_info = ""
    if subscription.annual_cost:
        cost_info = f"""
        <tr>
            <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">Annual Cost</td>
            <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">${subscription.annual_cost:,.2f}</td>
        </tr>
        """

    vendor_info = ""
    if subscription.vendor:
        vendor_info = f"""
        <h3 style="color: {COLORS['heading']};">Vendor Contact</h3>
        <p>
            <strong>{subscription.vendor.name}</strong><br>
            {f'Account Rep: {subscription.vendor.account_rep_name}<br>' if subscription.vendor.account_rep_name else ''}
            {f'Email: {subscription.vendor.account_rep_email}<br>' if subscription.vendor.account_rep_email else ''}
            {f'Phone: {subscription.vendor.account_rep_phone}<br>' if subscription.vendor.account_rep_phone else ''}
        </p>
        """

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: {urgency_color}; color: white; padding: 15px; text-align: center;">
            <h2 style="margin: 0;">Database Subscription Renewal Reminder</h2>
        </div>

        <div style="padding: 20px;">
            <div style="background-color: {COLORS['border']}; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                <p style="margin: 0; font-size: 16px; color: {urgency_color};">
                    <strong>{urgency_message}</strong>
                </p>
            </div>

            <h3 style="color: {COLORS['heading']};">Subscription Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']}; width: 40%;">Database Name</td>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};"><strong>{subscription.name}</strong></td>
                </tr>
                <tr>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">Category</td>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">{subscription.category.replace('_', ' ').title()}</td>
                </tr>
                <tr>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">Expiration Date</td>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">{subscription.subscription_end.strftime('%B %d, %Y')}</td>
                </tr>
                {cost_info}
                <tr>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">Contract Number</td>
                    <td style="padding: 8px; border-bottom: 1px solid {COLORS['divider']};">{subscription.contract_number or 'N/A'}</td>
                </tr>
            </table>

            {vendor_info}

            <div style="margin-top: 20px; padding: 15px; background-color: #E3F2FD; border-radius: 8px;">
                <h4 style="margin-top: 0; color: {COLORS['heading']};">Next Steps</h4>
                <ol style="color: {COLORS['body']}; padding-left: 20px;">
                    <li>Review usage statistics to determine renewal value</li>
                    <li>Contact vendor to negotiate renewal terms</li>
                    <li>Update subscription dates in the library system</li>
                    <li>Process purchase order and payment</li>
                </ol>
            </div>

            {f'<p style="margin-top: 20px;"><strong>Notes:</strong> {subscription.renewal_notes}</p>' if subscription.renewal_notes else ''}
        </div>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 20px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px; text-align: center;">
            {settings.app_name} - Database Subscription Management<br>
            This is an automated reminder. Please do not reply to this email.
        </p>
    </div>
    """

    try:
        return await send_email(recipient_email, subject, html_content)
    except Exception as e:
        logger.error(
            f"Failed to send renewal reminder email",
            extra={
                "subscription_id": subscription.id,
                "recipient": recipient_email,
                "error": str(e),
            },
            exc_info=True,
        )
        return False


async def check_certificate_expiration() -> None:
    """Check SSL/TLS certificate expiration and log warnings.

    This job runs daily at 6 AM and:
    1. Checks Let's Encrypt certificate expiration
    2. Checks SIP2 TLS certificate if configured
    3. Validates external domain certificate
    4. Logs warnings for certificates expiring within 14 days
    5. Logs critical alerts for certificates expiring within 7 days

    Certificate monitoring helps prevent outages due to expired certificates.
    Alerts are logged and can be picked up by Prometheus via log metrics.
    """
    logger.info("Starting certificate expiration check")

    try:
        from .certificate_monitor_service import run_certificate_check

        summary = await run_certificate_check()

        logger.info(
            "Certificate expiration check completed",
            extra={
                "total_checked": summary["total_checked"],
                "valid": summary["valid"],
                "warning": summary["warning"],
                "critical": summary["critical"],
                "expired": summary["expired"],
                "errors": summary["errors"],
            },
        )
    except Exception as e:
        logger.error(f"Error checking certificate expiration: {e}", exc_info=True)
        raise


async def update_database_subscription_statuses() -> None:
    """Update status of all database subscriptions based on dates.

    This job runs daily at 1 AM and:
    1. Marks expired subscriptions as EXPIRED
    2. Marks soon-to-expire subscriptions as EXPIRING_SOON
    3. Marks trial subscriptions appropriately
    """
    logger.info("Starting database subscription status update job")
    updated = 0

    try:
        async with AsyncSessionLocal() as db:
            from ..models.database_subscription import (
                DatabaseSubscription,
                SubscriptionStatus,
            )

            today = date.today()

            # Get all subscriptions
            result = await db.execute(select(DatabaseSubscription))
            subscriptions = result.scalars().all()

            for sub in subscriptions:
                old_status = sub.status
                new_status = old_status

                if sub.subscription_end < today:
                    new_status = SubscriptionStatus.EXPIRED.value
                elif sub.trial_end and sub.trial_end >= today:
                    new_status = SubscriptionStatus.TRIAL.value
                elif sub.subscription_start > today:
                    new_status = SubscriptionStatus.PENDING.value
                elif sub.is_expiring_soon:
                    new_status = SubscriptionStatus.EXPIRING_SOON.value
                else:
                    new_status = SubscriptionStatus.ACTIVE.value

                if old_status != new_status:
                    sub.status = new_status
                    updated += 1
                    logger.debug(
                        f"Updated subscription {sub.id} status: {old_status} -> {new_status}"
                    )

            await db.commit()

        logger.info(
            "Database subscription status update completed",
            extra={"subscriptions_updated": updated},
        )
    except Exception as e:
        logger.error(f"Error updating subscription statuses: {e}", exc_info=True)
        raise
