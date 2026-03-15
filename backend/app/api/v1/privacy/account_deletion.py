"""GDPR Article 17 - Right to erasure (patron account deletion)."""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from sqlalchemy import and_, delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.email import (
    send_deletion_cancelled_email,
    send_deletion_complete_email,
    send_deletion_request_email,
)
from ....core.security import verify_password
from ....models.audit_log import AuditAction, AuditLog
from ....models.circulation import Checkout, Hold
from ....models.event_registration import EventRegistration
from ....models.favorite import Favorite
from ....models.fine import Fine
from ....models.reading import ReadingLog, ReadingStats
from ....models.reading_list import ReadingList
from ....models.user import DeletedEmail, PasswordHistory, RefreshToken, User
from ..auth import get_current_user
from .common import (
    AccountDeletionRequest,
    DeletionEligibilityResponse,
    DeletionRequestResponse,
    DELETION_GRACE_PERIOD_DAYS,
    check_deletion_eligibility,
    create_audit_log,
    record_deleted_email,
)

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/account/deletion-eligibility", response_model=DeletionEligibilityResponse)
async def check_my_deletion_eligibility(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if the current user is eligible for account deletion.

    Returns information about any blockers (unpaid fines, active checkouts, etc.)
    """
    return await check_deletion_eligibility(db, current_user)


@router.get("/account", response_model=DeletionEligibilityResponse)
async def get_account_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check current account status and deletion eligibility.

    Returns information about account deletion status and any blockers.
    """
    return await check_deletion_eligibility(db, current_user)


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_account(
    request: Request,
    deletion_request: AccountDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Permanently delete account and all personal data (GDPR Article 17 - Immediate).

    This action is IRREVERSIBLE. All personal data will be deleted or anonymized.

    Requires:
    - confirmation field must be exactly "DELETE"
    - Current password for verification

    Data handling:
    - DELETED: Personal info, reading history, preferences, holds, favorites, lists
    - ANONYMIZED: Checkout history, financial records (legal requirement)
    """
    # Verify confirmation
    if deletion_request.confirmation != "DELETE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Confirmation must be exactly 'DELETE'"
        )

    # Verify password (identity verification)
    if not verify_password(deletion_request.password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid password")

    # Check eligibility
    eligibility = await check_deletion_eligibility(db, current_user)
    if not eligibility.eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete account: {'; '.join(eligibility.blockers)}"
        )

    # Store email info before deletion for notification and blocking
    user_email = current_user.email
    user_first_name = current_user.first_name

    # Record email for 90-day re-registration block
    await record_deleted_email(
        db=db,
        email=user_email,
        deletion_type="self_service",
    )

    # Create anonymized audit log BEFORE deleting user
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DELETION_COMPLETED,
        target_user_id=None,  # Anonymized - don't reference deleted user
        details={
            "deletion_type": "immediate_self_service",
            "user_role": current_user.role.value,
            "account_age_days": (datetime.now(timezone.utc) - current_user.created_at).days if current_user.created_at else None,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    # Perform deletion
    await _perform_user_deletion(db, current_user.id)

    await db.commit()

    # Send confirmation email (after commit, best effort)
    try:
        await send_deletion_complete_email(user_email, user_first_name)
    except Exception as e:
        logger.warning(f"Failed to send deletion confirmation email: {e}")

    return {
        "message": "Account permanently deleted",
        "deleted_at": datetime.now(timezone.utc).isoformat(),
        "email_blocked_until": (datetime.now(timezone.utc) + timedelta(days=EMAIL_BLOCK_PERIOD_DAYS)).isoformat(),
    }


@router.get("/account/request-deletion", response_model=DeletionEligibilityResponse)
async def check_deletion_request_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if account deletion can be requested.

    Returns eligibility status and any blockers preventing deletion.
    """
    return await check_deletion_eligibility(db, current_user)


@router.post("/account/request-deletion", response_model=DeletionRequestResponse)
async def request_account_deletion(
    request: Request,
    deletion_request: AccountDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Request account deletion with a 30-day grace period (soft delete).

    Workflow:
    1. User requests deletion (this endpoint)
    2. System verifies identity (password)
    3. System checks for blockers (fines, checkouts, children)
    4. Account is scheduled for deletion in 30 days
    5. User receives confirmation email
    6. User can cancel within 30 days
    7. After 30 days, account is permanently deleted

    This is the recommended deletion flow as it allows for recovery.
    """
    # Verify confirmation
    if deletion_request.confirmation != "DELETE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Confirmation must be exactly 'DELETE'"
        )

    # Verify password (identity verification)
    if not verify_password(deletion_request.password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid password")

    # Check if deletion already requested
    if current_user.deletion_requested_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Deletion already scheduled for {current_user.deletion_scheduled_for.isoformat()}"
        )

    # Check eligibility
    eligibility = await check_deletion_eligibility(db, current_user)
    if not eligibility.eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete account: {'; '.join(eligibility.blockers)}"
        )

    # Schedule deletion for 30 days from now
    now = datetime.now(timezone.utc)
    deletion_date = now + timedelta(days=DELETION_GRACE_PERIOD_DAYS)

    current_user.deletion_requested_at = now
    current_user.deletion_scheduled_for = deletion_date

    # Create audit log
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DELETION_REQUESTED,
        target_user_id=current_user.id,
        details={
            "deletion_type": "scheduled_self_service",
            "scheduled_for": deletion_date.isoformat(),
            "grace_period_days": DELETION_GRACE_PERIOD_DAYS,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()

    # Send confirmation email
    try:
        cancel_url = routes.url(settings.frontend_url, routes.account_settings)
        await send_deletion_request_email(
            to_email=current_user.email,
            first_name=current_user.first_name,
            deletion_date=deletion_date.strftime("%B %d, %Y"),
            cancel_url=cancel_url,
        )
    except Exception as e:
        logger.warning(f"Failed to send deletion request email: {e}")

    return DeletionRequestResponse(
        message="Account deletion scheduled",
        deletion_scheduled_for=deletion_date.isoformat(),
        can_cancel_until=deletion_date.isoformat(),
        data_export_available=True,
    )


@router.get("/account/cancel-deletion", response_model=DeletionEligibilityResponse)
async def check_deletion_cancellation_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if a scheduled deletion can be cancelled.

    Returns account status including whether deletion is currently pending.
    """
    return await check_deletion_eligibility(db, current_user)


@router.post("/account/cancel-deletion")
async def cancel_account_deletion(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a scheduled account deletion."""
    if not current_user.deletion_requested_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No deletion request pending")

    # Create audit log
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DELETION_CANCELLED,
        target_user_id=current_user.id,
        details={
            "originally_scheduled_for": current_user.deletion_scheduled_for.isoformat() if current_user.deletion_scheduled_for else None,
            "days_before_deletion": (current_user.deletion_scheduled_for - datetime.now(timezone.utc)).days if current_user.deletion_scheduled_for else None,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    current_user.deletion_requested_at = None
    current_user.deletion_scheduled_for = None
    await db.commit()

    # Send cancellation email
    try:
        await send_deletion_cancelled_email(
            to_email=current_user.email,
            first_name=current_user.first_name,
        )
    except Exception as e:
        logger.warning(f"Failed to send deletion cancellation email: {e}")

    return {"message": "Account deletion cancelled"}




async def _perform_user_deletion(db: AsyncSession, user_id: int) -> None:
    """
    Perform soft-deletion and anonymization of user data.

    HARD-DELETED (completely removed):
    - Refresh tokens and password history (session tokens, no personal data)
    - Favorites (user preference records)
    - Reading lists (user-created lists)
    - Reading logs (activity records)
    - Reading stats (gamification data)

    SOFT-DELETED (marked cancelled, preserve records):
    - Holds (cancel active holds, keep record for audit trail)

    ANONYMIZED (user_id or email set to NULL/anonymous):
    - Checkout history (user_id set to NULL, keep for library statistics)
    - Fine records (user_id set to NULL, legal/financial requirement)
    - Event registrations (patron_email anonymized as "deleted-[hash]@anonymous.local", keep for audit)
    - Audit logs (user references set to NULL, keep for compliance)

    SOFT-DELETED (user record deactivated, not destroyed):
    - User record (email/PII cleared, password invalidated, account disabled)
    """
    now = datetime.now(timezone.utc)

    # 1. Delete refresh tokens and password history (these are session tokens, safe to hard-delete)
    await db.execute(delete(RefreshToken).where(RefreshToken.user_id == user_id))
    await db.execute(delete(PasswordHistory).where(PasswordHistory.user_id == user_id))

    # 2. Hard-delete Favorites (user preference records - completely remove)
    await db.execute(delete(Favorite).where(Favorite.user_id == user_id))

    # 3. Hard-delete ReadingLists (user-created lists - completely remove)
    # Note: ListItem records are deleted via cascade due to ForeignKey ondelete="CASCADE"
    await db.execute(delete(ReadingList).where(ReadingList.user_id == user_id))

    # 4. Hard-delete ReadingLogs (activity records - completely remove)
    await db.execute(delete(ReadingLog).where(ReadingLog.user_id == user_id))

    # 5. Hard-delete ReadingStats (gamification data - completely remove)
    await db.execute(delete(ReadingStats).where(ReadingStats.user_id == user_id))

    # 6. Cancel active holds (soft-delete: mark as cancelled, preserve records for audit)
    await db.execute(
        update(Hold)
        .where(Hold.user_id == user_id)
        .values(status="cancelled")
    )

    # 7. Anonymize checkout history (keep for library statistics)
    await db.execute(
        update(Checkout)
        .where(Checkout.user_id == user_id)
        .values(user_id=None)
    )

    # 8. Anonymize fine records (keep for financial/legal records)
    await db.execute(
        update(Fine)
        .where(Fine.user_id == user_id)
        .values(user_id=None)
    )

    # 9. Anonymize event registrations (replace patron_email with anonymized value)
    # Use a hash of the user_id to create a unique but anonymous email address
    anonymous_email = f"deleted-{hashlib.sha256(str(user_id).encode()).hexdigest()[:16]}@anonymous.local"
    await db.execute(
        update(EventRegistration)
        .where(EventRegistration.patron_email.in_(
            select(User.email).where(User.id == user_id)
        ))
        .values(patron_email=anonymous_email)
    )

    # 10. Anonymize audit logs (keep the log but remove user references)
    await db.execute(
        update(AuditLog)
        .where(AuditLog.target_user_id == user_id)
        .values(target_user_id=None)
    )
    await db.execute(
        update(AuditLog)
        .where(AuditLog.admin_id == user_id)
        .values(admin_id=None)
    )

    # 11. Anonymize consent records, data sharing logs, and correction logs
    # (keep the records for compliance but remove user link)
    await db.execute(
        update(ConsentRecord)
        .where(ConsentRecord.user_id == user_id)
        .values(user_id=None)
    )
    await db.execute(
        update(DataSharingLog)
        .where(DataSharingLog.user_id == user_id)
        .values(user_id=None)
    )
    await db.execute(
        update(DataCorrectionLog)
        .where(DataCorrectionLog.user_id == user_id)
        .values(user_id=None)
    )

    # 12. Soft-delete the user record: clear PII but keep the row for referential integrity
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user:
        # Anonymize PII
        user.email = f"deleted-{user_id}@deleted.local"
        user.first_name = "Deleted"
        user.last_name = "User"

        # Invalidate password with a random hash (not a plain string)
        # Use secrets.token_urlsafe() to create a cryptographically secure random token
        # This hash will never match any legitimate password attempt
        user.password_hash = secrets.token_urlsafe(32)

        # Deactivate account
        user.is_active = False

        # Record the deletion request timestamp (correct column name: deletion_requested_at)
        user.deletion_requested_at = now


