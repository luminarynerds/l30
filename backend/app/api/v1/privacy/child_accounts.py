"""COPPA - Parental consent workflow for child accounts."""

import logging
import secrets
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.email import send_email
from ....core.frontend_routes import routes
from ....models.user import COPPA_AGE_THRESHOLD, User, UserRole
from ..auth import get_current_user
from .common import (
    ChildAccountInfo,
    ChildRegistrationRequest,
    ParentalConsentRequest,
    check_email_blocked,
)

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter()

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

