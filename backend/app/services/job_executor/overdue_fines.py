"""Job execution functions for scheduled background tasks.

This module contains all the async job functions that are registered with
the scheduler. Each function handles a specific background task like:
- Fine calculations
- Hold expiration
- Notifications
- Room reservations
- Outreach services
- Database subscriptions
- Cache warming
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.frontend_routes import routes
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.audit_log import AuditAction, AuditLog
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.job_failure import JobSeverity
from ..models.multi_branch import BranchClosure, SystemSettings
from ..models.notification import NotificationPreferences, NotificationType
from ..models.permission import RoleSettings
from ..models.sms import SMSNotificationType
from ..models.room import Room, RoomReservation, ReservationStatus
from ..models.user import User, UserRole
from .job_failure_service import JobExecutionContext, process_retry_queue, cleanup_old_job_logs
from .schedule_utils import get_overdue_fine_per_day

settings = get_settings()
logger = get_logger(__name__)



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
                        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
                        Checkout.returned_at.is_(None),
                    )
                )
                .with_for_update(skip_locked=True)
            )

            result = await db.execute(stmt)
            overdue_checkouts = result.unique().scalars().all()

            logger.info(
                f"Found {len(overdue_checkouts)} overdue checkouts to process"
            )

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
                            "due_date": checkout.due_date.isoformat() if checkout.due_date else None,
                        },
                    )
                    continue

            await db.commit()

            # Add custom metrics
            ctx.add_metric("fines_created", fines_created)
            ctx.add_metric("fines_updated", fines_updated)
            ctx.add_metric("checkouts_marked_overdue", checkouts_marked_overdue)


