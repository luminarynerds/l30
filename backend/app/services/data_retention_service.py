# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Data Retention Service

Implements automated data retention policies:
- Purge expired refresh tokens
- Purge old password history beyond retention limit
- Process scheduled account deletions (GDPR Article 17)
- Anonymize old checkout records
- Clean up expired parental consent tokens
- Clean up expired email re-registration blocks

These jobs should be run periodically via the scheduler.
"""

import hashlib
import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import and_, delete, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_deletion_complete_email
from ..models.attendance import AttendanceCheckIn, AttendanceSession
from ..models.audit_log import AuditAction, AuditLog
from ..models.cipa_compliance import ComputerSession
from ..models.circulation import Checkout, Hold
from ..models.computer import ComputerReservation
from ..models.equipment import EquipmentCheckout
from ..models.event import Event
from ..models.event_registration import EventRegistration
from ..models.event_review import EventReview
from ..models.favorite import Favorite
from ..models.fine import Fine
from ..models.reading import ReadingLog, ReadingLogEntry, ReadingRegistration, ReadingStats
from ..models.reading_list import ReadingList
from ..models.privacy_ledger import ConsentRecord, DataCorrectionLog, DataSharingLog
from ..models.room import RoomQueue, RoomReservation, RoomWaitlist
from ..models.user import DeletedEmail, PasswordHistory, RefreshToken, User, UserRole, COPPA_AGE_THRESHOLD
from ..models.database_subscription import DatabaseAccessLog
from ..models.staff_safety import DataRetentionPolicy
from ..models.law_enforcement_request import LawEnforcementRequest, WorkflowStatus
from ..models.compliance_tracking import COPPACompliance

logger = logging.getLogger(__name__)
settings = get_settings()

# Retention periods (configurable)
REFRESH_TOKEN_CLEANUP_DAYS = 30  # Remove expired/revoked tokens after 30 days
PASSWORD_HISTORY_KEEP_COUNT = 5  # Keep only last 5 passwords
CONSENT_TOKEN_CLEANUP_DAYS = 30  # Remove expired consent tokens after 30 days
INACTIVE_ACCOUNT_YEARS = 3  # Archive accounts inactive for 3 years
CHECKOUT_ANONYMIZE_YEARS = 7  # Anonymize checkout records after 7 years
EMAIL_BLOCK_PERIOD_DAYS = 90  # Re-registration block period
ACCESS_LOG_RETENTION_DAYS = int(os.getenv("DATABASE_ACCESS_LOG_RETENTION_DAYS", "365"))
DEFAULT_MINOR_RETENTION_MONTHS = 12  # COPPA default if no COPPACompliance record exists


def hash_email_for_block(email: str) -> str:
    """Hash email address for storage in deleted_emails table.

    Uses SHA-256 with a salt derived from the app secret.
    This allows checking if an email was deleted without storing the actual email.
    """
    salt = settings.secret_key[:16] if hasattr(settings, 'secret_key') else "lsc-email-salt"
    salted = f"{salt}:{email.lower().strip()}"
    return hashlib.sha256(salted.encode()).hexdigest()


async def _get_minor_retention_months(db: AsyncSession) -> int:
    """Query COPPACompliance for minor_data_retention_months.

    Returns the configured value or DEFAULT_MINOR_RETENTION_MONTHS if no record exists.
    """
    result = await db.execute(
        select(COPPACompliance.minor_data_retention_months).limit(1)
    )
    value = result.scalar_one_or_none()
    return value if value is not None else DEFAULT_MINOR_RETENTION_MONTHS


async def _get_minor_patron_ids(db: AsyncSession) -> set[int]:
    """Return IDs of patrons who are currently minors.

    A patron is considered a minor if:
    - Their role is CHILD, OR
    - Their date_of_birth indicates age < COPPA_AGE_THRESHOLD (13)

    Patrons who aged up (role transitioned to PATRON) are NOT included --
    their records get the standard adult retention period.
    """
    from datetime import date

    today = date.today()
    coppa_cutoff = today.replace(year=today.year - COPPA_AGE_THRESHOLD)

    result = await db.execute(
        select(User.id).where(
            and_(
                User.is_active == True,
                or_(
                    User.role == UserRole.CHILD.value,
                    and_(
                        User.date_of_birth.isnot(None),
                        User.date_of_birth > coppa_cutoff,
                    ),
                ),
            )
        )
    )
    return {row[0] for row in result.all()}


async def _get_minor_patron_emails(db: AsyncSession, minor_ids: set[int]) -> set[str]:
    """Return lowercased emails for a set of minor patron IDs."""
    if not minor_ids:
        return set()
    result = await db.execute(
        select(func.lower(User.email)).where(User.id.in_(minor_ids))
    )
    return {row[0] for row in result.all() if row[0]}


async def cleanup_expired_refresh_tokens(db: AsyncSession) -> int:
    """
    Remove expired and revoked refresh tokens.

    Tokens are kept for a grace period after expiry/revocation for audit purposes,
    then permanently deleted to reduce database size and PII exposure.

    Returns:
        Number of tokens deleted
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=REFRESH_TOKEN_CLEANUP_DAYS)

    result = await db.execute(
        delete(RefreshToken).where(
            or_(
                # Expired tokens past grace period
                and_(
                    RefreshToken.expires_at.isnot(None),
                    RefreshToken.expires_at < cutoff,
                ),
                # Revoked tokens past grace period
                and_(
                    RefreshToken.revoked_at.isnot(None),
                    RefreshToken.revoked_at < cutoff,
                ),
            )
        )
    )

    deleted_count = result.rowcount
    if deleted_count > 0:
        logger.info(f"Cleaned up {deleted_count} expired/revoked refresh tokens")

    return deleted_count


