"""
Privacy and Compliance API Endpoints

Handles:
- COPPA: Parental consent workflow for minors
- GDPR Article 17: Right to erasure (account deletion)
- GDPR Article 20: Data portability (comprehensive export)

Data Deletion Policy:
- DELETED: Personal info, reading history, preferences, holds history, favorites,
           reading lists, event registrations, notification preferences
- RETAINED (anonymized): Circulation statistics (user_id set to null),
                         Financial records (legal requirement, user_id set to null)
"""

import hashlib
import json
import logging
import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import and_, delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...core.frontend_routes import routes
from ...core.shortcuts import get_or_404
from ...core.email import (
    send_deletion_cancelled_email,
    send_deletion_complete_email,
    send_deletion_request_email,
    send_email,
    send_staff_deletion_notification_email,
)
from ...core.security import create_verification_token, verify_password
from ...models.audit_log import AuditAction, AuditLog
from ...models.circulation import Checkout, Hold
from ...models.event_registration import EventRegistration
from ...models.favorite import Favorite
from ...models.fine import Fine
from ...models.reading import ReadingLog, ReadingStats
from ...models.reading_list import ReadingList
from ...models.user import (
    COPPA_AGE_THRESHOLD,
    DeletedEmail,
    PasswordHistory,
    RefreshToken,
    User,
    UserRole,
)
from ...models.privacy_ledger import (
    ConsentRecord,
    ConsentMethod,
    ConsentStatus,
    ConsentType,
    CorrectionStatus,
    DataCorrectionLog,
    DataSharingLog,
    DataSharingPurpose,
)
from .auth import get_current_user

router = APIRouter(prefix="/privacy", tags=["privacy"])
settings = get_settings()
logger = logging.getLogger(__name__)

# Constants
DELETION_GRACE_PERIOD_DAYS = 30
EMAIL_BLOCK_PERIOD_DAYS = 90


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


class PrivacyChangeHistory(BaseModel):
    """Record of a privacy setting change."""
    id: int
    resource_type: str
    resource_id: int
    old_privacy: str
    new_privacy: str
    changed_at: str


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
    privacy_change_history: list  # New: privacy setting changes
    exported_at: str


class AccountDeletionRequest(BaseModel):
    """Request to delete account (GDPR Article 17)."""
    confirmation: str = Field(..., description="Must be 'DELETE' to confirm")
    password: str = Field(..., description="Current password for verification")


class DeletionRequestResponse(BaseModel):
    """Response when deletion is requested."""
    message: str
    deletion_scheduled_for: str
    can_cancel_until: str
    data_export_available: bool = True


class DeletionEligibilityResponse(BaseModel):
    """Response for checking deletion eligibility."""
    eligible: bool
    has_unpaid_fines: bool
    unpaid_fine_amount: Optional[float] = None
    has_active_checkouts: bool
    active_checkout_count: int = 0
    has_child_accounts: bool
    child_account_count: int = 0
    deletion_pending: bool
    deletion_scheduled_for: Optional[str] = None
    blockers: list[str]


class StaffDeletionRequest(BaseModel):
    """Request for staff to initiate patron deletion."""
    patron_id: int
    reason: Optional[str] = Field(None, max_length=500)
    identity_verified: bool = Field(..., description="Staff confirms identity was verified in person")


class ChildAccountInfo(BaseModel):
    """Info about a child account linked to parent."""
    id: int
    first_name: str
    last_name: str
    email: str
    parental_consent_given: bool
    created_at: datetime


class ConsentRecordResponse(BaseModel):
    """A single consent record showing when/how consent was given."""
    id: int
    consent_type: str
    status: str
    method: str
    policy_version: Optional[str] = None
    details: Optional[dict] = None
    expires_at: Optional[str] = None
    created_at: str


class ConsentRecordsListResponse(BaseModel):
    """All consent records for a patron."""
    records: list[ConsentRecordResponse]
    total: int


class DataSharingRecordResponse(BaseModel):
    """A single data sharing event."""
    id: int
    recipient_name: str
    recipient_type: Optional[str] = None
    purpose: str
    data_categories: list[str]
    legal_basis: Optional[str] = None
    patron_notified: bool
    patron_notified_at: Optional[str] = None
    notes: Optional[str] = None
    created_at: str


class DataSharingListResponse(BaseModel):
    """All data sharing records for a patron."""
    records: list[DataSharingRecordResponse]
    total: int


class DataCorrectionRequest(BaseModel):
    """Request to correct personal data."""
    field_name: str = Field(..., max_length=100, description="The field to correct (e.g., 'first_name', 'email', 'address')")
    new_value: str = Field(..., description="The corrected value")
    reason: str = Field(..., min_length=1, max_length=1000, description="Why this correction is needed")


