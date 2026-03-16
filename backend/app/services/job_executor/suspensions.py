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