async def cleanup_excess_password_history(db: AsyncSession) -> int:
    """
    Remove password history entries beyond the retention limit.

    Keeps only the most recent PASSWORD_HISTORY_KEEP_COUNT passwords per user.

    Returns:
        Number of entries deleted
    """
    # Bulk delete excess password history using a window function subquery
    from sqlalchemy import func as sa_func, over

    # Subquery: rank each entry per user by recency
    ranked = (
        select(
            PasswordHistory.id,
            sa_func.row_number()
            .over(
                partition_by=PasswordHistory.user_id,
                order_by=PasswordHistory.created_at.desc(),
            )
            .label("rn"),
        )
    ).subquery()

    # Find IDs to delete (rank > keep count)
    ids_to_delete = select(ranked.c.id).where(ranked.c.rn > PASSWORD_HISTORY_KEEP_COUNT)

    result = await db.execute(
        delete(PasswordHistory).where(PasswordHistory.id.in_(ids_to_delete))
    )
    total_deleted = result.rowcount

    if total_deleted > 0:
        logger.info(f"Cleaned up {total_deleted} excess password history entries")

    return total_deleted


async def cleanup_expired_consent_tokens(db: AsyncSession) -> int:
    """
    Clear expired parental consent tokens from pending child accounts.

    Does not delete the accounts - just clears the expired tokens.
    Accounts remain in pending state and can request new consent emails.

    Returns:
        Number of tokens cleared
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=CONSENT_TOKEN_CLEANUP_DAYS)

    result = await db.execute(
        update(User)
        .where(
            and_(
                User.parental_consent_token.isnot(None),
                User.parental_consent_token_expires.isnot(None),
                User.parental_consent_token_expires < cutoff,
            )
        )
        .values(
            parental_consent_token=None,
            parental_consent_token_expires=None,
        )
    )

    cleared_count = result.rowcount
    if cleared_count > 0:
        logger.info(f"Cleared {cleared_count} expired parental consent tokens")

    return cleared_count


async def cleanup_expired_email_blocks(db: AsyncSession) -> int:
    """
    Remove expired email re-registration blocks.

    After the blocking period (90 days), records are deleted to minimize data retention.

    Returns:
        Number of blocks removed
    """
    now = datetime.now(timezone.utc)

    result = await db.execute(
        delete(DeletedEmail).where(DeletedEmail.block_expires_at < now)
    )

    deleted_count = result.rowcount
    if deleted_count > 0:
        logger.info(f"Cleaned up {deleted_count} expired email re-registration blocks")

    return deleted_count


async def process_scheduled_deletions(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> int:
    """
    Process accounts scheduled for deletion that have passed their deletion date.

    This performs the GDPR Article 17 deletion for accounts that requested deletion
    with a grace period:
    1. Send final confirmation email
    2. Record email for 90-day re-registration block
    3. Create anonymized audit log entry
    4. Delete/anonymize user data
    5. Delete user account

    Returns:
        Number of accounts deleted
    """
    now = datetime.now(timezone.utc)

    # Find accounts scheduled for deletion
    result = await db.execute(
        select(User).where(
            and_(
                User.deletion_scheduled_for.isnot(None),
                User.deletion_scheduled_for <= now,
            )
        )
    )
    users_to_delete = result.scalars().all()

    deleted_count = 0

    for user in users_to_delete:
        try:
            # Skip patrons with active litigation holds
            if user.id in held_patron_ids:
                logger.warning(
                    "Skipping deletion of user %d - active litigation hold",
                    user.id,
                )
                continue

            # Check if user still has unpaid fines or active checkouts
            # (They may have accrued during the grace period)
            fines_result = await db.execute(
                select(Fine).where(
                    Fine.user_id == user.id,
                    Fine.amount > Fine.amount_paid,
                )
            )
            if fines_result.scalars().first():
                logger.warning(f"Skipping deletion of user {user.id} - unpaid fines acquired during grace period")
                # Clear the deletion request so staff can review
                user.deletion_requested_at = None
                user.deletion_scheduled_for = None
                continue

            checkouts_result = await db.execute(
                select(Checkout).where(
                    Checkout.user_id == user.id,
                    Checkout.status.in_(["active", "overdue"]),
                )
            )
            if checkouts_result.scalars().first():
                logger.warning(f"Skipping deletion of user {user.id} - active checkouts")
                # Clear the deletion request so staff can review
                user.deletion_requested_at = None
                user.deletion_scheduled_for = None
                continue

            # Store info needed for post-deletion tasks
            user_email = user.email
            user_first_name = user.first_name
            user_role = str(user.role)
            account_age = (now - user.created_at).days if user.created_at else None

            # Record email for 90-day re-registration block
            await _record_deleted_email(
                db=db,
                email=user_email,
                deletion_type="scheduled",
            )

            # Create anonymized audit log entry BEFORE deleting user
            audit_entry = AuditLog(
                admin_id=None,  # System automated
                target_user_id=None,  # Anonymized - don't reference deleted user
                action=AuditAction.GDPR_DELETION_COMPLETED,
                details={
                    "deletion_type": "scheduled_automatic",
                    "user_role": user_role,
                    "account_age_days": account_age,
                    "grace_period_completed": True,
                },
                ip_address=None,
                user_agent="DataRetentionService/1.0",
            )
            db.add(audit_entry)

            # Perform deletion
            await _delete_user_data(db, user.id)

            deleted_count += 1
            logger.info(f"Processed scheduled deletion for user {user.id}")

            # Send final confirmation email (best effort, after commit)
            try:
                await send_deletion_complete_email(user_email, user_first_name)
            except Exception as email_error:
                logger.warning(f"Failed to send deletion confirmation email: {email_error}")

        except Exception as e:
            logger.error(f"Error processing deletion for user {user.id}: {e}")
            continue

    return deleted_count


async def _record_deleted_email(
    db: AsyncSession,
    email: str,
    deletion_type: str,
    staff_id: Optional[int] = None,
) -> None:
    """Record a deleted email to prevent re-registration for 90 days."""
    email_hash = hash_email_for_block(email)
    now = datetime.now(timezone.utc)

    # Check if already exists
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


async def _delete_user_data(db: AsyncSession, user_id: int) -> None:
    """
    Delete all personal data for a user (GDPR Article 17).

    DELETED (records lose meaning without the patron):
    - Authentication tokens and password history
    - Personal preferences and settings
    - Holds (cancelled first)
    - Favorites
    - Reading lists
    - Reading logs and stats
    - Event registrations (matched on patron_email — table has no user_id)
    - Event reviews (matched on patron_email)
    - Room reservations, room waitlist entries, room queue entries
    - Equipment checkouts

    ANONYMIZED (foreign key / PII fields nulled, record retained for stats):
    - Checkout history (preserved for library statistics)
    - Fine records (legal/financial requirement)
    - Audit logs (preserved for compliance)
    - Attendance check-ins (preserved for program attendance counts)
    - Computer reservations and computer sessions (preserved for usage stats / CIPA)
    """
    # Look up the user's email so we can clean up tables keyed on patron_email
    # rather than user_id (events, reviews use email-only identifiers).
    email_result = await db.execute(select(User.email).where(User.id == user_id))
    user_email = email_result.scalar_one_or_none()

    # Delete tokens and history
    await db.execute(delete(RefreshToken).where(RefreshToken.user_id == user_id))
    await db.execute(delete(PasswordHistory).where(PasswordHistory.user_id == user_id))

    # Cancel and delete holds
    await db.execute(
        update(Hold)
        .where(Hold.user_id == user_id)
        .values(status="cancelled")
    )
    await db.execute(delete(Hold).where(Hold.user_id == user_id))

    # Delete user content
    await db.execute(delete(Favorite).where(Favorite.user_id == user_id))
    await db.execute(delete(ReadingList).where(ReadingList.user_id == user_id))
    await db.execute(delete(ReadingLog).where(ReadingLog.user_id == user_id))
    await db.execute(delete(ReadingStats).where(ReadingStats.user_id == user_id))

    # Event registrations and reviews are keyed on patron_email (no user_id column).
    # Use a case-insensitive match so capitalization differences don't leave PII behind.
    if user_email:
        normalized_email = user_email.lower()
        await db.execute(
            delete(EventRegistration).where(
                func.lower(EventRegistration.patron_email) == normalized_email
            )
        )
        await db.execute(
            delete(EventReview).where(
                func.lower(EventReview.patron_email) == normalized_email
            )
        )

    # Delete room-related records — these lose meaning without the patron.
    await db.execute(delete(RoomWaitlist).where(RoomWaitlist.patron_id == user_id))
    await db.execute(delete(RoomQueue).where(RoomQueue.patron_id == user_id))
    # Room reservations: anonymize so historical room usage stats stay intact,
    # but strip the patron_id and any contact PII captured for the booking.
    await db.execute(
        update(RoomReservation)
        .where(RoomReservation.patron_id == user_id)
        .values(
            patron_id=None,
            contact_name=None,
            contact_email=None,
            contact_phone=None,
        )
    )

    # Equipment checkouts — delete patron-linked records (FK is SET NULL but the
    # row contains personal lending history, so remove it entirely).
    await db.execute(
        delete(EquipmentCheckout).where(EquipmentCheckout.user_id == user_id)
    )

    # Anonymize attendance check-ins so program/event attendance counts remain
    # accurate without retaining patron identifiers or guest contact details.
    await db.execute(
        update(AttendanceCheckIn)
        .where(AttendanceCheckIn.patron_id == user_id)
        .values(patron_id=None, guest_name=None, guest_email=None, guest_phone=None)
    )

    # Anonymize computer reservations and sessions (kept for usage stats /
    # CIPA reporting, but strip patron link and guest PII).
    await db.execute(
        update(ComputerReservation)
        .where(ComputerReservation.patron_id == user_id)
        .values(
            patron_id=None,
            guest_name=None,
            guest_email=None,
            guest_phone=None,
        )
    )
    await db.execute(
        update(ComputerSession)
        .where(ComputerSession.patron_id == user_id)
        .values(patron_id=None)
    )

    # Anonymize checkout and fine history (keep for library statistics and legal requirements)
    await db.execute(
        update(Checkout)
        .where(Checkout.user_id == user_id)
        .values(user_id=None)
    )
    await db.execute(
        update(Fine)
        .where(Fine.user_id == user_id)
        .values(user_id=None)
    )

    # Anonymize audit logs (keep the log but remove user reference)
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

    # Anonymize privacy ledger records (keep for compliance, remove user link)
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

    # Delete the user
    await db.execute(delete(User).where(User.id == user_id))


async def anonymize_old_checkouts(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> int:
    """
    Anonymize checkout records older than the retention period.

    Removes the user_id link but keeps the checkout record for library statistics.
    Only anonymizes returned checkouts.

    Returns:
        Number of records anonymized
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=CHECKOUT_ANONYMIZE_YEARS * 365)

    conditions = [
        Checkout.user_id.isnot(None),
        Checkout.returned_at.isnot(None),
        Checkout.returned_at < cutoff,
    ]
    if held_patron_ids:
        conditions.append(Checkout.user_id.notin_(held_patron_ids))

    result = await db.execute(
        update(Checkout)
        .where(and_(*conditions))
        .values(user_id=None)
    )

    anonymized_count = result.rowcount
    if anonymized_count > 0:
        logger.info(f"Anonymized {anonymized_count} old checkout records")

    return anonymized_count