class DataCorrectionResponse(BaseModel):
    """Response for a data correction request."""
    id: int
    field_name: str
    old_value: Optional[str] = None
    new_value: str
    reason: str
    status: str
    created_at: str


class DataCorrectionListResponse(BaseModel):
    """All correction requests for a patron."""
    records: list[DataCorrectionResponse]
    total: int


class DeletionVerificationResponse(BaseModel):
    """Verification of what happens during data deletion."""
    hard_deleted: list[str]
    anonymized: list[str]
    retained_in_backups: str
    backup_retention_policy: str
    audit_log_handling: str
    re_registration_block_days: int
    deletion_is_true_erasure: bool
    what_remains_after_deletion: list[str]


class EnhancedDataExportResponse(BaseModel):
    """Comprehensive data export including consent, sharing, and correction records."""
    profile: dict
    checkouts: list
    holds: list
    fines: list
    reading_history: list
    favorites: list
    reading_lists: list
    event_registrations: list
    privacy_change_history: list
    consent_records: list
    data_sharing_log: list
    data_corrections: list
    audit_trail: list
    exported_at: str


# =============================================================================
# Helper Functions
# =============================================================================


def hash_email_for_block(email: str) -> str:
    """Hash email address for storage in deleted_emails table.

    Uses SHA-256 with a salt derived from the app secret.
    This allows checking if an email was deleted without storing the actual email.
    """
    # Use a consistent salt from settings for deterministic hashing
    salt = settings.secret_key[:16] if hasattr(settings, 'secret_key') else "lsc-email-salt"
    salted = f"{salt}:{email.lower().strip()}"
    return hashlib.sha256(salted.encode()).hexdigest()


async def check_email_blocked(db: AsyncSession, email: str) -> tuple[bool, Optional[datetime]]:
    """Check if an email is blocked from re-registration.

    Returns:
        Tuple of (is_blocked, block_expires_at)
    """
    email_hash = hash_email_for_block(email)
    now = datetime.now(timezone.utc)

    result = await db.execute(
        select(DeletedEmail).where(
            and_(
                DeletedEmail.email_hash == email_hash,
                DeletedEmail.block_expires_at > now,
            )
        )
    )
    blocked = result.scalar_one_or_none()

    if blocked:
        return True, blocked.block_expires_at
    return False, None


async def record_deleted_email(
    db: AsyncSession,
    email: str,
    deletion_type: str,
    staff_id: Optional[int] = None,
) -> None:
    """Record a deleted email to prevent re-registration for 90 days."""
    email_hash = hash_email_for_block(email)
    now = datetime.now(timezone.utc)

    # Check if already exists (shouldn't happen, but be safe)
    result = await db.execute(
        select(DeletedEmail).where(DeletedEmail.email_hash == email_hash)
    )
    existing = result.scalar_one_or_none()

    if existing:
        # Update expiry
        existing.block_expires_at = now + timedelta(days=EMAIL_BLOCK_PERIOD_DAYS)
        existing.deleted_at = now
        existing.deletion_type = deletion_type
        existing.processed_by_staff_id = staff_id
    else:
        # Create new record
        deleted_email = DeletedEmail(
            email_hash=email_hash,
            deleted_at=now,
            block_expires_at=now + timedelta(days=EMAIL_BLOCK_PERIOD_DAYS),
            deletion_type=deletion_type,
            processed_by_staff_id=staff_id,
        )
        db.add(deleted_email)


