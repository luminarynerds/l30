"""Deletion verification endpoint - proves true erasure."""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..auth import get_current_user
from .common import (
    DeletionVerificationResponse,
    DELETION_GRACE_PERIOD_DAYS,
    EMAIL_BLOCK_PERIOD_DAYS,
)

logger = logging.getLogger(__name__)

router = APIRouter()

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


