# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Job scheduler management and initialization.

This module handles the core scheduler lifecycle:
- Initialization with job registration
- Shutdown
- Configuration management
"""

from datetime import date, datetime, timezone
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import and_, select
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal, engine
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from .job_executor import (
    calculate_daily_overdue_fines,
    expire_old_holds,
    send_overdue_notifications,
    run_data_retention_jobs,
    process_room_no_shows,
    complete_room_reservations,
    send_room_reservation_reminders,
    renew_annual_closures,
    process_expired_suspensions,
    send_home_delivery_reminders,
    send_home_delivery_feedback_requests,
    send_hold_expiration_reminders,
    process_child_to_adult_transitions,
    process_outreach_overdue_checkouts,
    send_outreach_visit_reminders,
    send_outreach_deposit_warnings,
    aggregate_outreach_statistics,
    process_expired_institutional_cards_job,
    refresh_caches,
    send_database_renewal_notifications,
    check_certificate_expiration,
    update_database_subscription_statuses,
)
from .job_retry_handler import (
    process_failed_job_retries,
    cleanup_job_logs,
)

settings = get_settings()
logger = get_logger(__name__)

scheduler: Optional[AsyncIOScheduler] = None


def init_scheduler() -> None:
    """Initialize and start the background job scheduler.

    Supports two job store modes:
    - memory: Default, jobs lost on restart (suitable for development)
    - sqlalchemy: Persistent storage, survives restarts (recommended for production)

    Configure via SCHEDULER_JOB_STORE environment variable.
    """
    global scheduler

    if not settings.scheduler_enabled:
        logger.info("Scheduler is disabled via configuration")
        return

    # Configure job stores based on settings
    jobstores = {}
    if settings.scheduler_job_store == "sqlalchemy" and engine is not None:
        try:
            from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
            # Use synchronous URL for APScheduler job store
            # APScheduler's SQLAlchemyJobStore doesn't support async
            sync_url = settings.database_url.replace(
                "postgresql+asyncpg://", "postgresql://"
            ).replace(
                "sqlite+aiosqlite://", "sqlite://"
            )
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

    # Daily overdue notifications at 6 AM (skip if no email provider)
    _has_email = bool(settings.resend_api_key or settings.sendgrid_api_key)
    if _has_email:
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

    # HomeDelivery delivery reminders at 8 AM (day before deliveries)
    scheduler.add_job(
        send_home_delivery_reminders,
        CronTrigger(hour=8, minute=0),
        id="home_delivery_reminders",
        name="HomeDelivery Delivery Reminders",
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

    # HomeDelivery feedback requests at 10 AM (for deliveries completed 24+ hours ago)
    scheduler.add_job(
        send_home_delivery_feedback_requests,
        CronTrigger(hour=10, minute=0),
        id="home_delivery_feedback_requests",
        name="HomeDelivery Feedback Requests",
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
                "home_delivery_reminders (8:00 AM)",
                "hold_expiration_reminders (8:00 AM)",
                "outreach_overdue_checkouts (8:00 AM)",
                "outreach_visit_reminders (9:00 AM)",
                "home_delivery_feedback_requests (10:00 AM)",
                "outreach_deposit_warnings (10:00 AM)",
                "outreach_monthly_statistics (1st of month, 5:00 AM)",
                "outreach_expired_cards (5:30 AM)",
                "failed_job_retries (every 10 minutes)" if settings.scheduler_retry_enabled else None,
                "job_log_cleanup (4:00 AM)",
                f"cache_refresh (every {settings.cache_refresh_interval_minutes} minutes)" if settings.cache_warming_enabled else None,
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
                        select(DatabaseRenewalNotification)
                        .where(
                            and_(
                                DatabaseRenewalNotification.subscription_id == subscription.id,
                                DatabaseRenewalNotification.notification_type == notification_type,
                            )
                        )
                    )
                    if existing_notification.scalar_one_or_none():
                        continue

                    # Determine recipient email
                    recipient_email = (
                        subscription.renewal_contact_email
                        or (subscription.vendor.support_email if subscription.vendor else None)
                        or (subscription.vendor.account_rep_email if subscription.vendor else None)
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
                            extra={"subscription_id": subscription.id, "days_until_expiry": days_until_expiry},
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
        subject = f"[ACTION REQUIRED] Database Subscription Expired: {subscription.name}"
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
            "Failed to send renewal reminder email",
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