async def _anonymize_minor_checkouts(
    db: AsyncSession,
    *,
    minor_ids: set[int],
    retention_months: int,
    held_patron_ids: set[int] = frozenset(),
) -> int:
    """Anonymize checkout records for minor patrons using the shorter COPPA retention period."""
    if not minor_ids:
        return 0

    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_months * 30)
    target_ids = minor_ids - held_patron_ids

    if not target_ids:
        return 0

    conditions = [
        Checkout.user_id.in_(target_ids),
        Checkout.returned_at.isnot(None),
        Checkout.returned_at < cutoff,
    ]

    result = await db.execute(
        update(Checkout)
        .where(and_(*conditions))
        .values(user_id=None)
    )

    count = result.rowcount
    if count > 0:
        logger.info(
            "COPPA minor retention: anonymized %d checkout records (retention=%d months)",
            count,
            retention_months,
        )
    return count


async def anonymize_old_access_logs(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> int:
    """
    Anonymize database access logs older than the retention period.

    Sets user_id to NULL on old records, preserving aggregate
    statistics (subscription_id, is_onsite, access_method, success)
    while removing patron linkage.

    Returns:
        Number of records anonymized
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=ACCESS_LOG_RETENTION_DAYS)

    conditions = [
        DatabaseAccessLog.accessed_at < cutoff,
        DatabaseAccessLog.user_id.isnot(None),
    ]
    if held_patron_ids:
        conditions.append(DatabaseAccessLog.user_id.notin_(held_patron_ids))

    result = await db.execute(
        update(DatabaseAccessLog)
        .where(and_(*conditions))
        .values(user_id=None)
    )

    anonymized_count = result.rowcount
    if anonymized_count > 0:
        logger.info(f"Anonymized {anonymized_count} old database access log records")

    return anonymized_count


async def _anonymize_minor_access_logs(
    db: AsyncSession,
    *,
    minor_ids: set[int],
    retention_months: int,
    held_patron_ids: set[int] = frozenset(),
) -> int:
    """Anonymize database access logs for minor patrons using the shorter COPPA retention period."""
    if not minor_ids:
        return 0

    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_months * 30)
    target_ids = minor_ids - held_patron_ids

    if not target_ids:
        return 0

    conditions = [
        DatabaseAccessLog.user_id.in_(target_ids),
        DatabaseAccessLog.accessed_at < cutoff,
    ]

    result = await db.execute(
        update(DatabaseAccessLog)
        .where(and_(*conditions))
        .values(user_id=None)
    )

    count = result.rowcount
    if count > 0:
        logger.info(
            "COPPA minor retention: anonymized %d database access log records (retention=%d months)",
            count,
            retention_months,
        )
    return count


async def anonymize_old_reading_log_entries(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> int:
    """Anonymize reading program log entries older than the retention period.

    Clears title, author, and notes from ReadingLogEntry records while
    preserving aggregate metrics (minutes, books, pages) for reporting.
    Entries belonging to patrons with active litigation holds are skipped.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=CHECKOUT_ANONYMIZE_YEARS * 365)

    # ReadingLogEntry links to user via ReadingRegistration.
    # Find entry IDs belonging to held patrons so we can exclude them.
    held_entry_ids = set()
    if held_patron_ids:
        held_result = await db.execute(
            select(ReadingLogEntry.id)
            .join(ReadingRegistration, ReadingLogEntry.registration_id == ReadingRegistration.id)
            .where(ReadingRegistration.user_id.in_(held_patron_ids))
        )
        held_entry_ids = {row[0] for row in held_result.all()}

    conditions = [
        ReadingLogEntry.logged_at < cutoff,
        ReadingLogEntry.title.isnot(None),
    ]
    if held_entry_ids:
        conditions.append(ReadingLogEntry.id.notin_(held_entry_ids))

    result = await db.execute(
        update(ReadingLogEntry)
        .where(and_(*conditions))
        .values(title=None, author=None, notes=None, book_cover_url=None)
    )
    anonymized_count = result.rowcount
    held_count = len(held_entry_ids)
    if anonymized_count > 0 or held_count > 0:
        logger.info(
            "Reading log retention: anonymized=%d held=%d (cutoff=%s)",
            anonymized_count, held_count, cutoff.isoformat(),
        )
    return anonymized_count

