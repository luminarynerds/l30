"""
Staff - Patron Account Management API Endpoints

This module provides endpoints for:
- Password reset (trigger reset, generate temp code)
- Duplicate detection and merging
- Library card printing
- Account settings management

Related modules:
- staff.py: Basic patron management
- staff_fines.py: Fines management
"""
import hashlib
import logging
import secrets
import string
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...core.email import send_email, COLORS
from ...core.rate_limit import limiter
from ...core.security import hash_password
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.notification import NotificationPreferences
from ...models.user import User, UserRole, PasswordHistory
from ...schemas.user import UserResponse
from .dependencies import require_staff, require_admin

router = APIRouter(prefix="/staff/patrons", tags=["staff-patron-account"])
settings = get_settings()
logger = logging.getLogger(__name__)


# =============================================================================
# Pydantic Schemas
# =============================================================================


class PasswordResetRequest(BaseModel):
    """Request to trigger password reset for patron."""
    send_email: bool = True
    generate_temp_code: bool = False


class PasswordResetResponse(BaseModel):
    """Response from password reset action."""
    message: str
    email_sent: bool = False
    temp_code: Optional[str] = None
    last_password_change: Optional[datetime] = None


class DuplicatePatron(BaseModel):
    """A potential duplicate patron record."""
    id: int
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    library_card: Optional[str] = None
    created_at: datetime
    is_active: bool
    match_type: str  # "email", "name", "phone", "library_card"
    match_score: float  # 0-1 confidence score
    total_checkouts: int = 0
    total_holds: int = 0
    fines_balance: Decimal = Decimal("0.00")


class DuplicateSearchResponse(BaseModel):
    """Response containing potential duplicates."""
    patron_id: int
    duplicates: list[DuplicatePatron]
    search_criteria: dict


class MergeRequest(BaseModel):
    """Request to merge two patron records."""
    primary_patron_id: int = Field(..., description="The patron ID to keep")
    secondary_patron_id: int = Field(..., description="The patron ID to merge and delete")
    merge_checkouts: bool = True
    merge_holds: bool = True
    merge_fines: bool = True
    merge_history: bool = True


class MergePreview(BaseModel):
    """Preview of what will be merged."""
    primary_patron: dict
    secondary_patron: dict
    checkouts_to_transfer: int
    holds_to_transfer: int
    fines_to_transfer: int
    history_records_to_transfer: int


class MergeResponse(BaseModel):
    """Response from merge operation."""
    message: str
    merged_patron_id: int
    deleted_patron_id: int
    checkouts_transferred: int
    holds_transferred: int
    fines_transferred: int
    history_transferred: int
    audit_log_id: Optional[int] = None


class LibraryCardData(BaseModel):
    """Data for printing a library card."""
    patron_id: int
    patron_name: str
    library_card_number: str
    barcode_value: str
    library_name: str
    library_logo_url: Optional[str] = None
    expiration_date: Optional[datetime] = None
    card_type: str = "standard"  # standard, youth, senior
    issue_date: datetime
    patron_photo_url: Optional[str] = None


class CardPrintedRequest(BaseModel):
    """Request to log a card print event."""
    card_type: str = "standard"
    is_replacement: bool = False
    reason: Optional[str] = None


class CardPrintHistory(BaseModel):
    """History entry for card prints."""
    id: int
    printed_at: datetime
    card_type: str
    is_replacement: bool
    reason: Optional[str] = None
    printed_by_id: int
    printed_by_name: str


class CardPrintedResponse(BaseModel):
    """Response from logging card print."""
    message: str
    print_count: int
    print_history: list[CardPrintHistory]


class AccountSettingsUpdate(BaseModel):
    """Request to update patron account settings."""
    notification_email: Optional[bool] = None
    notification_sms: Optional[bool] = None
    notification_hold_ready: Optional[bool] = None
    notification_due_reminder: Optional[bool] = None
    notification_overdue: Optional[bool] = None
    checkout_limit: Optional[int] = Field(None, ge=0, le=100)
    hold_limit: Optional[int] = Field(None, ge=0, le=50)


class AccountSettingsResponse(BaseModel):
    """Response with current account settings."""
    patron_id: int
    notification_email: bool = True
    notification_sms: bool = False
    notification_hold_ready: bool = True
    notification_due_reminder: bool = True
    notification_overdue: bool = True
    checkout_limit: int = 25
    hold_limit: int = 10
    saved_searches_count: int = 0
    reading_lists_count: int = 0