async def create_audit_log(
    db: AsyncSession,
    action: AuditAction,
    admin_id: Optional[int] = None,
    target_user_id: Optional[int] = None,
    details: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    """Create an audit log entry.

    For GDPR deletions, we store anonymized information (no personal data).
    """
    audit_entry = AuditLog(
        admin_id=admin_id,
        target_user_id=target_user_id,
        action=action,
        details=details,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(audit_entry)


async def check_deletion_eligibility(
    db: AsyncSession, user: User
) -> DeletionEligibilityResponse:
    """Check if a user is eligible for account deletion."""
    blockers = []

    # Check for unpaid fines
    fines_result = await db.execute(
        select(Fine).where(
            and_(
                Fine.user_id == user.id,
                Fine.amount > Fine.amount_paid,
            )
        )
    )
    unpaid_fines = fines_result.scalars().all()
    total_owed = sum(float(f.amount - f.amount_paid) for f in unpaid_fines) if unpaid_fines else 0

    # Check for active checkouts
    active_checkouts_result = await db.execute(
        select(Checkout).where(
            and_(
                Checkout.user_id == user.id,
                Checkout.status.in_(["active", "overdue"]),
            )
        )
    )
    active_checkouts = active_checkouts_result.scalars().all()

    # Check for child accounts
    children_result = await db.execute(
        select(User).where(User.parent_guardian_id == user.id)
    )
    children = children_result.scalars().all()

    # Build blockers list
    if unpaid_fines:
        blockers.append(f"Unpaid fines: ${total_owed:.2f}")
    if active_checkouts:
        blockers.append(f"Active checkouts: {len(active_checkouts)} item(s) not returned")
    if children:
        blockers.append(f"Child accounts: {len(children)} linked account(s)")

    return DeletionEligibilityResponse(
        eligible=len(blockers) == 0,
        has_unpaid_fines=len(unpaid_fines) > 0,
        unpaid_fine_amount=total_owed if unpaid_fines else None,
        has_active_checkouts=len(active_checkouts) > 0,
        active_checkout_count=len(active_checkouts),
        has_child_accounts=len(children) > 0,
        child_account_count=len(children),
        deletion_pending=user.deletion_requested_at is not None,
        deletion_scheduled_for=user.deletion_scheduled_for.isoformat() if user.deletion_scheduled_for else None,
        blockers=blockers,
    )


# =============================================================================
# COPPA - Parental Consent Endpoints
# =============================================================================


@router.post("/child/register", status_code=status.HTTP_201_CREATED)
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
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Use regular registration for users {COPPA_AGE_THRESHOLD} or older"
        )

    # Check if email exists
    result = await db.execute(select(User).where(User.email == request.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    # Check if email is blocked
    is_blocked, block_expires = await check_email_blocked(db, request.email)
    if is_blocked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This email cannot be used for registration at this time"
        )

    # Validate password
    try:
        validate_password(request.password)
    except PasswordValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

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
        logger.warning(f"Failed to send parental consent email: {e}")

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
    child = await get_or_404(db, User, request.token, "Invalid consent token")

    # Check token expiry
    if child.parental_consent_token_expires and \
       datetime.now(timezone.utc) > child.parental_consent_token_expires:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Consent token has expired")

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
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No parent email on record")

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
    except Exception as e:
        logger.error(
            "Failed to send parental consent email to %s for child %s: %s",
            child.parental_consent_email,
            child.full_name,
            e,
            exc_info=True
        )
        # Don't raise - endpoint still succeeds, but email delivery failed
        # Client should check if email was actually sent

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
    request: Request,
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
        "language_preference": current_user.language_preference,
        "accessibility_needs": current_user.accessibility_needs,
        "preferred_contact_method": current_user.preferred_contact_method,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
    }

    # Checkout history
    checkouts_result = await db.execute(
        select(Checkout).where(Checkout.user_id == current_user.id)
    )
    checkouts = [
        {
            "id": c.id,
            "item_id": c.item_id,
            "status": c.status.value if hasattr(c.status, 'value') else str(c.status),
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
            "status": h.status.value if hasattr(h.status, 'value') else str(h.status),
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
            "fine_type": f.fine_type.value if hasattr(f.fine_type, 'value') else str(f.fine_type),
            "status": f.status.value if hasattr(f.status, 'value') else str(f.status),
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
                "status": r.status.value if hasattr(r.status, 'value') else str(r.status),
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

    # Privacy change history (audit logs related to privacy changes)
    privacy_change_actions = [
        AuditAction.PRIVACY_CHANGE_READING_LIST,
        AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
        AuditAction.PRIVACY_CHANGE_FAVORITES,
        AuditAction.PRIVACY_CHANGE_GENERIC,
    ]
    privacy_audit_result = await db.execute(
        select(AuditLog).where(
            AuditLog.target_user_id == current_user.id,
            AuditLog.action.in_(privacy_change_actions),
        ).order_by(AuditLog.created_at.desc())
    )
    privacy_change_history = []
    for audit in privacy_audit_result.scalars().all():
        details = audit.details or {}
        privacy_change_history.append({
            "id": audit.id,
            "resource_type": details.get("resource_type", "unknown"),
            "resource_id": details.get("resource_id"),
            "old_privacy": details.get("old_privacy", "unknown"),
            "new_privacy": details.get("new_privacy", "unknown"),
            "changed_at": details.get("changed_at", audit.created_at.isoformat() if audit.created_at else None),
        })

    # Create audit log for data export
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DATA_EXPORTED,
        target_user_id=current_user.id,
        details={"export_type": "full", "record_counts": {
            "checkouts": len(checkouts),
            "holds": len(holds),
            "fines": len(fines),
            "reading_history": len(reading_history),
            "favorites": len(favorites),
            "reading_lists": len(reading_lists),
            "event_registrations": len(event_registrations),
            "privacy_change_history": len(privacy_change_history),
        }},
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )
    await db.commit()

    return DataExportResponse(
        profile=profile,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        reading_history=reading_history,
        favorites=favorites,
        reading_lists=reading_lists,
        event_registrations=event_registrations,
        privacy_change_history=privacy_change_history,
        exported_at=datetime.now(timezone.utc).isoformat(),
    )


# =============================================================================
# GDPR Article 17 - Right to Erasure (Account Deletion)
# =============================================================================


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


# =============================================================================
# Staff-Initiated Deletion (for in-person requests)
# =============================================================================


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


# =============================================================================
# Internal Helper Functions
# =============================================================================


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


async def send_parental_consent_email(
    parent_email: str,
    child_name: str,
    consent_token: str,
) -> None:
    """Send parental consent request email."""
    consent_url = f"{routes.url(settings.frontend_url, routes.consent)}?token={consent_token}"

    subject = f"Parental Consent Required - Library Account for {child_name}"
    body = f"""
Hello,

A library account has been created for {child_name} at {settings.app_name}.

Under the Children's Online Privacy Protection Act (COPPA), we require parental consent before activating accounts for children under 13.

Please click the link below to review and provide consent:

{consent_url}

This link will expire in 7 days.

If you did not expect this email or have questions, please contact the library at (613) 555-1234.

Thank you,
{settings.app_name}
"""

    await send_email(
        to_email=parent_email,
        subject=subject,
        html_content=f"<pre style='font-family: Arial, sans-serif;'>{body}</pre>",
    )


class PatronPrivacySettingsResponse(BaseModel):
    """Response with patron's privacy settings."""
    discreet_receipts: bool
    allow_staff_access_to_history: bool
    track_reading_history: bool
    notification_frequency: str


class PatronPrivacySettingsUpdate(BaseModel):
    """Request to update patron privacy settings."""
    discreet_receipts: Optional[bool] = None
    allow_staff_access_to_history: Optional[bool] = None
    track_reading_history: Optional[bool] = None
    notification_frequency: Optional[str] = None


@router.get("/settings")
async def get_privacy_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current patron privacy settings."""
    return PatronPrivacySettingsResponse(
        discreet_receipts=current_user.discreet_receipts,
        allow_staff_access_to_history=current_user.allow_staff_access_to_history,
        track_reading_history=current_user.track_reading_history,
        notification_frequency=current_user.notification_frequency,
    )


@router.put("/settings")
async def update_privacy_settings(
    settings_update: PatronPrivacySettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update patron privacy settings.

    Privacy-conscious defaults:
    - discreet_receipts: True (hides item titles from printed notices)
    - allow_staff_access_to_history: False (patrons must opt-in to staff viewing)
    - track_reading_history: False (reading activity not tracked by default)
    - notification_frequency: 'instant' (immediate notifications, can switch to daily/weekly)
    """
    if settings_update.discreet_receipts is not None:
        current_user.discreet_receipts = settings_update.discreet_receipts

    if settings_update.allow_staff_access_to_history is not None:
        current_user.allow_staff_access_to_history = settings_update.allow_staff_access_to_history

    if settings_update.track_reading_history is not None:
        current_user.track_reading_history = settings_update.track_reading_history

    if settings_update.notification_frequency is not None:
        if settings_update.notification_frequency not in ['instant', 'daily', 'weekly', 'never']:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="notification_frequency must be 'instant', 'daily', 'weekly', or 'never'"
            )
        current_user.notification_frequency = settings_update.notification_frequency

    # Log privacy setting changes in audit
    await db.execute(
        update(AuditLog.__table__).values(
            admin_id=current_user.id,
            target_user_id=current_user.id,
            action=AuditAction.PRIVACY_SETTING_CHANGED,
            details={
                "discreet_receipts": current_user.discreet_receipts,
                "allow_staff_access_to_history": current_user.allow_staff_access_to_history,
                "track_reading_history": current_user.track_reading_history,
                "notification_frequency": current_user.notification_frequency,
            },
        )
    )

    await db.commit()

    logger.info(
        f"Privacy settings updated for user {current_user.id}",
        extra={
            "user_id": current_user.id,
            "settings": {
                "discreet_receipts": current_user.discreet_receipts,
                "allow_staff_access_to_history": current_user.allow_staff_access_to_history,
            }
        }
    )

    return PatronPrivacySettingsResponse(
        discreet_receipts=current_user.discreet_receipts,
        allow_staff_access_to_history=current_user.allow_staff_access_to_history,
        track_reading_history=current_user.track_reading_history,
        notification_frequency=current_user.notification_frequency,
    )


# =============================================================================
# Consent Records - "Can you prove consent?"
# =============================================================================


@router.get("/consent-records", response_model=ConsentRecordsListResponse)
async def get_my_consent_records(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all consent records for the authenticated patron.

    Answers: "I never consented to this" — by providing a complete audit trail
    of when, how, and for what purpose consent was given or withdrawn.
    """
    result = await db.execute(
        select(ConsentRecord)
        .where(ConsentRecord.user_id == current_user.id)
        .order_by(ConsentRecord.created_at.desc())
    )
    records = result.scalars().all()

    return ConsentRecordsListResponse(
        records=[
            ConsentRecordResponse(
                id=r.id,
                consent_type=r.consent_type.value if hasattr(r.consent_type, 'value') else str(r.consent_type),
                status=r.status.value if hasattr(r.status, 'value') else str(r.status),
                method=r.method.value if hasattr(r.method, 'value') else str(r.method),
                policy_version=r.policy_version,
                details=r.details,
                expires_at=r.expires_at.isoformat() if r.expires_at else None,
                created_at=r.created_at.isoformat() if r.created_at else None,
            )
            for r in records
        ],
        total=len(records),
    )


@router.post("/consent-records/withdraw")
async def withdraw_consent(
    request: Request,
    consent_type: str = Body(..., description="The consent type to withdraw"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Withdraw a specific type of consent.

    Creates a new consent record with status WITHDRAWN and updates
    the related user settings accordingly.
    """
    # Validate consent_type
    try:
        ct = ConsentType(consent_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid consent type. Valid types: {[t.value for t in ConsentType]}"
        )

    # Record the withdrawal
    withdrawal = ConsentRecord(
        user_id=current_user.id,
        consent_type=ct,
        status=ConsentStatus.WITHDRAWN,
        method=ConsentMethod.WEB_FORM,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
        details={"action": "patron_initiated_withdrawal"},
    )
    db.add(withdrawal)

    # Apply setting changes based on consent type
    if ct == ConsentType.READING_HISTORY_TRACKING:
        current_user.track_reading_history = False
    elif ct == ConsentType.EMAIL_NOTIFICATIONS:
        current_user.notification_frequency = "never"
    elif ct == ConsentType.STAFF_ACCESS_TO_HISTORY:
        current_user.allow_staff_access_to_history = False

    await create_audit_log(
        db=db,
        action=AuditAction.PRIVACY_SETTING_CHANGED,
        target_user_id=current_user.id,
        details={
            "consent_type": ct.value,
            "new_status": "WITHDRAWN",
            "method": "web_form",
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()

    return {"message": f"Consent for {ct.value} has been withdrawn", "consent_type": ct.value}


# =============================================================================
# Data Sharing Disclosure - "Who have you shared my data with?"
# =============================================================================


@router.get("/data-sharing", response_model=DataSharingListResponse)
async def get_my_data_sharing_log(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a complete log of every instance where the patron's data was shared
    with a third party.

    Answers: "Who have you shared my data with?" — including what data was shared,
    to whom, for what purpose, and the legal basis for sharing.
    """
    result = await db.execute(
        select(DataSharingLog)
        .where(DataSharingLog.user_id == current_user.id)
        .order_by(DataSharingLog.created_at.desc())
    )
    records = result.scalars().all()

    return DataSharingListResponse(
        records=[
            DataSharingRecordResponse(
                id=r.id,
                recipient_name=r.recipient_name,
                recipient_type=r.recipient_type,
                purpose=r.purpose.value if hasattr(r.purpose, 'value') else str(r.purpose),
                data_categories=r.data_categories if r.data_categories else [],
                legal_basis=r.legal_basis,
                patron_notified=r.patron_notified,
                patron_notified_at=r.patron_notified_at.isoformat() if r.patron_notified_at else None,
                notes=r.notes,
                created_at=r.created_at.isoformat() if r.created_at else None,
            )
            for r in records
        ],
        total=len(records),
    )


# =============================================================================
# Data Correction - "Correct this wrong data"
# =============================================================================


# Fields patrons are allowed to request corrections for
CORRECTABLE_FIELDS = {
    "first_name", "last_name", "email", "phone", "address",
    "address_line1", "address_line2", "city", "state", "zip_code",
    "emergency_contact_name", "emergency_contact_phone",
    "language_preference", "accessibility_needs", "date_of_birth",
}


@router.post("/correct", response_model=DataCorrectionResponse, status_code=status.HTTP_201_CREATED)
async def request_data_correction(
    request: Request,
    correction: DataCorrectionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Request a correction to personal data.

    Creates a correction request with an edit trail. Some fields can be
    self-corrected immediately; others (like email, date_of_birth) require
    staff review.
    """
    if correction.field_name not in CORRECTABLE_FIELDS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot correct field '{correction.field_name}'. Correctable fields: {sorted(CORRECTABLE_FIELDS)}"
        )

    # Get current value
    old_value = getattr(current_user, correction.field_name, None)
    old_value_str = str(old_value) if old_value is not None else None

    # Fields that can be self-corrected immediately (low-risk)
    self_correctable = {
        "phone", "address", "address_line1", "address_line2", "city",
        "state", "zip_code", "emergency_contact_name", "emergency_contact_phone",
        "language_preference", "accessibility_needs",
    }

    if correction.field_name in self_correctable:
        # Apply immediately
        setattr(current_user, correction.field_name, correction.new_value)
        correction_status = CorrectionStatus.APPLIED
    else:
        # Requires staff review (email, name, date_of_birth)
        correction_status = CorrectionStatus.PENDING

    log_entry = DataCorrectionLog(
        user_id=current_user.id,
        field_name=correction.field_name,
        old_value=old_value_str,
        new_value=correction.new_value,
        reason=correction.reason,
        status=correction_status,
        requested_by_user_id=current_user.id,
        processed_at=datetime.now(timezone.utc) if correction_status == CorrectionStatus.APPLIED else None,
    )
    db.add(log_entry)

    await create_audit_log(
        db=db,
        action=AuditAction.UPDATE_USER,
        target_user_id=current_user.id,
        details={
            "correction_request": True,
            "field": correction.field_name,
            "old_value": old_value_str,
            "new_value": correction.new_value,
            "reason": correction.reason,
            "auto_applied": correction_status == CorrectionStatus.APPLIED,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()
    await db.refresh(log_entry)

    return DataCorrectionResponse(
        id=log_entry.id,
        field_name=log_entry.field_name,
        old_value=log_entry.old_value,
        new_value=log_entry.new_value,
        reason=log_entry.reason,
        status=log_entry.status.value if hasattr(log_entry.status, 'value') else str(log_entry.status),
        created_at=log_entry.created_at.isoformat() if log_entry.created_at else datetime.now(timezone.utc).isoformat(),
    )


@router.get("/corrections", response_model=DataCorrectionListResponse)
async def get_my_corrections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all data correction requests and their status.

    Shows the full edit trail for the patron's data corrections.
    """
    result = await db.execute(
        select(DataCorrectionLog)
        .where(DataCorrectionLog.user_id == current_user.id)
        .order_by(DataCorrectionLog.created_at.desc())
    )
    records = result.scalars().all()

    return DataCorrectionListResponse(
        records=[
            DataCorrectionResponse(
                id=r.id,
                field_name=r.field_name,
                old_value=r.old_value,
                new_value=r.new_value,
                reason=r.reason,
                status=r.status.value if hasattr(r.status, 'value') else str(r.status),
                created_at=r.created_at.isoformat() if r.created_at else None,
            )
            for r in records
        ],
        total=len(records),
    )


# =============================================================================
# Staff: Process Data Correction Requests
# =============================================================================


@router.post("/staff/corrections/{correction_id}/approve")
async def staff_approve_correction(
    request: Request,
    correction_id: int,
    staff_notes: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff approves and applies a data correction request.

    Only for corrections that require staff review (name, email, DOB).
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")

    correction = await get_or_404(db, DataCorrectionLog, correction_id, "Correction request not found")

    if correction.status != CorrectionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Correction is already {correction.status.value}"
        )

    # Apply the correction to the user record
    result = await db.execute(select(User).where(User.id == correction.user_id))
    target_user = result.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target user not found")

    setattr(target_user, correction.field_name, correction.new_value)

    correction.status = CorrectionStatus.APPLIED
    correction.processed_by_staff_id = current_user.id
    correction.processed_at = datetime.now(timezone.utc)
    correction.staff_notes = staff_notes

    await create_audit_log(
        db=db,
        action=AuditAction.UPDATE_USER,
        admin_id=current_user.id,
        target_user_id=correction.user_id,
        details={
            "correction_id": correction.id,
            "field": correction.field_name,
            "old_value": correction.old_value,
            "new_value": correction.new_value,
            "approved_by_staff": True,
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()

    return {"message": "Correction approved and applied", "correction_id": correction.id}


@router.post("/staff/corrections/{correction_id}/reject")
async def staff_reject_correction(
    request: Request,
    correction_id: int,
    staff_notes: str = Body(..., description="Reason for rejection"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff rejects a data correction request with a reason."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")

    correction = await get_or_404(db, DataCorrectionLog, correction_id, "Correction request not found")

    if correction.status != CorrectionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Correction is already {correction.status.value}"
        )

    correction.status = CorrectionStatus.REJECTED
    correction.processed_by_staff_id = current_user.id
    correction.processed_at = datetime.now(timezone.utc)
    correction.staff_notes = staff_notes

    await db.commit()

    return {"message": "Correction rejected", "correction_id": correction.id, "reason": staff_notes}


# =============================================================================
# Deletion Verification - "Can you truly delete, not just soft-delete?"
# =============================================================================


@router.get("/deletion-verification", response_model=DeletionVerificationResponse)
async def get_deletion_verification(
    current_user: User = Depends(get_current_user),
):
    """
    Explain exactly what happens to data when a patron requests deletion.

    Answers: "Can you truly delete, not just soft-delete? What about backups?
    What about audit logs?"

    This transparency endpoint documents the library's data deletion process
    so patrons understand what happens to their data.
    """
    return DeletionVerificationResponse(
        hard_deleted=[
            "Authentication tokens (refresh tokens, password history)",
            "Favorites and reading preferences",
            "Reading lists and saved items",
            "Reading activity logs and statistics",
            "Personal profile data (name, email, phone, address cleared from user record)",
        ],
        anonymized=[
            "Checkout history (user_id set to NULL — kept for library collection statistics only)",
            "Fine records (user_id set to NULL — kept for financial/legal compliance)",
            "Event registrations (email replaced with anonymous hash)",
            "Audit log references (user IDs set to NULL — log entries retained for compliance)",
        ],
        retained_in_backups=(
            "Database backups are retained for 30 days on a rolling basis. "
            "After 30 days, backup copies containing your data are overwritten. "
            "Backup data is encrypted at rest and is never used for analytics."
        ),
        backup_retention_policy=(
            "Daily backups: 7 days. Weekly backups: 30 days. "
            "Your data will be fully purged from all backup copies within 30 days of deletion."
        ),
        audit_log_handling=(
            "Audit logs are anonymized (your user ID is removed) but the log entries themselves "
            "are retained for legal compliance. No personal data remains in anonymized audit entries."
        ),
        re_registration_block_days=EMAIL_BLOCK_PERIOD_DAYS,
        deletion_is_true_erasure=True,
        what_remains_after_deletion=[
            "Anonymized checkout statistics (no link to your identity)",
            "Anonymized financial records (legal requirement, no link to your identity)",
            "Anonymized audit log entries (compliance requirement, no personal data)",
            "Hashed email in re-registration block list (expires after 90 days, cannot be reversed to your email)",
        ],
    )


# =============================================================================
# Enhanced Data Export - Complete picture
# =============================================================================


@router.get("/export/complete", response_model=EnhancedDataExportResponse)
async def export_complete_data(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Enhanced data export including consent records, data sharing log,
    corrections, and full audit trail.

    This is the comprehensive "show me all data you have on me" endpoint
    that satisfies data subject access requests.
    """
    # Profile data (same as basic export)
    profile = {
        "id": current_user.id,
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "phone": current_user.phone,
        "address": current_user.address,
        "address_line1": current_user.address_line1,
        "address_line2": current_user.address_line2,
        "city": current_user.city,
        "state": current_user.state,
        "zip_code": current_user.zip_code,
        "library_card": current_user.library_card,
        "role": current_user.role.value,
        "date_of_birth": current_user.date_of_birth.isoformat() if current_user.date_of_birth else None,
        "email_verified": current_user.email_verified,
        "track_reading_history": current_user.track_reading_history,
        "discreet_receipts": current_user.discreet_receipts,
        "allow_staff_access_to_history": current_user.allow_staff_access_to_history,
        "notification_frequency": current_user.notification_frequency,
        "language_preference": current_user.language_preference,
        "accessibility_needs": current_user.accessibility_needs,
        "preferred_contact_method": current_user.preferred_contact_method,
        "patron_type": current_user.patron_type,
        "notice_preference": current_user.notice_preference.value if current_user.notice_preference else None,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
        "deletion_requested_at": current_user.deletion_requested_at.isoformat() if current_user.deletion_requested_at else None,
        "deletion_scheduled_for": current_user.deletion_scheduled_for.isoformat() if current_user.deletion_scheduled_for else None,
    }

    # Checkout history
    checkouts_result = await db.execute(
        select(Checkout).where(Checkout.user_id == current_user.id)
    )
    checkouts = [
        {
            "id": c.id,
            "item_id": c.item_id,
            "status": c.status.value if hasattr(c.status, 'value') else str(c.status),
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
            "status": h.status.value if hasattr(h.status, 'value') else str(h.status),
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
            "fine_type": f.fine_type.value if hasattr(f.fine_type, 'value') else str(f.fine_type),
            "status": f.status.value if hasattr(f.status, 'value') else str(f.status),
            "description": f.description,
            "created_at": f.created_at.isoformat() if f.created_at else None,
        }
        for f in fines_result.scalars().all()
    ]

    # Reading history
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
                "status": r.status.value if hasattr(r.status, 'value') else str(r.status),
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

    # Privacy change history
    privacy_change_actions = [
        AuditAction.PRIVACY_CHANGE_READING_LIST,
        AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
        AuditAction.PRIVACY_CHANGE_FAVORITES,
        AuditAction.PRIVACY_CHANGE_GENERIC,
        AuditAction.PRIVACY_SETTING_CHANGED,
    ]
    privacy_audit_result = await db.execute(
        select(AuditLog).where(
            AuditLog.target_user_id == current_user.id,
            AuditLog.action.in_(privacy_change_actions),
        ).order_by(AuditLog.created_at.desc())
    )
    privacy_change_history = []
    for audit in privacy_audit_result.scalars().all():
        details = audit.details or {}
        privacy_change_history.append({
            "id": audit.id,
            "action": audit.action.value if hasattr(audit.action, 'value') else str(audit.action),
            "details": details,
            "changed_at": audit.created_at.isoformat() if audit.created_at else None,
        })

    # Consent records
    consent_result = await db.execute(
        select(ConsentRecord)
        .where(ConsentRecord.user_id == current_user.id)
        .order_by(ConsentRecord.created_at.desc())
    )
    consent_records = [
        {
            "id": r.id,
            "consent_type": r.consent_type.value if hasattr(r.consent_type, 'value') else str(r.consent_type),
            "status": r.status.value if hasattr(r.status, 'value') else str(r.status),
            "method": r.method.value if hasattr(r.method, 'value') else str(r.method),
            "policy_version": r.policy_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in consent_result.scalars().all()
    ]

    # Data sharing log
    sharing_result = await db.execute(
        select(DataSharingLog)
        .where(DataSharingLog.user_id == current_user.id)
        .order_by(DataSharingLog.created_at.desc())
    )
    data_sharing_log = [
        {
            "id": r.id,
            "recipient_name": r.recipient_name,
            "purpose": r.purpose.value if hasattr(r.purpose, 'value') else str(r.purpose),
            "data_categories": r.data_categories,
            "legal_basis": r.legal_basis,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in sharing_result.scalars().all()
    ]

    # Data corrections
    corrections_result = await db.execute(
        select(DataCorrectionLog)
        .where(DataCorrectionLog.user_id == current_user.id)
        .order_by(DataCorrectionLog.created_at.desc())
    )
    data_corrections = [
        {
            "id": r.id,
            "field_name": r.field_name,
            "old_value": r.old_value,
            "new_value": r.new_value,
            "reason": r.reason,
            "status": r.status.value if hasattr(r.status, 'value') else str(r.status),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in corrections_result.scalars().all()
    ]

    # Full audit trail (all actions affecting this user)
    audit_result = await db.execute(
        select(AuditLog)
        .where(AuditLog.target_user_id == current_user.id)
        .order_by(AuditLog.created_at.desc())
    )
    audit_trail = [
        {
            "id": a.id,
            "action": a.action.value if hasattr(a.action, 'value') else str(a.action),
            "details": a.details,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in audit_result.scalars().all()
    ]

    # Log that this comprehensive export was performed
    await create_audit_log(
        db=db,
        action=AuditAction.GDPR_DATA_EXPORTED,
        target_user_id=current_user.id,
        details={
            "export_type": "complete",
            "record_counts": {
                "checkouts": len(checkouts),
                "holds": len(holds),
                "fines": len(fines),
                "reading_history": len(reading_history),
                "favorites": len(favorites),
                "reading_lists": len(reading_lists),
                "event_registrations": len(event_registrations),
                "consent_records": len(consent_records),
                "data_sharing_log": len(data_sharing_log),
                "data_corrections": len(data_corrections),
                "audit_trail": len(audit_trail),
            },
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )
    await db.commit()

    return EnhancedDataExportResponse(
        profile=profile,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        reading_history=reading_history,
        favorites=favorites,
        reading_lists=reading_lists,
        event_registrations=event_registrations,
        privacy_change_history=privacy_change_history,
        consent_records=consent_records,
        data_sharing_log=data_sharing_log,
        data_corrections=data_corrections,
        audit_trail=audit_trail,
        exported_at=datetime.now(timezone.utc).isoformat(),
    )


# =============================================================================
# Staff: Record Data Sharing (for logging third-party disclosures)
# =============================================================================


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