async def flag_inactive_accounts(db: AsyncSession) -> int:
    """
    Flag accounts inactive for longer than the retention period.

    Does not delete - just marks for review. Staff can then decide
    whether to archive, contact, or delete these accounts.

    Returns:
        Number of accounts flagged
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=INACTIVE_ACCOUNT_YEARS * 365)

    # Find users who haven't logged in (no recent refresh tokens)
    # and haven't had any activity
    inactive_result = await db.execute(
        select(User.id)
        .outerjoin(RefreshToken, RefreshToken.user_id == User.id)
        .outerjoin(Checkout, Checkout.user_id == User.id)
        .where(
            and_(
                User.is_active == True,
                User.deletion_requested_at.is_(None),
                or_(
                    User.updated_at.is_(None),
                    User.updated_at < cutoff,
                ),
            )
        )
        .group_by(User.id)
        .having(
            and_(
                # No recent tokens (max created_at is still old, or no tokens)
                or_(
                    func.count(RefreshToken.id) == 0,
                    func.max(RefreshToken.created_at) < cutoff,
                ),
                # No recent checkouts (max checked_out_at is still old, or no checkouts)
                or_(
                    func.count(Checkout.id) == 0,
                    func.max(Checkout.checked_out_at) < cutoff,
                ),
            )
        )
    )

    inactive_ids = [row[0] for row in inactive_result.all()]

    # For now, just log these - actual archival would need policy decision
    if inactive_ids:
        logger.info(f"Found {len(inactive_ids)} potentially inactive accounts for review")

    return len(inactive_ids)


# Marker used to make event-registration / attendance-checkin anonymization
# idempotent across runs. Any row whose email matches this domain is skipped.
ANONYMIZED_EMAIL_DOMAIN = "@anonymized.invalid"
ANONYMIZED_NAME_PLACEHOLDER = "[anonymized]"
_RETENTION_BATCH_SIZE = 1000


async def anonymize_old_event_registrations(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> dict:
    """Anonymize or delete EventRegistration rows whose event ended long ago.

    PII fields cleared: patron_name, patron_email, patron_phone.
    patron_email is NOT NULL on the model, so when anonymizing we substitute
    a deterministic placeholder of the form "anon-<id>@anonymized.invalid"
    which doubles as our idempotency marker for subsequent runs.

    Operational metadata (status, registered_at, accommodation_*) is left
    intact so per-event aggregate reporting continues to work.

    Returns counts: {"anonymized": N, "deleted": M, "skipped_already_anonymized": K}.
    """
    cfg = get_settings()
    cutoff = datetime.now(timezone.utc) - timedelta(
        days=cfg.event_registration_retention_days
    )

    # Look up emails for patrons under litigation hold so we can exclude
    # their event registrations (which are keyed on patron_email, not user_id).
    held_emails: set[str] = set()
    if held_patron_ids:
        email_result = await db.execute(
            select(func.lower(User.email)).where(User.id.in_(held_patron_ids))
        )
        held_emails = {row[0] for row in email_result.all() if row[0]}

    # Use end_time when available, otherwise fall back to start_time.
    event_time = func.coalesce(Event.end_time, Event.start_time)

    # Candidate rows: joined to events whose effective time is past cutoff.
    base_select = (
        select(EventRegistration.id, EventRegistration.patron_email)
        .join(Event, EventRegistration.event_id == Event.id)
        .where(event_time < cutoff)
    )

    result = await db.execute(base_select)
    rows = result.all()

    anonymized = 0
    deleted = 0
    skipped = 0
    held = 0

    if cfg.retention_anonymize_instead_of_delete:
        # Process in batches to keep transactions reasonably sized.
        to_anonymize: list[int] = []
        for reg_id, email in rows:
            if email and email.endswith(ANONYMIZED_EMAIL_DOMAIN):
                skipped += 1
                continue
            if email and email.lower() in held_emails:
                held += 1
                continue
            to_anonymize.append(reg_id)

        for i in range(0, len(to_anonymize), _RETENTION_BATCH_SIZE):
            chunk = to_anonymize[i : i + _RETENTION_BATCH_SIZE]
            # Per-row update so the email placeholder embeds the row id.
            for reg_id in chunk:
                await db.execute(
                    update(EventRegistration)
                    .where(EventRegistration.id == reg_id)
                    .values(
                        patron_name=ANONYMIZED_NAME_PLACEHOLDER,
                        patron_email=f"anon-{reg_id}{ANONYMIZED_EMAIL_DOMAIN}",
                        patron_phone=None,
                    )
                )
                anonymized += 1
            await db.flush()
    else:
        ids = [
            reg_id for reg_id, email in rows
            if not (email and email.lower() in held_emails)
        ]
        for i in range(0, len(ids), _RETENTION_BATCH_SIZE):
            chunk = ids[i : i + _RETENTION_BATCH_SIZE]
            res = await db.execute(
                delete(EventRegistration).where(EventRegistration.id.in_(chunk))
            )
            deleted += res.rowcount or 0
            await db.flush()
        held = len(rows) - len(ids)

    if held:
        logger.warning(
            "Event-registration retention: %d record(s) skipped due to litigation hold",
            held,
        )
    summary = {
        "anonymized": anonymized,
        "deleted": deleted,
        "skipped_already_anonymized": skipped,
        "skipped_litigation_hold": held,
    }
    if anonymized or deleted:
        logger.info(
            "Event-registration retention: anonymized=%d deleted=%d skipped=%d (cutoff=%s)",
            anonymized,
            deleted,
            skipped,
            cutoff.isoformat(),
        )
    return summary


async def anonymize_old_attendance_records(
    db: AsyncSession, *, held_patron_ids: set[int] = frozenset()
) -> dict:
    """Anonymize or delete AttendanceCheckIn rows from sessions older than the
    configured retention window.

    The model name is AttendanceCheckIn (per backend/app/models/attendance.py).
    PII fields cleared: guest_name, guest_email, guest_phone, library_card_number.
    The check-in's link to the parent session and aggregate counts on the
    session (total_checked_in etc.) are intentionally untouched.

    Cutoff is measured against AttendanceSession.session_date, the canonical
    "when the record happened" field on the session.
    """
    cfg = get_settings()
    cutoff_date = (
        datetime.now(timezone.utc) - timedelta(days=cfg.attendance_record_retention_days)
    ).date()

    base_select = (
        select(
            AttendanceCheckIn.id,
            AttendanceCheckIn.guest_email,
            AttendanceCheckIn.patron_id,
        )
        .join(AttendanceSession, AttendanceCheckIn.session_id == AttendanceSession.id)
        .where(AttendanceSession.session_date < cutoff_date)
    )

    result = await db.execute(base_select)
    rows = result.all()

    anonymized = 0
    deleted = 0
    skipped = 0
    held = 0

    if cfg.retention_anonymize_instead_of_delete:
        to_anonymize: list[int] = []
        for ci_id, email, patron_id in rows:
            # guest_email is nullable here, so a row with NULL email can't be
            # marked already-anonymized via the email domain. We use the
            # marker only when an email is present -- if guest_email is NULL
            # AND guest_name/library_card_number/phone are also empty we
            # still re-issue the update (cheap, idempotent in effect).
            if email and email.endswith(ANONYMIZED_EMAIL_DOMAIN):
                skipped += 1
                continue
            if patron_id and patron_id in held_patron_ids:
                held += 1
                continue
            to_anonymize.append(ci_id)

        for i in range(0, len(to_anonymize), _RETENTION_BATCH_SIZE):
            chunk = to_anonymize[i : i + _RETENTION_BATCH_SIZE]
            for ci_id in chunk:
                await db.execute(
                    update(AttendanceCheckIn)
                    .where(AttendanceCheckIn.id == ci_id)
                    .values(
                        guest_name=None,
                        guest_email=f"anon-{ci_id}{ANONYMIZED_EMAIL_DOMAIN}",
                        guest_phone=None,
                        library_card_number=None,
                    )
                )
                anonymized += 1
            await db.flush()
    else:
        ids = []
        for ci_id, email, patron_id in rows:
            if patron_id and patron_id in held_patron_ids:
                held += 1
                continue
            ids.append(ci_id)
        for i in range(0, len(ids), _RETENTION_BATCH_SIZE):
            chunk = ids[i : i + _RETENTION_BATCH_SIZE]
            res = await db.execute(
                delete(AttendanceCheckIn).where(AttendanceCheckIn.id.in_(chunk))
            )
            deleted += res.rowcount or 0
            await db.flush()

    if held:
        logger.warning(
            "Attendance retention: %d record(s) skipped due to litigation hold",
            held,
        )
    summary = {
        "anonymized": anonymized,
        "deleted": deleted,
        "skipped_already_anonymized": skipped,
        "skipped_litigation_hold": held,
    }
    if anonymized or deleted:
        logger.info(
            "Attendance retention: anonymized=%d deleted=%d skipped=%d (cutoff=%s)",
            anonymized,
            deleted,
            skipped,
            cutoff_date.isoformat(),
        )
    return summary


async def _anonymize_minor_event_registrations(
    db: AsyncSession,
    *,
    minor_emails: set[str],
    retention_months: int,
    held_patron_ids: set[int] = frozenset(),
) -> int:
    """Anonymize event registrations for minor patrons using the shorter COPPA retention period."""
    if not minor_emails:
        return 0

    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_months * 30)
    event_time = func.coalesce(Event.end_time, Event.start_time)

    # Look up emails under litigation hold to exclude
    held_emails: set[str] = set()
    if held_patron_ids:
        email_result = await db.execute(
            select(func.lower(User.email)).where(User.id.in_(held_patron_ids))
        )
        held_emails = {row[0] for row in email_result.all() if row[0]}

    target_emails = minor_emails - held_emails

    if not target_emails:
        return 0

    base_select = (
        select(EventRegistration.id, EventRegistration.patron_email)
        .join(Event, EventRegistration.event_id == Event.id)
        .where(
            event_time < cutoff,
            func.lower(EventRegistration.patron_email).in_(target_emails),
        )
    )

    result = await db.execute(base_select)
    rows = result.all()

    anonymized = 0
    for reg_id, email in rows:
        if email and email.endswith(ANONYMIZED_EMAIL_DOMAIN):
            continue
        await db.execute(
            update(EventRegistration)
            .where(EventRegistration.id == reg_id)
            .values(
                patron_name=ANONYMIZED_NAME_PLACEHOLDER,
                patron_email=f"anon-{reg_id}{ANONYMIZED_EMAIL_DOMAIN}",
                patron_phone=None,
            )
        )
        anonymized += 1

    if anonymized > 0:
        await db.flush()
        logger.info(
            "COPPA minor retention: anonymized %d event registration records (retention=%d months)",
            anonymized,
            retention_months,
        )
    return anonymized


async def _anonymize_minor_attendance_records(
    db: AsyncSession,
    *,
    minor_ids: set[int],
    retention_months: int,
    held_patron_ids: set[int] = frozenset(),
) -> int:
    """Anonymize attendance records for minor patrons using the shorter COPPA retention period."""
    if not minor_ids:
        return 0

    cutoff_date = (
        datetime.now(timezone.utc) - timedelta(days=retention_months * 30)
    ).date()
    target_ids = minor_ids - held_patron_ids

    if not target_ids:
        return 0

    base_select = (
        select(AttendanceCheckIn.id, AttendanceCheckIn.guest_email)
        .join(AttendanceSession, AttendanceCheckIn.session_id == AttendanceSession.id)
        .where(
            AttendanceSession.session_date < cutoff_date,
            AttendanceCheckIn.patron_id.in_(target_ids),
        )
    )

    result = await db.execute(base_select)
    rows = result.all()

    anonymized = 0
    for ci_id, email in rows:
        if email and email.endswith(ANONYMIZED_EMAIL_DOMAIN):
            continue
        await db.execute(
            update(AttendanceCheckIn)
            .where(AttendanceCheckIn.id == ci_id)
            .values(
                guest_name=None,
                guest_email=f"anon-{ci_id}{ANONYMIZED_EMAIL_DOMAIN}",
                guest_phone=None,
                library_card_number=None,
            )
        )
        anonymized += 1

    if anonymized > 0:
        await db.flush()
        logger.info(
            "COPPA minor retention: anonymized %d attendance records (retention=%d months)",
            anonymized,
            retention_months,
        )
    return anonymized


# Map purge job keys to data_retention_policies.data_type values
_JOB_DATA_TYPE_MAP = {
    "refresh_tokens_deleted": "patron_accounts",
    "password_history_cleaned": "patron_accounts",
    "consent_tokens_cleared": "patron_accounts",
    "email_blocks_cleaned": "patron_accounts",
    "scheduled_deletions_processed": "patron_accounts",
    "checkouts_anonymized": "circulation_records",
    "inactive_accounts_flagged": "patron_accounts",
    "access_logs_anonymized": "database_access_logs",
    "reading_logs_anonymized": "reading_programs",
}

# Jobs that anonymize/delete patron-linked records and must respect litigation holds.
_PATRON_SENSITIVE_JOBS = {
    "scheduled_deletions_processed",
    "checkouts_anonymized",
    "access_logs_anonymized",
    "event_registrations_retention",
    "attendance_records_retention",
    "reading_logs_anonymized",
}


async def _get_legal_holds(db: AsyncSession) -> dict[str, bool]:
    """
    Query active data retention policies for legal hold status.

    Returns a dict mapping data_type -> has_legal_hold_exception.
    """
    result = await db.execute(
        select(DataRetentionPolicy.data_type, DataRetentionPolicy.has_legal_hold_exception)
        .where(DataRetentionPolicy.is_active == True)
    )
    return {row.data_type: row.has_legal_hold_exception for row in result.all()}


# Terminal statuses: request is resolved and no longer requires a hold.
_LE_TERMINAL_STATUSES = {
    WorkflowStatus.COMPLETED,
    WorkflowStatus.REJECTED,
    WorkflowStatus.WITHDRAWN,
}


async def get_litigation_hold_patron_ids(db: AsyncSession) -> set[int]:
    """Return patron IDs with active (non-terminal) law enforcement requests.

    Any patron who is the subject of an active law enforcement request must
    not have their records anonymized or deleted until the matter concludes.
    """
    result = await db.execute(
        select(LawEnforcementRequest.patron_id).where(
            and_(
                LawEnforcementRequest.patron_id.isnot(None),
                LawEnforcementRequest.workflow_status.notin_(
                    [s.value for s in _LE_TERMINAL_STATUSES]
                ),
            )
        )
    )
    return {row[0] for row in result.all()}


async def has_active_litigation_hold(db: AsyncSession, patron_id: int) -> bool:
    """Check if a specific patron has an active litigation hold.

    Useful for UI display and pre-deletion checks.
    """
    result = await db.execute(
        select(LawEnforcementRequest.id).where(
            and_(
                LawEnforcementRequest.patron_id == patron_id,
                LawEnforcementRequest.workflow_status.notin_(
                    [s.value for s in _LE_TERMINAL_STATUSES]
                ),
            )
        ).limit(1)
    )
    return result.scalar_one_or_none() is not None


async def run_all_retention_jobs(db: AsyncSession) -> dict:
    """
    Run all data retention jobs.

    Returns summary of actions taken.
    """
    results: dict = {
        "refresh_tokens_deleted": 0,
        "password_history_cleaned": 0,
        "consent_tokens_cleared": 0,
        "email_blocks_cleaned": 0,
        "scheduled_deletions_processed": 0,
        "checkouts_anonymized": 0,
        "inactive_accounts_flagged": 0,
        "event_registrations_retention": {},
        "attendance_records_retention": {},
        "access_logs_anonymized": 0,
        "reading_logs_anonymized": 0,
        "minor_records_anonymized": 0,
    }

    # Query COPPA minor retention period and current minor patron IDs
    minor_retention_months = await _get_minor_retention_months(db)
    minor_ids = await _get_minor_patron_ids(db)
    if minor_ids:
        logger.info(
            "COPPA minor retention: %d minor patron(s), retention=%d months",
            len(minor_ids),
            minor_retention_months,
        )

    jobs = [
        ("refresh_tokens_deleted", cleanup_expired_refresh_tokens),
        ("password_history_cleaned", cleanup_excess_password_history),
        ("consent_tokens_cleared", cleanup_expired_consent_tokens),
        ("email_blocks_cleaned", cleanup_expired_email_blocks),
        ("scheduled_deletions_processed", process_scheduled_deletions),
        ("checkouts_anonymized", anonymize_old_checkouts),
        ("inactive_accounts_flagged", flag_inactive_accounts),
        ("event_registrations_retention", anonymize_old_event_registrations),
        ("attendance_records_retention", anonymize_old_attendance_records),
        ("access_logs_anonymized", anonymize_old_access_logs),
        ("reading_logs_anonymized", anonymize_old_reading_log_entries),
    ]

    # Query legal holds once for all jobs
    legal_holds = await _get_legal_holds(db)

    # Query active law enforcement requests for patron-level litigation holds
    held_patron_ids = await get_litigation_hold_patron_ids(db)
    if held_patron_ids:
        logger.warning(
            "Litigation hold active: %d patron(s) excluded from retention jobs",
            len(held_patron_ids),
        )

    for key, func in jobs:
        try:
            # Check if a legal hold blocks this purge category
            data_type = _JOB_DATA_TYPE_MAP.get(key)
            if data_type and legal_holds.get(data_type, False):
                logger.info(f"Skipping purge for {key}: legal hold active on {data_type}")
                continue

            # Pass litigation-hold patron IDs to jobs that support it
            if key in _PATRON_SENSITIVE_JOBS:
                results[key] = await func(db, held_patron_ids=held_patron_ids)
            else:
                results[key] = await func(db)
            await db.commit()
        except Exception as e:
            await db.rollback()
            logger.warning("Retention job '%s' failed (skipping): %s", key, e)

    # COPPA minor retention: apply shorter retention period for current minors
    if minor_ids:
        minor_total = 0
        minor_emails = await _get_minor_patron_emails(db, minor_ids)

        minor_jobs = [
            ("minor_checkouts", _anonymize_minor_checkouts, {"minor_ids": minor_ids}),
            ("minor_access_logs", _anonymize_minor_access_logs, {"minor_ids": minor_ids}),
            ("minor_event_registrations", _anonymize_minor_event_registrations, {"minor_emails": minor_emails}),
            ("minor_attendance", _anonymize_minor_attendance_records, {"minor_ids": minor_ids}),
        ]

        for label, job_func, kwargs in minor_jobs:
            try:
                count = await job_func(
                    db,
                    retention_months=minor_retention_months,
                    held_patron_ids=held_patron_ids,
                    **kwargs,
                )
                minor_total += count
                await db.commit()
            except Exception as e:
                await db.rollback()
                logger.warning("Minor retention job '%s' failed (skipping): %s", label, e)

        results["minor_records_anonymized"] = minor_total

    logger.info("Data retention jobs completed: %s", results)

    # #12: Emit per-type deletion counters for monitoring
    try:
        from ..core.metrics import increment
        for key, count in results.items():
            if isinstance(count, dict):
                # New retention summaries report multiple sub-counts.
                for subkey, subcount in count.items():
                    if isinstance(subcount, int) and subcount > 0:
                        increment(
                            "data_retention_records_deleted",
                            {"type": f"{key}.{subkey}"},
                            subcount,
                        )
            elif isinstance(count, int) and count > 0:
                increment("data_retention_records_deleted", {"type": key}, count)
    except Exception:
        logger.debug("Failed to emit data retention deletion metrics")

    return results