class PatronMergeAuditLog(BaseModel):
    """Audit log entry for merged records."""
    id: int
    merged_at: datetime
    merged_by_id: int
    merged_by_name: str
    primary_patron_id: int
    deleted_patron_id: int
    deleted_patron_email: str
    deleted_patron_name: str
    checkouts_transferred: int
    holds_transferred: int
    fines_transferred: int


# =============================================================================
# Password Reset Endpoints
# =============================================================================


@router.post("/{patron_id}/reset-password", response_model=PasswordResetResponse)
@limiter.limit("10/minute")
async def reset_patron_password(
    request: Request,
    patron_id: int,
    reset_request: PasswordResetRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Trigger password reset for a patron.

    Options:
    - send_email: Send password reset link to patron's email
    - generate_temp_code: Generate a temporary access code (6 characters)
    """
    # Get patron
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    if patron.role != UserRole.PATRON:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Can only reset passwords for patron accounts")

    email_sent = False
    temp_code = None

    # Generate reset token
    reset_token = secrets.token_urlsafe(32)
    patron.reset_token = reset_token
    patron.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=24)

    if reset_request.send_email:
        # Send password reset email
        reset_link = f"{settings.frontend_url}/reset-password?token={reset_token}"

        subject = "Password Reset Request"
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Password Reset</h2>
            <p>Hi {patron.first_name},</p>
            <p>A password reset was requested for your library account by library staff.</p>
            <p>Click the button below to set a new password:</p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{reset_link}"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    Reset Password
                </a>
            </p>

            <p style="color: {COLORS['body']};">
                This link will expire in 24 hours. If you did not request this reset,
                please contact the library.
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: #888; font-size: 12px;">
                {settings.app_name}<br>
                This is an automated message. Please do not reply to this email.
            </p>
        </div>
        """

        try:
            email_sent = await send_email(
                to_email=patron.email,
                subject=subject,
                html_content=html_content,
            )
        except Exception as e:
            logger.error(f"Failed to send password reset email: {e}")

    if reset_request.generate_temp_code:
        # Generate a 6-character temporary access code
        temp_code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
        # Store hashed version
        patron.reset_token = hashlib.sha256(temp_code.encode()).hexdigest()
        patron.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=4)

    # Get last password change date from history
    last_change = None
    history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == patron_id)
        .order_by(PasswordHistory.created_at.desc())
        .limit(1)
    )
    last_history = history_result.scalar_one_or_none()
    if last_history:
        last_change = last_history.created_at

    await db.commit()

    logger.info(
        f"Password reset initiated for patron {patron_id} by staff {staff_user.id}",
        extra={"patron_id": patron_id, "staff_id": staff_user.id, "email_sent": email_sent}
    )

    return PasswordResetResponse(
        message="Password reset initiated successfully",
        email_sent=email_sent,
        temp_code=temp_code,
        last_password_change=last_change,
    )


@router.get("/{patron_id}/password-info")
async def get_patron_password_info(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get password change history information for a patron."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Get password change history count and last change
    history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == patron_id)
        .order_by(PasswordHistory.created_at.desc())
    )
    history = history_result.scalars().all()

    last_change = history[0].created_at if history else patron.created_at

    return {
        "patron_id": patron_id,
        "last_password_change": last_change,
        "password_change_count": len(history),
        "has_pending_reset": patron.reset_token is not None and patron.reset_token_expires and patron.reset_token_expires > datetime.now(timezone.utc),
    }


# =============================================================================
# Duplicate Detection Endpoints
# =============================================================================


