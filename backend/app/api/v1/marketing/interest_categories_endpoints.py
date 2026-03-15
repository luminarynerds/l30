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



@router.get("/interests", response_model=list[InterestCategoryResponse])
async def list_interest_categories(
    db: AsyncSession = Depends(get_db),
):
    """List all available interest categories."""
    result = await db.execute(
        select(InterestCategory)
        .where(InterestCategory.is_active == True)
        .order_by(InterestCategory.display_order, InterestCategory.name)
    )
    categories = result.scalars().all()

    return [InterestCategoryResponse.model_validate(c) for c in categories]


@router.get("/interests/mine")
async def get_my_interests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's subscribed interests."""
    # Find subscription
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.user_id == current_user.id
        )
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        return {"interests": []}

    # Get interests
    interests_result = await db.execute(
        select(InterestCategory)
        .join(SubscriberInterest)
        .where(SubscriberInterest.subscription_id == subscription.id)
    )
    interests = interests_result.scalars().all()

    return {
        "interests": [
            InterestCategoryResponse.model_validate(i) for i in interests
        ]
    }


@router.put("/interests/mine")
async def update_my_interests(
    request: InterestUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user's interest subscriptions."""
    # Find or create subscription
    result = await db.execute(
        select(NewsletterSubscription).where(
            NewsletterSubscription.user_id == current_user.id
        )
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        # Create subscription linked to user
        subscription = NewsletterSubscription(
            user_id=current_user.id,
            email=current_user.email.lower(),
            first_name=current_user.first_name,
            last_name=current_user.last_name,
            status=SubscriptionStatus.ACTIVE,
            consent_given=True,
            consent_date=datetime.now(timezone.utc),
            consent_source=MarketingConsentSource.ACCOUNT_SETTINGS,
            double_optin_confirmed_at=datetime.now(timezone.utc),  # Skip double opt-in for authenticated users
        )
        db.add(subscription)
        await db.commit()
        await db.refresh(subscription)

    # Remove existing interests
    await db.execute(
        delete(SubscriberInterest).where(
            SubscriberInterest.subscription_id == subscription.id
        )
    )

    # Add new interests
    interest_names = []
    for interest_id in request.interest_ids:
        # Verify interest exists
        cat_result = await db.execute(
            select(InterestCategory).where(
                InterestCategory.id == interest_id,
                InterestCategory.is_active == True,
            )
        )
        category = cat_result.scalar_one_or_none()
        if category:
            interest = SubscriberInterest(
                subscription_id=subscription.id,
                category_id=interest_id,
            )
            db.add(interest)
            interest_names.append(category.name)

    await db.commit()

    # Send confirmation email
    if interest_names:
        unsubscribe_token = await unsubscribe_service.generate_unsubscribe_token(
            db=db,
            email=subscription.email,
            email_type="newsletter",
            user_id=subscription.user_id,
        )
        unsubscribe_url = unsubscribe_service.generate_unsubscribe_url(unsubscribe_token)
        preferences_url = unsubscribe_service.generate_preferences_url(unsubscribe_token)

        await send_interest_confirmation_email(
            to_email=subscription.email,
            first_name=subscription.first_name or "",
            interests=interest_names,
            unsubscribe_url=unsubscribe_url,
            preferences_url=preferences_url,
        )

    return {
        "message": "Your interests have been updated",
        "interests": interest_names,
    }


