"""Staff-initiated patron deletion endpoints."""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import and_, delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.email import (
    send_deletion_complete_email,
    send_staff_deletion_notification_email,
)
from ....models.audit_log import AuditAction, AuditLog
from ....models.circulation import Checkout, Hold
from ....models.event_registration import EventRegistration
from ....models.favorite import Favorite
from ....models.fine import Fine
from ....models.reading import ReadingLog, ReadingStats
from ....models.reading_list import ReadingList
from ....models.user import DeletedEmail, PasswordHistory, RefreshToken, User, UserRole
from ....models.privacy_ledger import DataSharingLog, DataSharingPurpose
from ..auth import get_current_user
from .common import (
    DeletionEligibilityResponse,
    StaffDeletionRequest,
    DELETION_GRACE_PERIOD_DAYS,
    check_deletion_eligibility,
    create_audit_log,
    record_deleted_email,
)

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/staff/initiate-deletion")
@router.post("/staff/initiate-deletion")
async def staff_initiate_deletion(
    request: Request,
    deletion_request: StaffDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff-initiated account deletion for in-person GDPR requests.

    This endpoint allows staff to process deletion requests made in person.
    Staff must confirm that patron identity has been verified.

    Requires STAFF, ADMIN, or SUPER_ADMIN role.
    """
    # Check staff permissions
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )

    # Require identity verification confirmation
    if not deletion_request.identity_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Staff must confirm that patron identity has been verified in person"
        )

    # Get target patron
    patron = await get_or_404(db, User, deletion_request.patron_id, "Patron not found")

    # Prevent staff from deleting admin accounts
    if patron.role in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete admin accounts via this endpoint"
        )

    # Check if deletion already requested
    if patron.deletion_requested_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Deletion already scheduled for {patron.deletion_scheduled_for.isoformat()}"
        )

    # Check eligibility
    eligibility = await check_deletion_eligibility(db, patron)
    if not eligibility.eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete account: {'; '.join(eligibility.blockers)}"
        )

    # Schedule deletion for 30 days from now
    now = datetime.now(timezone.utc)
    deletion_date = now + timedelta(days=DELETION_GRACE_PERIOD_DAYS)

    patron.deletion_requested_at = now
    patron.deletion_scheduled_for = deletion_date

    # Create audit log with staff information
    await create_audit_log(
        db=db,
        action=AuditAction.STAFF_INITIATED_DELETION,
        admin_id=current_user.id,
        target_user_id=patron.id,
        details={
            "deletion_type": "staff_initiated",
            "scheduled_for": deletion_date.isoformat(),
            "reason": deletion_request.reason,
            "identity_verified": True,
            "staff_member": current_user.full_name,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()

    # Send notification email to patron
    try:
        await send_staff_deletion_notification_email(
            to_email=patron.email,
            first_name=patron.first_name,
            staff_name=current_user.full_name,
            deletion_date=deletion_date.strftime("%B %d, %Y"),
            reason=deletion_request.reason,
        )
    except Exception as e:
        logger.warning(f"Failed to send staff deletion notification email: {e}")

    return {
        "message": "Patron deletion scheduled",
        "patron_id": patron.id,
        "deletion_scheduled_for": deletion_date.isoformat(),
        "notification_sent": True,
    }


@router.get("/staff/patron/{patron_id}/deletion-eligibility", response_model=DeletionEligibilityResponse)
async def staff_check_patron_deletion_eligibility(
    patron_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if a patron is eligible for account deletion (staff endpoint).

    Requires STAFF, ADMIN, or SUPER_ADMIN role.
    """
    # Check staff permissions
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )

    # Get target patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    return await check_deletion_eligibility(db, patron)


@router.get("/staff/patron/{patron_id}/cancel-deletion")
@router.post("/staff/patron/{patron_id}/cancel-deletion")
async def staff_cancel_patron_deletion(
    request: Request,
    patron_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Cancel a scheduled patron deletion (staff endpoint).

    Requires STAFF, ADMIN, or SUPER_ADMIN role.
    """
    # Check staff permissions
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )

    # Get target patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    if not patron.deletion_requested_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No deletion request pending")

    # Create audit log
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DELETION_CANCELLED,
        admin_id=current_user.id,
        target_user_id=patron.id,
        details={
            "cancelled_by": "staff",
            "staff_member": current_user.full_name,
            "originally_scheduled_for": patron.deletion_scheduled_for.isoformat() if patron.deletion_scheduled_for else None,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    patron.deletion_requested_at = None
    patron.deletion_scheduled_for = None
    await db.commit()

    # Send cancellation email to patron
    try:
        await send_deletion_cancelled_email(
            to_email=patron.email,
            first_name=patron.first_name,
        )
    except Exception as e:
        logger.warning(f"Failed to send deletion cancellation email: {e}")

    return {
        "message": "Patron deletion cancelled",
        "patron_id": patron.id,
    }




@router.post("/staff/data-sharing", status_code=status.HTTP_201_CREATED)
async def staff_record_data_sharing(
    request: Request,
    patron_id: int,
    recipient_name: str,
    recipient_type: Optional[str] = None,
    purpose: str = "LEGAL_COMPLIANCE",
    data_categories: str = "[]",
    legal_basis: Optional[str] = None,
    reference_id: Optional[str] = None,
    reference_type: Optional[str] = None,
    notify_patron: bool = True,
    notes: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff records an instance of patron data being shared with a third party.

    This must be called whenever patron data is disclosed to any external entity
    (law enforcement, vendors, consortiums, etc.) to maintain a complete
    data sharing ledger.
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")

    # Validate patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # Validate purpose
    try:
        sharing_purpose = DataSharingPurpose(purpose)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid purpose. Valid purposes: {[p.value for p in DataSharingPurpose]}"
        )

    # Parse data_categories
    try:
        categories = json.loads(data_categories) if isinstance(data_categories, str) else data_categories
    except json.JSONDecodeError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="data_categories must be valid JSON array")

    now = datetime.now(timezone.utc)

    sharing_log = DataSharingLog(
        user_id=patron_id,
        recipient_name=recipient_name,
        recipient_type=recipient_type,
        purpose=sharing_purpose,
        data_categories=categories,
        legal_basis=legal_basis,
        reference_id=reference_id,
        reference_type=reference_type,
        patron_notified=notify_patron,
        patron_notified_at=now if notify_patron else None,
        shared_by_staff_id=current_user.id,
        notes=notes,
    )
    db.add(sharing_log)

    await db.commit()
    await db.refresh(sharing_log)

    return {
        "message": "Data sharing event recorded",
        "id": sharing_log.id,
        "patron_id": patron_id,
        "recipient": recipient_name,
    }


@router.get("/child/consent")
async def get_child_consent(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /child/consent information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/child/register")
async def get_child_register(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /child/register information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/child/resend-consent")
async def get_child_resend_consent(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /child/resend-consent information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")