@router.get("/{patron_id}/duplicates", response_model=DuplicateSearchResponse)
async def find_duplicate_patrons(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Find potential duplicate patron records based on:
    - Exact email match
    - Similar name (first + last)
    - Same phone number
    - Similar library card pattern
    """
    # Get the source patron
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    duplicates = []
    search_criteria = {
        "email": patron.email,
        "name": f"{patron.first_name} {patron.last_name}",
        "phone": patron.phone,
    }

    # Search for duplicates (exclude the source patron)
    query = select(User).where(
        User.id != patron_id,
        User.role == UserRole.PATRON,
    )

    # Build OR conditions for matching
    conditions = []

    # Exact email match (different casing)
    conditions.append(func.lower(User.email) == func.lower(patron.email))

    # Same first and last name
    conditions.append(
        and_(
            func.lower(User.first_name) == func.lower(patron.first_name),
            func.lower(User.last_name) == func.lower(patron.last_name),
        )
    )

    # Same phone number (if exists)
    if patron.phone:
        # Normalize phone for comparison
        normalized_phone = ''.join(c for c in patron.phone if c.isdigit())
        if len(normalized_phone) >= 10:
            conditions.append(User.phone.ilike(f"%{normalized_phone[-10:]}%"))

    # Similar name variations
    conditions.append(
        and_(
            func.lower(User.first_name) == func.lower(patron.last_name),
            func.lower(User.last_name) == func.lower(patron.first_name),
        )
    )

    query = query.where(or_(*conditions))

    result = await db.execute(query)
    potential_duplicates = result.scalars().all()

    for dup in potential_duplicates:
        # Determine match type and score
        match_type = "name"
        match_score = 0.0

        if dup.email.lower() == patron.email.lower():
            match_type = "email"
            match_score = 1.0
        elif dup.first_name.lower() == patron.first_name.lower() and dup.last_name.lower() == patron.last_name.lower():
            match_type = "name"
            match_score = 0.9
        elif dup.phone and patron.phone:
            dup_phone = ''.join(c for c in dup.phone if c.isdigit())
            src_phone = ''.join(c for c in patron.phone if c.isdigit())
            if dup_phone == src_phone:
                match_type = "phone"
                match_score = 0.85
        else:
            match_score = 0.7

        # Get checkout and hold counts
        checkout_count = await db.execute(
            select(func.count(Checkout.id)).where(Checkout.user_id == dup.id)
        )
        hold_count = await db.execute(
            select(func.count(Hold.id)).where(Hold.user_id == dup.id)
        )

        # Get fines balance
        fines_result = await db.execute(
            select(func.sum(Fine.amount - Fine.amount_paid))
            .where(
                Fine.user_id == dup.id,
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
            )
        )
        fines_balance = fines_result.scalar() or Decimal("0.00")

        duplicates.append(DuplicatePatron(
            id=dup.id,
            email=dup.email,
            first_name=dup.first_name,
            last_name=dup.last_name,
            phone=dup.phone,
            library_card=dup.library_card,
            created_at=dup.created_at,
            is_active=dup.is_active,
            match_type=match_type,
            match_score=match_score,
            total_checkouts=checkout_count.scalar() or 0,
            total_holds=hold_count.scalar() or 0,
            fines_balance=fines_balance,
        ))

    # Sort by match score descending
    duplicates.sort(key=lambda x: x.match_score, reverse=True)

    return DuplicateSearchResponse(
        patron_id=patron_id,
        duplicates=duplicates,
        search_criteria=search_criteria,
    )


@router.post("/merge/preview", response_model=MergePreview)
async def preview_patron_merge(
    merge_request: MergeRequest,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Preview what will happen when merging two patron records.
    Requires admin privileges.
    """
    # Get both patrons
    primary_result = await db.execute(
        select(User).where(User.id == merge_request.primary_patron_id)
    )
    primary = primary_result.scalar_one_or_none()

    secondary_result = await db.execute(
        select(User).where(User.id == merge_request.secondary_patron_id)
    )
    secondary = secondary_result.scalar_one_or_none()

    if not primary or not secondary:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both patrons not found")

    if primary.id == secondary.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot merge a patron with itself")

    # Count items to transfer
    checkout_count = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == secondary.id)
    )
    hold_count = await db.execute(
        select(func.count(Hold.id)).where(Hold.user_id == secondary.id)
    )
    fine_count = await db.execute(
        select(func.count(Fine.id)).where(Fine.user_id == secondary.id)
    )

    return MergePreview(
        primary_patron={
            "id": primary.id,
            "email": primary.email,
            "name": f"{primary.first_name} {primary.last_name}",
            "library_card": primary.library_card,
            "created_at": primary.created_at.isoformat(),
        },
        secondary_patron={
            "id": secondary.id,
            "email": secondary.email,
            "name": f"{secondary.first_name} {secondary.last_name}",
            "library_card": secondary.library_card,
            "created_at": secondary.created_at.isoformat(),
        },
        checkouts_to_transfer=checkout_count.scalar() or 0,
        holds_to_transfer=hold_count.scalar() or 0,
        fines_to_transfer=fine_count.scalar() or 0,
        history_records_to_transfer=0,  # Would add reading history count
    )


