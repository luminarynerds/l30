"""Staff patron account module."""
import logging
import secrets
import string
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.frontend_routes import routes
from ....core.shortcuts import get_or_404
from ....core.email import send_email, COLORS
from ....core.rate_limit import limiter
from ....core.security import hash_password, hash_reset_token
from ....models.audit_log import AuditAction, AuditLog
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.favorite import Favorite
from ....models.fine import Fine, FineStatus
from ....models.notification import NotificationPreferences
from ....models.patron_merge_audit import PatronMergeAudit
from ....models.reading_list import ReadingList, ListItem
from ....models.user import User, UserRole, PasswordHistory, PatronStatus
from ....schemas.user import UserResponse
from ...dependencies import require_staff, require_admin
from .patrons_account_helpers import check_staff_access_permission
from .patrons_account_schemas import (
    AccountSettingsResponse, AccountSettingsUpdate,
    CardPrintHistory, CardPrintedRequest, CardPrintedResponse,
    DeceasedPatronResponse, DuplicatePatron, DuplicateSearchResponse,
    EstateOutstandingItemsResponse, LibraryCardData,
    MarkDeceasedRequest, MergeHistoryResponse, MergePreview, MergeRequest, MergeResponse,
    PasswordResetRequest, PasswordResetResponse,
    PatronMergeAuditLogResponse, StaffAccessConsentResponse,
)

settings = get_settings()
logger = logging.getLogger(__name__)


router = APIRouter()

# =============================================================================


@router.get("/{patron_id}/settings", response_model=AccountSettingsResponse)
async def get_patron_account_settings(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get account settings for a patron."""
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get notification preferences
    prefs_result = await db.execute(
        select(NotificationPreferences).where(NotificationPreferences.user_id == patron_id)
    )
    prefs = prefs_result.scalar_one_or_none()

    # Count saved searches and reading lists
    # These would come from their respective models
    saved_searches_count = 0
    reading_lists_count = 0

    return AccountSettingsResponse(
        patron_id=patron_id,
        notification_email=prefs.email_enabled if prefs else True,
        notification_sms=prefs.sms_enabled if prefs else False,
        notification_hold_ready=prefs.hold_ready_enabled if prefs else True,
        notification_due_reminder=prefs.due_reminder_enabled if prefs else True,
        notification_overdue=prefs.overdue_enabled if prefs else True,
        checkout_limit=25,  # Would come from patron settings or default
        hold_limit=10,
        saved_searches_count=saved_searches_count,
        reading_lists_count=reading_lists_count,
    )


@router.put("/{patron_id}/settings", response_model=AccountSettingsResponse)
@limiter.limit("30/minute")
async def update_patron_account_settings(
    request: Request,
    patron_id: int,
    settings_update: AccountSettingsUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update account settings for a patron on their behalf."""
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get or create notification preferences
    prefs_result = await db.execute(
        select(NotificationPreferences).where(NotificationPreferences.user_id == patron_id)
    )
    prefs = prefs_result.scalar_one_or_none()

    if not prefs:
        prefs = NotificationPreferences(user_id=patron_id)
        db.add(prefs)

    # Update notification preferences
    if settings_update.notification_email is not None:
        prefs.email_enabled = settings_update.notification_email
    if settings_update.notification_sms is not None:
        prefs.sms_enabled = settings_update.notification_sms
    if settings_update.notification_hold_ready is not None:
        prefs.hold_ready_enabled = settings_update.notification_hold_ready
    if settings_update.notification_due_reminder is not None:
        prefs.due_reminder_enabled = settings_update.notification_due_reminder
    if settings_update.notification_overdue is not None:
        prefs.overdue_enabled = settings_update.notification_overdue

    await db.commit()

    logger.info(
        f"Account settings updated for patron {patron_id} by staff {staff_user.id}",
        extra={"patron_id": patron_id, "staff_id": staff_user.id}
    )

    return await get_patron_account_settings(patron_id, staff_user, db)


