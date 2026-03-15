"""
Marketing Communication API Endpoints

Handles:
- Newsletter subscription (signup, confirmation, unsubscribe)
- Interest-based mailing lists
- New arrival alerts by category
- Email preference management
- Unsubscribe processing (CAN-SPAM compliance)
"""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select, and_, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.email import (
    send_newsletter_double_optin_email,
    send_newsletter_welcome_email,
    send_interest_confirmation_email,
)
from ....core.logging import get_logger
from ....models.marketing import (
    EmailUnsubscribeToken,
    InterestCategory,
    MarketingConsentSource,
    NewArrivalAlert,
    NewsletterFrequency,
    NewsletterSubscription,
    SubscriberInterest,
    SubscriptionStatus,
    UnsubscribeReason,
)
from ....models.user import User
from ....services.unsubscribe_service import unsubscribe_service
from ..auth import get_current_user, get_optional_user

settings = get_settings()
logger = get_logger(__name__)

router = APIRouter()



@router.get("/newsletter/subscribe", status_code=status.HTTP_201_CREATED)
@router.post("/newsletter/subscribe", status_code=status.HTTP_201_CREATED)
async def subscribe_to_newsletter(
    request: Request,
    signup: NewsletterSignupRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """
    Subscribe to the newsletter.

    Implements double opt-in for GDPR compliance:
    1. Creates pending subscription
    2. Sends confirmation email
    3. Subscription becomes active when confirmed

    If user is logged in, links subscription to their account.
    """
    email = signup.email.lower()

    # Check if already subscribed
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.email == email
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        if existing.status == SubscriptionStatus.ACTIVE:
            return {
                "message": "You're already subscribed to our newsletter",
                "status": "already_subscribed",
            }
        elif existing.status == SubscriptionStatus.UNSUBSCRIBED:
            # Allow re-subscription
            existing.status = SubscriptionStatus.ACTIVE
            existing.unsubscribed_at = None
            existing.unsubscribe_reason = None
            existing.double_optin_token = secrets.token_urlsafe(32)
            existing.double_optin_sent_at = datetime.now(timezone.utc)
            existing.double_optin_confirmed_at = None
            existing.consent_given = True
            existing.consent_date = datetime.now(timezone.utc)
            existing.consent_source = signup.consent_source

            await db.commit()

            # Send double opt-in email
            await send_newsletter_double_optin_email(
                to_email=email,
                first_name=existing.first_name or "",
                confirmation_token=existing.double_optin_token,
            )

            return {
                "message": "We've sent a confirmation email. Please check your inbox.",
                "status": "confirmation_sent",
            }

    # Get client IP for consent tracking
    client_ip = request.client.host if request.client else None

    # Create new subscription
    subscription = NewsletterSubscription(
        user_id=current_user.id if current_user else None,
        email=email,
        first_name=signup.first_name or (current_user.first_name if current_user else None),
        last_name=signup.last_name or (current_user.last_name if current_user else None),
        status=SubscriptionStatus.ACTIVE,
        frequency=signup.frequency,
        consent_given=True,
        consent_date=datetime.now(timezone.utc),
        consent_source=signup.consent_source,
        consent_ip_address=client_ip,
        double_optin_token=secrets.token_urlsafe(32),
        double_optin_sent_at=datetime.now(timezone.utc),
    )

    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)

    # Add interests if provided
    if signup.interest_ids:
        for interest_id in signup.interest_ids:
            interest = SubscriberInterest(
                subscription_id=subscription.id,
                category_id=interest_id,
            )
            db.add(interest)
        await db.commit()

    # Send double opt-in email
    await send_newsletter_double_optin_email(
        to_email=email,
        first_name=subscription.first_name or "",
        confirmation_token=subscription.double_optin_token,
    )

    logger.info(
        "Newsletter signup initiated",
        extra={"email": email[:3] + "***", "source": signup.consent_source.value},
    )

    return {
        "message": "We've sent a confirmation email. Please check your inbox to complete your subscription.",
        "status": "confirmation_sent",
    }


@router.get("/newsletter/confirm")
@router.post("/newsletter/confirm")
async def confirm_newsletter_subscription(
    confirm: NewsletterConfirmRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Confirm newsletter subscription (double opt-in).

    Completes the subscription process and sends welcome email.
    """
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.double_optin_token == confirm.token
        )
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired confirmation token",
        )

    if subscription.double_optin_confirmed_at:
        return {
            "message": "Your subscription is already confirmed",
            "status": "already_confirmed",
        }

    # Check token age (7 days max)
    if subscription.double_optin_sent_at:
        token_age = datetime.now(timezone.utc) - subscription.double_optin_sent_at
        if token_age > timedelta(days=7):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Confirmation token has expired. Please sign up again.",
            )

    # Confirm subscription
    subscription.double_optin_confirmed_at = datetime.now(timezone.utc)
    subscription.double_optin_token = None  # Clear token after use
    await db.commit()

    # Generate unsubscribe URLs
    unsubscribe_token = await unsubscribe_service.generate_unsubscribe_token(
        db=db,
        email=subscription.email,
        email_type="newsletter",
        user_id=subscription.user_id,
    )
    unsubscribe_url = unsubscribe_service.generate_unsubscribe_url(unsubscribe_token)
    preferences_url = unsubscribe_service.generate_preferences_url(unsubscribe_token)

    # Send welcome email
    await send_newsletter_welcome_email(
        to_email=subscription.email,
        first_name=subscription.first_name or "",
        unsubscribe_url=unsubscribe_url,
        preferences_url=preferences_url,
    )

    logger.info(
        "Newsletter subscription confirmed",
        extra={"email": subscription.email[:3] + "***"},
    )

    return {
        "message": "Welcome! Your subscription is now active.",
        "status": "confirmed",
    }


@router.get("/newsletter/status")
async def get_newsletter_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's newsletter subscription status."""
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.user_id == current_user.id
        )
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        # Check by email
        result = await db.execute(
            select(NewsletterSubscription).where(
                NewsletterSubscription.email == current_user.email.lower()
            )
        )
        subscription = result.scalar_one_or_none()

    if not subscription:
        return {
            "subscribed": False,
            "status": None,
        }

    # Get interests
    interests_result = await db.execute(
        select(InterestCategory)
        .join(SubscriberInterest)
        .where(SubscriberInterest.subscription_id == subscription.id)
    )
    interests = interests_result.scalars().all()

    return {
        "subscribed": subscription.is_active,
        "status": subscription.status.value,
        "frequency": subscription.frequency.value,
        "confirmed": subscription.is_confirmed,
        "interests": [
            InterestCategoryResponse.model_validate(i) for i in interests
        ],
    }


@router.get("/newsletter/unsubscribe")
@router.delete("/newsletter/unsubscribe")
async def unsubscribe_from_newsletter(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unsubscribe current user from newsletter."""
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.user_id == current_user.id
        )
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        result = await db.execute(
            select(NewsletterSubscription).where(
                NewsletterSubscription.email == current_user.email.lower()
            )
        )
        subscription = result.scalar_one_or_none()

    if subscription:
        subscription.status = SubscriptionStatus.UNSUBSCRIBED
        subscription.unsubscribed_at = datetime.now(timezone.utc)
        await db.commit()

    return {"message": "You have been unsubscribed from the newsletter"}


