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


@router.get("/{patron_id}/reset-password", response_model=PasswordResetResponse)
@limiter.limit("10/minute")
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
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    if patron.role != UserRole.PATRON:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Can only reset passwords for patron accounts")

    email_sent = False
    temp_code = None

    # Generate reset token
    reset_token = secrets.token_urlsafe(32)
    patron.reset_token = hash_reset_token(reset_token)
    patron.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=24)

    if reset_request.send_email:
        # Send password reset email
        reset_link = f"{routes.url(settings.frontend_url, routes.reset_password)}?token={reset_token}"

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
        patron.reset_token = hash_reset_token(temp_code)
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
    patron = await get_or_404(db, User, patron_id, "Patron not found")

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




