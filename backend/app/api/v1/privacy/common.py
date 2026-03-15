"""Privacy module shared schemas, constants, and helper functions."""

import hashlib
import logging
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import and_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....models.audit_log import AuditAction, AuditLog
from ....models.circulation import Checkout, Hold
from ....models.fine import Fine
from ....models.user import DeletedEmail, User

settings = get_settings()
logger = logging.getLogger(__name__)

# Constants
DELETION_GRACE_PERIOD_DAYS = 30
EMAIL_BLOCK_PERIOD_DAYS = 90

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

