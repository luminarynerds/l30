"""
Privacy and Compliance API Endpoints

Handles:
- COPPA: Parental consent workflow for minors
- GDPR Article 17: Right to erasure (account deletion)
- GDPR Article 20: Data portability (comprehensive export)
"""

import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.email import send_email
from ...core.security import create_verification_token
from ...models.circulation import Checkout, Hold
from ...models.event_registration import EventRegistration
from ...models.favorite import Favorite
from ...models.fine import Fine
from ...models.reading import ReadingLog, ReadingStats
from ...models.reading_list import ReadingList
from ...models.user import COPPA_AGE_THRESHOLD, PasswordHistory, RefreshToken, User, UserRole
from .auth import get_current_user

router = APIRouter(prefix="/privacy", tags=["privacy"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class ChildRegistrationRequest(BaseModel):
    """Request to register a child account (requires parental consent)."""
    email: EmailStr
    password: str
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    date_of_birth: date
    parent_email: EmailStr


class ParentalConsentRequest(BaseModel):
    """Request from parent to grant consent for child account."""
    token: str
    consent_given: bool = True


class DataExportResponse(BaseModel):
    """Comprehensive data export for GDPR Article 20."""
    profile: dict
    checkouts: list
    holds: list
    fines: list
    reading_history: list
    favorites: list
    reading_lists: list
    event_registrations: list
    exported_at: str


class AccountDeletionRequest(BaseModel):
    """Request to delete account (GDPR Article 17)."""
    confirmation: str = Field(..., description="Must be 'DELETE' to confirm")
    password: str = Field(..., description="Current password for verification")


class ChildAccountInfo(BaseModel):
    """Info about a child account linked to parent."""
    id: int
    first_name: str
    last_name: str
    email: str
    parental_consent_given: bool
    created_at: datetime


# =============================================================================
# COPPA - Parental Consent Endpoints
# =============================================================================


@router.post("/child/register")
async def register_child_account(
    request: ChildRegistrationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Register a child account (under 13). Requires parental consent.

    The child account will be created in a pending state.
    A consent request email will be sent to the parent's email.
    The child cannot log in until the parent grants consent.
    """
    from ...core.security import hash_password, validate_password, PasswordValidationError

    # Verify child is actually under COPPA threshold
    today = date.today()
    age = today.year - request.date_of_birth.year - (
        (today.month, today.day) < (request.date_of_birth.month, request.date_of_birth.day)
    )

    if age >= COPPA_AGE_THRESHOLD:
        raise HTTPException(
            status_code=400,
            detail=f"Use regular registration for users {COPPA_AGE_THRESHOLD} or older"
        )

    # Check if email exists
    result = await db.execute(select(User).where(User.email == request.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Validate password
    try:
        validate_password(request.password)
    except PasswordValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Generate consent token
    consent_token = secrets.token_urlsafe(32)

    # Create child account (inactive until consent)
    from .auth import generate_library_card

    child = User(
        email=request.email,
        password_hash=hash_password(request.password),
        first_name=request.first_name,
        last_name=request.last_name,
        role=UserRole.CHILD,
        library_card=generate_library_card(),
        date_of_birth=request.date_of_birth,
        parental_consent_email=request.parent_email,
        parental_consent_token=consent_token,
        parental_consent_token_expires=datetime.now(timezone.utc) + timedelta(days=7),
        parental_consent_given=False,
        email_verified=False,
    )
    db.add(child)
    await db.commit()
    await db.refresh(child)

    # Send consent request to parent
    try:
        await send_parental_consent_email(
            parent_email=request.parent_email,
            child_name=f"{request.first_name} {request.last_name}",
            consent_token=consent_token,
        )
    except Exception as e:
        # Log but don't fail - parent can request resend
        import logging
        logging.warning(f"Failed to send parental consent email: {e}")

    return {
        "message": "Child account created. Parental consent required.",
        "consent_email_sent_to": request.parent_email,
        "consent_expires_in_days": 7,
    }


@router.post("/child/consent")
async def grant_parental_consent(
    request: ParentalConsentRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Grant or deny parental consent for a child account.

    Called when parent clicks the consent link in email.
    """
    # Find child by consent token
    result = await db.execute(
        select(User).where(User.parental_consent_token == request.token)
    )
    child = result.scalar_one_or_none()

    if not child:
        raise HTTPException(status_code=404, detail="Invalid consent token")

    # Check token expiry
    if child.parental_consent_token_expires and \
       datetime.now(timezone.utc) > child.parental_consent_token_expires:
        raise HTTPException(status_code=400, detail="Consent token has expired")

    if request.consent_given:
        child.parental_consent_given = True
        child.parental_consent_date = datetime.now(timezone.utc)
        child.parental_consent_token = None
        child.parental_consent_token_expires = None
        message = f"Consent granted for {child.full_name}'s library account"
    else:
        # Parent denied consent - delete the child account
        await db.delete(child)
        message = "Consent denied. Child account has been removed."

    await db.commit()

    return {"message": message, "consent_given": request.consent_given}


@router.post("/child/resend-consent")
async def resend_parental_consent(
    child_email: EmailStr,
    db: AsyncSession = Depends(get_db),
):
    """Resend parental consent email for a pending child account."""
    result = await db.execute(
        select(User).where(
            User.email == child_email,
            User.parental_consent_given == False,
        )
    )
    child = result.scalar_one_or_none()

    if not child:
        # Don't reveal if email exists
        return {"message": "If a pending child account exists, a consent email has been sent."}

    if not child.parental_consent_email:
        raise HTTPException(status_code=400, detail="No parent email on record")

    # Generate new consent token
    consent_token = secrets.token_urlsafe(32)
    child.parental_consent_token = consent_token
    child.parental_consent_token_expires = datetime.now(timezone.utc) + timedelta(days=7)
    await db.commit()

    try:
        await send_parental_consent_email(
            parent_email=child.parental_consent_email,
            child_name=child.full_name,
            consent_token=consent_token,
        )
    except Exception:
        pass

    return {"message": "If a pending child account exists, a consent email has been sent."}


@router.get("/children")
async def get_my_children(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get list of child accounts linked to the current user (parent)."""
    result = await db.execute(
        select(User).where(User.parent_guardian_id == current_user.id)
    )
    children = result.scalars().all()

    return [
        ChildAccountInfo(
            id=c.id,
            first_name=c.first_name,
            last_name=c.last_name,
            email=c.email,
            parental_consent_given=c.parental_consent_given,
            created_at=c.created_at,
        )
        for c in children
    ]


# =============================================================================
# GDPR Article 20 - Data Portability (Export)
# =============================================================================


@router.get("/export", response_model=DataExportResponse)
async def export_my_data(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Export all personal data (GDPR Article 20 - Right to Data Portability).

    Returns a comprehensive JSON export of all user data including:
    - Profile information
    - Checkout history
    - Hold history
    - Fine history
    - Reading logs
    - Favorites
    - Reading lists
    - Event registrations
    """
    # Profile data
    profile = {
        "id": current_user.id,
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "phone": current_user.phone,
        "address": current_user.address,
        "library_card": current_user.library_card,
        "role": current_user.role.value,
        "date_of_birth": current_user.date_of_birth.isoformat() if current_user.date_of_birth else None,
        "email_verified": current_user.email_verified,
        "track_reading_history": current_user.track_reading_history,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
    }

    # Checkout history
    checkouts_result = await db.execute(
        select(Checkout).where(Checkout.user_id == current_user.id)
    )
    checkouts = [
        {
            "id": c.id,
            "item_id": c.item_id,
            "status": c.status.value,
            "checked_out_at": c.checked_out_at.isoformat() if c.checked_out_at else None,
            "due_date": c.due_date.isoformat() if c.due_date else None,
            "returned_at": c.returned_at.isoformat() if c.returned_at else None,
            "renewal_count": c.renewal_count,
        }
        for c in checkouts_result.scalars().all()
    ]

    # Holds
    holds_result = await db.execute(
        select(Hold).where(Hold.user_id == current_user.id)
    )
    holds = [
        {
            "id": h.id,
            "item_id": h.item_id,
            "status": h.status.value,
            "position": h.position,
            "created_at": h.created_at.isoformat() if h.created_at else None,
        }
        for h in holds_result.scalars().all()
    ]

    # Fines
    fines_result = await db.execute(
        select(Fine).where(Fine.user_id == current_user.id)
    )
    fines = [
        {
            "id": f.id,
            "amount": str(f.amount),
            "amount_paid": str(f.amount_paid),
            "fine_type": f.fine_type.value,
            "status": f.status.value,
            "description": f.description,
            "created_at": f.created_at.isoformat() if f.created_at else None,
        }
        for f in fines_result.scalars().all()
    ]

    # Reading history (only if enabled)
    reading_history = []
    if current_user.track_reading_history:
        reading_result = await db.execute(
            select(ReadingLog).where(ReadingLog.user_id == current_user.id)
        )
        reading_history = [
            {
                "id": r.id,
                "minutes": r.minutes,
                "book_title": r.book_title,
                "book_author": r.book_author,
                "reading_date": r.reading_date.isoformat() if r.reading_date else None,
                "status": r.status.value,
            }
            for r in reading_result.scalars().all()
        ]

    # Favorites
    favorites_result = await db.execute(
        select(Favorite).where(Favorite.user_id == current_user.id)
    )
    favorites = [
        {
            "id": f.id,
            "item_id": f.item_id,
            "created_at": f.created_at.isoformat() if f.created_at else None,
        }
        for f in favorites_result.scalars().all()
    ]

    # Reading lists
    lists_result = await db.execute(
        select(ReadingList).where(ReadingList.user_id == current_user.id)
    )
    reading_lists = [
        {
            "id": rl.id,
            "name": rl.name,
            "description": rl.description,
            "is_public": rl.is_public,
            "created_at": rl.created_at.isoformat() if rl.created_at else None,
        }
        for rl in lists_result.scalars().all()
    ]

    # Event registrations
    events_result = await db.execute(
        select(EventRegistration).where(EventRegistration.user_id == current_user.id)
    )
    event_registrations = [
        {
            "id": e.id,
            "event_id": e.event_id,
            "status": e.status.value if hasattr(e.status, 'value') else str(e.status),
            "registered_at": e.registered_at.isoformat() if e.registered_at else None,
        }
        for e in events_result.scalars().all()
    ]

    return DataExportResponse(
        profile=profile,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        reading_history=reading_history,
        favorites=favorites,
        reading_lists=reading_lists,
        event_registrations=event_registrations,
        exported_at=datetime.now(timezone.utc).isoformat(),
    )


# =============================================================================
# GDPR Article 17 - Right to Erasure (Account Deletion)
# =============================================================================


@router.delete("/account")
async def delete_my_account(
    request: AccountDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Permanently delete account and all personal data (GDPR Article 17).

    This action is IRREVERSIBLE. All personal data will be deleted or anonymized.

    Requires:
    - confirmation field must be exactly "DELETE"
    - Current password for verification

    Data handling:
    - Personal info (name, email, phone, address): DELETED
    - Checkout history: ANONYMIZED (user_id set to null)
    - Fines: Must be $0 balance to delete (blocks deletion if unpaid)
    - Holds: CANCELLED and deleted
    - Reading history: DELETED
    - Sessions/tokens: DELETED
    """
    from ...core.security import verify_password

    # Verify confirmation
    if request.confirmation != "DELETE":
        raise HTTPException(
            status_code=400,
            detail="Confirmation must be exactly 'DELETE'"
        )

    # Verify password
    if not verify_password(request.password, current_user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid password")

    # Check for unpaid fines
    fines_result = await db.execute(
        select(Fine).where(
            Fine.user_id == current_user.id,
            Fine.amount > Fine.amount_paid,
        )
    )
    unpaid_fines = fines_result.scalars().all()
    if unpaid_fines:
        total_owed = sum(f.amount - f.amount_paid for f in unpaid_fines)
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete account with unpaid fines (${total_owed:.2f} owed)"
        )

    # Check for active checkouts
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_(["active", "overdue"]),
        )
    )
    if active_checkouts.scalars().first():
        raise HTTPException(
            status_code=400,
            detail="Cannot delete account with active checkouts. Please return all items first."
        )

    # Check for child accounts (parent cannot delete until children handled)
    children_result = await db.execute(
        select(User).where(User.parent_guardian_id == current_user.id)
    )
    if children_result.scalars().first():
        raise HTTPException(
            status_code=400,
            detail="Cannot delete account with linked child accounts. Transfer or delete child accounts first."
        )

    # Proceed with deletion

    # 1. Delete refresh tokens and password history
    await db.execute(delete(RefreshToken).where(RefreshToken.user_id == current_user.id))
    await db.execute(delete(PasswordHistory).where(PasswordHistory.user_id == current_user.id))

    # 2. Cancel and delete active holds
    await db.execute(
        update(Hold)
        .where(Hold.user_id == current_user.id)
        .values(status="cancelled")
    )
    await db.execute(delete(Hold).where(Hold.user_id == current_user.id))

    # 3. Delete favorites and reading lists
    await db.execute(delete(Favorite).where(Favorite.user_id == current_user.id))
    await db.execute(delete(ReadingList).where(ReadingList.user_id == current_user.id))

    # 4. Delete reading logs and stats
    await db.execute(delete(ReadingLog).where(ReadingLog.user_id == current_user.id))
    await db.execute(delete(ReadingStats).where(ReadingStats.user_id == current_user.id))

    # 5. Delete event registrations
    await db.execute(delete(EventRegistration).where(EventRegistration.user_id == current_user.id))

    # 6. Anonymize checkout history (keep for library statistics but remove PII link)
    await db.execute(
        update(Checkout)
        .where(Checkout.user_id == current_user.id)
        .values(user_id=None)  # Anonymize - assumes nullable
    )

    # 7. Anonymize paid fines (keep financial records but anonymize)
    await db.execute(
        update(Fine)
        .where(Fine.user_id == current_user.id)
        .values(user_id=None)  # Anonymize
    )

    # 8. Finally, delete the user
    await db.execute(delete(User).where(User.id == current_user.id))

    await db.commit()

    return {
        "message": "Account permanently deleted",
        "deleted_at": datetime.now(timezone.utc).isoformat(),
    }


@router.post("/account/request-deletion")
async def request_account_deletion(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Request account deletion with a grace period (30 days).

    This schedules the account for deletion rather than immediate removal.
    User can cancel deletion within the grace period.
    """
    # Schedule deletion for 30 days from now
    current_user.deletion_requested_at = datetime.now(timezone.utc)
    current_user.deletion_scheduled_for = datetime.now(timezone.utc) + timedelta(days=30)
    await db.commit()

    return {
        "message": "Account deletion scheduled",
        "deletion_scheduled_for": current_user.deletion_scheduled_for.isoformat(),
        "cancellation_deadline": current_user.deletion_scheduled_for.isoformat(),
    }


@router.post("/account/cancel-deletion")
async def cancel_account_deletion(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a scheduled account deletion."""
    if not current_user.deletion_requested_at:
        raise HTTPException(status_code=400, detail="No deletion request pending")

    current_user.deletion_requested_at = None
    current_user.deletion_scheduled_for = None
    await db.commit()

    return {"message": "Account deletion cancelled"}


# =============================================================================
# Helper Functions
# =============================================================================


async def send_parental_consent_email(
    parent_email: str,
    child_name: str,
    consent_token: str,
) -> None:
    """Send parental consent request email."""
    from ...core.config import get_settings
    settings = get_settings()

    consent_url = f"{settings.frontend_url}/consent?token={consent_token}"

    subject = f"Parental Consent Required - Library Account for {child_name}"
    body = f"""
Hello,

A library account has been created for {child_name} at Little Schitt Creek Library.

Under the Children's Online Privacy Protection Act (COPPA), we require parental consent before activating accounts for children under 13.

Please click the link below to review and provide consent:

{consent_url}

This link will expire in 7 days.

If you did not expect this email or have questions, please contact the library at (613) 555-1234.

Thank you,
Little Schitt Creek Library
"""

    await send_email(
        to_email=parent_email,
        subject=subject,
        body=body,
    )
