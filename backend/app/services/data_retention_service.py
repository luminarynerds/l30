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
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import and_, delete, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_deletion_complete_email
from ..models.audit_log import AuditAction, AuditLog
from ..models.circulation import Checkout, Hold
from ..models.event_registration import EventRegistration
from ..models.favorite import Favorite
from ..models.fine import Fine
from ..models.reading import ReadingLog, ReadingStats
from ..models.reading_list import ReadingList
from ..models.privacy_ledger import ConsentRecord, DataCorrectionLog, DataSharingLog
from ..models.user import DeletedEmail, PasswordHistory, RefreshToken, User

logger = logging.getLogger(__name__)
settings = get_settings()

# Retention periods (configurable)
REFRESH_TOKEN_CLEANUP_DAYS = 30  # Remove expired/revoked tokens after 30 days
PASSWORD_HISTORY_KEEP_COUNT = 5  # Keep only last 5 passwords
CONSENT_TOKEN_CLEANUP_DAYS = 30  # Remove expired consent tokens after 30 days
INACTIVE_ACCOUNT_YEARS = 3  # Archive accounts inactive for 3 years
CHECKOUT_ANONYMIZE_YEARS = 7  # Anonymize checkout records after 7 years
EMAIL_BLOCK_PERIOD_DAYS = 90  # Re-registration block period


def hash_email_for_block(email: str) -> str:
    """Hash email address for storage in deleted_emails table.

    Uses SHA-256 with a salt derived from the app secret.
    This allows checking if an email was deleted without storing the actual email.
    """
    salt = settings.secret_key[:16] if hasattr(settings, 'secret_key') else "lsc-email-salt"
    salted = f"{salt}:{email.lower().strip()}"
    return hashlib.sha256(salted.encode()).hexdigest()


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
    # Get all users with password history
    users_result = await db.execute(
        select(PasswordHistory.user_id).distinct()
    )
    user_ids = [row[0] for row in users_result.all()]

    total_deleted = 0

    for user_id in user_ids:
        # Get IDs of entries to keep (most recent N)
        keep_result = await db.execute(
            select(PasswordHistory.id)
            .where(PasswordHistory.user_id == user_id)
            .order_by(PasswordHistory.created_at.desc())
            .limit(PASSWORD_HISTORY_KEEP_COUNT)
        )
        keep_ids = [row[0] for row in keep_result.all()]

        if keep_ids:
            # Delete entries not in the keep list
            result = await db.execute(
                delete(PasswordHistory).where(
                    and_(
                        PasswordHistory.user_id == user_id,
                        PasswordHistory.id.notin_(keep_ids),
                    )
                )
            )
            total_deleted += result.rowcount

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


async def process_scheduled_deletions(db: AsyncSession) -> int:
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
            user_role = user.role.value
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
    Delete all personal data for a user.

    DELETED:
    - Authentication tokens and password history
    - Personal preferences and settings
    - Holds (cancelled first)
    - Favorites
    - Reading lists
    - Reading logs and stats
    - Event registrations

    ANONYMIZED (user_id set to NULL):
    - Checkout history (preserved for library statistics)
    - Fine records (legal/financial requirement)
    - Audit logs (preserved for compliance)
    """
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
    await db.execute(delete(EventRegistration).where(EventRegistration.user_id == user_id))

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


async def anonymize_old_checkouts(db: AsyncSession) -> int:
    """
    Anonymize checkout records older than the retention period.

    Removes the user_id link but keeps the checkout record for library statistics.
    Only anonymizes returned checkouts.

    Returns:
        Number of records anonymized
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=CHECKOUT_ANONYMIZE_YEARS * 365)

    result = await db.execute(
        update(Checkout)
        .where(
            and_(
                Checkout.user_id.isnot(None),
                Checkout.returned_at.isnot(None),
                Checkout.returned_at < cutoff,
            )
        )
        .values(user_id=None)
    )

    anonymized_count = result.rowcount
    if anonymized_count > 0:
        logger.info(f"Anonymized {anonymized_count} old checkout records")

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
                # No recent tokens
                or_(
                    RefreshToken.id.is_(None),
                    RefreshToken.created_at < cutoff,
                ),
                # No recent checkouts
                or_(
                    Checkout.id.is_(None),
                    Checkout.checked_out_at < cutoff,
                ),
            )
        )
    )

    inactive_ids = [row[0] for row in inactive_result.all()]

    # For now, just log these - actual archival would need policy decision
    if inactive_ids:
        logger.info(f"Found {len(inactive_ids)} potentially inactive accounts for review")

    return len(inactive_ids)


async def run_all_retention_jobs(db: AsyncSession) -> dict:
    """
    Run all data retention jobs.

    Returns summary of actions taken.
    """
    results = {
        "refresh_tokens_deleted": 0,
        "password_history_cleaned": 0,
        "consent_tokens_cleared": 0,
        "email_blocks_cleaned": 0,
        "scheduled_deletions_processed": 0,
        "checkouts_anonymized": 0,
        "inactive_accounts_flagged": 0,
    }

    try:
        results["refresh_tokens_deleted"] = await cleanup_expired_refresh_tokens(db)
        results["password_history_cleaned"] = await cleanup_excess_password_history(db)
        results["consent_tokens_cleared"] = await cleanup_expired_consent_tokens(db)
        results["email_blocks_cleaned"] = await cleanup_expired_email_blocks(db)
        results["scheduled_deletions_processed"] = await process_scheduled_deletions(db)
        results["checkouts_anonymized"] = await anonymize_old_checkouts(db)
        results["inactive_accounts_flagged"] = await flag_inactive_accounts(db)

        await db.commit()
        logger.info(f"Data retention jobs completed: {results}")

        # #12: Emit per-type deletion counters for monitoring
        try:
            from ..core.metrics import increment
            for key, count in results.items():
                if count > 0:
                    increment("data_retention_records_deleted", {"type": key}, count)
        except Exception:
            logger.debug("Failed to emit data retention deletion metrics")
            pass

    except Exception as e:
        await db.rollback()
        logger.error(f"Data retention jobs failed: {e}")
        raise

    return results