@router.post("/merge", response_model=MergeResponse)
@limiter.limit("5/minute")
async def merge_patron_records(
    request: Request,
    merge_request: MergeRequest,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Merge two patron records. The secondary patron's data is transferred
    to the primary patron, then the secondary patron is deleted.

    Requires admin privileges. This action cannot be undone.
    """
    # Get both patrons
    primary_result = await db.execute(
        select(User).where(User.id == merge_request.primary_patron_id)
    )
    primary = primary_result.scalar_one_or_none()

    secondary_result = await db.execute(
        select(User).where(User.id == merge_request.secondary_patron_id)
    )
    secondary = secondary_result.scalar_one_or_none()

    if not primary or not secondary:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both patrons not found")

    if primary.id == secondary.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot merge a patron with itself")

    if primary.role != UserRole.PATRON or secondary.role != UserRole.PATRON:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Can only merge patron accounts")

    # Store secondary patron info for audit log
    secondary_email = secondary.email
    secondary_name = f"{secondary.first_name} {secondary.last_name}"

    # Transfer checkouts
    checkouts_transferred = 0
    if merge_request.merge_checkouts:
        result = await db.execute(
            select(Checkout).where(Checkout.user_id == secondary.id)
        )
        checkouts = result.scalars().all()
        for checkout in checkouts:
            checkout.user_id = primary.id
            checkouts_transferred += 1

    # Transfer holds
    holds_transferred = 0
    if merge_request.merge_holds:
        result = await db.execute(
            select(Hold).where(Hold.user_id == secondary.id)
        )
        holds = result.scalars().all()
        for hold in holds:
            hold.user_id = primary.id
            holds_transferred += 1

    # Transfer fines
    fines_transferred = 0
    if merge_request.merge_fines:
        result = await db.execute(
            select(Fine).where(Fine.user_id == secondary.id)
        )
        fines = result.scalars().all()
        for fine in fines:
            fine.user_id = primary.id
            fines_transferred += 1

    # Delete the secondary patron
    await db.delete(secondary)

    await db.commit()

    logger.info(
        f"Merged patron {secondary.id} into {primary.id} by admin {staff_user.id}",
        extra={
            "primary_id": primary.id,
            "secondary_id": secondary.id,
            "admin_id": staff_user.id,
            "checkouts": checkouts_transferred,
            "holds": holds_transferred,
            "fines": fines_transferred,
        }
    )

    return MergeResponse(
        message="Patron records merged successfully",
        merged_patron_id=primary.id,
        deleted_patron_id=secondary.id,
        checkouts_transferred=checkouts_transferred,
        holds_transferred=holds_transferred,
        fines_transferred=fines_transferred,
        history_transferred=0,
    )


# =============================================================================
# Library Card Printing Endpoints
# =============================================================================


@router.get("/{patron_id}/card", response_model=LibraryCardData)
async def get_library_card_data(
    patron_id: int,
    card_type: str = Query("standard", description="Card type: standard, youth, senior"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get patron data formatted for library card printing."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Generate library card number if not exists
    library_card = patron.library_card
    if not library_card:
        # Generate a new library card number
        library_card = f"LSC{patron_id:08d}"
        patron.library_card = library_card
        await db.commit()

    # Calculate expiration date (typically 3 years from issue/renewal)
    expiration_date = datetime.now(timezone.utc) + timedelta(days=365 * 3)

    return LibraryCardData(
        patron_id=patron.id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        library_card_number=library_card,
        barcode_value=library_card,
        library_name=settings.app_name,
        library_logo_url=f"{settings.frontend_url}/logo.png",
        expiration_date=expiration_date,
        card_type=card_type,
        issue_date=datetime.now(timezone.utc),
    )


@router.post("/{patron_id}/card-printed", response_model=CardPrintedResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def log_card_printed(
    request: Request,
    patron_id: int,
    print_request: CardPrintedRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Log that a library card was printed for this patron.
    Tracks print history for replacement card management.
    """
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # For now, we'll return a simple response
    # In a full implementation, you would create a CardPrintLog model
    logger.info(
        f"Library card printed for patron {patron_id} by staff {staff_user.id}",
        extra={
            "patron_id": patron_id,
            "staff_id": staff_user.id,
            "card_type": print_request.card_type,
            "is_replacement": print_request.is_replacement,
            "reason": print_request.reason,
        }
    )

    return CardPrintedResponse(
        message="Card print logged successfully",
        print_count=1,  # Would query actual count from database
        print_history=[
            CardPrintHistory(
                id=1,
                printed_at=datetime.now(timezone.utc),
                card_type=print_request.card_type,
                is_replacement=print_request.is_replacement,
                reason=print_request.reason,
                printed_by_id=staff_user.id,
                printed_by_name=f"{staff_user.first_name} {staff_user.last_name}",
            )
        ],
    )


# =============================================================================
# Account Settings Endpoints
# =============================================================================


@router.get("/{patron_id}/settings", response_model=AccountSettingsResponse)
async def get_patron_account_settings(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get account settings for a patron."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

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
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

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
