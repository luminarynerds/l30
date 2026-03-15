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



@router.post("/unsubscribe")
async def process_unsubscribe(
    unsubscribe_req: UnsubscribeRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Process an unsubscribe request.

    This is the one-click unsubscribe endpoint for CAN-SPAM compliance.
    It works without authentication using the token from the email.
    """
    result = await unsubscribe_service.process_unsubscribe(
        db=db,
        token=unsubscribe_req.token,
        reason=unsubscribe_req.reason,
        feedback=unsubscribe_req.feedback,
    )

    if not result["success"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.get("error", "Failed to process unsubscribe request"),
        )

    return result


@router.get("/unsubscribe")
async def one_click_unsubscribe(
    token: str = Query(..., description="Unsubscribe token from email"),
    db: AsyncSession = Depends(get_db),
):
    """
    One-click unsubscribe (GET endpoint for email clients).

    Some email clients support one-click unsubscribe via GET request.
    This endpoint handles that case.
    """
    result = await unsubscribe_service.process_unsubscribe(
        db=db,
        token=token,
        reason=UnsubscribeReason.ONE_CLICK,
    )

    if not result["success"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.get("error", "Failed to process unsubscribe request"),
        )

    return {
        "message": "You have been successfully unsubscribed",
        **result,
    }


@router.get("/preferences")
async def get_preferences_by_token(
    token: str = Query(..., description="Token from email"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get email preferences using a token.

    This allows users to view and manage their preferences
    directly from email links without logging in.
    """
    preferences = await unsubscribe_service.get_subscription_status(db, token)

    if not preferences:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired token",
        )

    # Get available interest categories
    cats_result = await db.execute(
        select(InterestCategory)
        .where(InterestCategory.is_active == True)
        .order_by(InterestCategory.display_order, InterestCategory.name)
    )
    categories = cats_result.scalars().all()

    return {
        **preferences,
        "available_interests": [
            InterestCategoryResponse.model_validate(c) for c in categories
        ],
    }


@router.put("/preferences")
async def update_preferences_by_token(
    prefs: PreferencesUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Update email preferences using a token.

    Allows users to manage preferences from email links.
    """
    # Verify token
    result = await db.execute(
        select(EmailUnsubscribeToken).where(
            EmailUnsubscribeToken.token == prefs.token
        )
    )
    token_record = result.scalar_one_or_none()

    if not token_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired token",
        )

    email = token_record.email

    # Find subscription
    sub_result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.email == email.lower()
        )
    )
    subscription = sub_result.scalar_one_or_none()

    if not subscription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subscription not found",
        )

    # Update subscription
    if prefs.newsletter_enabled is not None:
        if prefs.newsletter_enabled:
            subscription.status = SubscriptionStatus.ACTIVE
            subscription.unsubscribed_at = None
        else:
            subscription.status = SubscriptionStatus.UNSUBSCRIBED
            subscription.unsubscribed_at = datetime.now(timezone.utc)

    if prefs.frequency:
        subscription.frequency = prefs.frequency

    # Update interests if provided
    if prefs.interest_ids is not None:
        # Remove existing
        await db.execute(
            delete(SubscriberInterest).where(
                SubscriberInterest.subscription_id == subscription.id
            )
        )

        # Add new
        for interest_id in prefs.interest_ids:
            interest = SubscriberInterest(
                subscription_id=subscription.id,
                category_id=interest_id,
            )
            db.add(interest)

    await db.commit()

    return {"message": "Preferences updated successfully"}


