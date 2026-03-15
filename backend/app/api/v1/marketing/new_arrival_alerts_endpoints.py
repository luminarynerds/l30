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



@router.get("/alerts")
async def list_my_alerts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's new arrival alerts."""
    result = await db.execute(
        select(NewArrivalAlert)
        .where(
            NewArrivalAlert.user_id == current_user.id,
            NewArrivalAlert.is_active == True,
        )
        .order_by(NewArrivalAlert.created_at.desc())
    )
    alerts = result.scalars().all()

    alerts_data = []
    for alert in alerts:
        category_name = None
        if alert.category_id:
            cat_result = await db.execute(
                select(InterestCategory).where(InterestCategory.id == alert.category_id)
            )
            category = cat_result.scalar_one_or_none()
            category_name = category.name if category else None

        alerts_data.append({
            "id": alert.id,
            "category_id": alert.category_id,
            "category_name": category_name,
            "search_query": alert.search_query,
            "author_name": alert.author_name,
            "series_name": alert.series_name,
            "delivery_method": alert.delivery_method,
            "frequency": alert.frequency.value,
            "created_at": alert.created_at.isoformat() if alert.created_at else None,
        })

    return {"alerts": alerts_data}


@router.post("/alerts", status_code=status.HTTP_201_CREATED)
async def create_arrival_alert(
    alert_request: NewArrivalAlertRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new arrival alert."""
    # Must have at least one filter criteria
    if not any([
        alert_request.category_id,
        alert_request.search_query,
        alert_request.author_name,
        alert_request.series_name,
    ]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one filter criteria is required (category, search query, author, or series)",
        )

    # Verify category exists if provided
    if alert_request.category_id:
        cat_result = await db.execute(
            select(InterestCategory).where(
                InterestCategory.id == alert_request.category_id,
                InterestCategory.is_active == True,
            )
        )
        if not cat_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )

    alert = NewArrivalAlert(
        user_id=current_user.id,
        category_id=alert_request.category_id,
        search_query=alert_request.search_query,
        author_name=alert_request.author_name,
        series_name=alert_request.series_name,
        delivery_method=alert_request.delivery_method,
        frequency=alert_request.frequency,
    )

    db.add(alert)
    await db.commit()
    await db.refresh(alert)

    return {
        "message": "Alert created successfully",
        "alert_id": alert.id,
    }


@router.get("/alerts/{alert_id}")
async def get_arrival_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get details of a new arrival alert."""
    result = await db.execute(
        select(NewArrivalAlert).where(
            NewArrivalAlert.id == alert_id,
            NewArrivalAlert.user_id == current_user.id,
        )
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found",
        )

    return {
        "id": alert.id,
        "category_id": alert.category_id,
        "search_query": alert.search_query,
        "author_name": alert.author_name,
        "series_name": alert.series_name,
        "delivery_method": alert.delivery_method,
        "frequency": alert.frequency,
        "is_active": alert.is_active,
        "created_at": alert.created_at,
    }


@router.delete("/alerts/{alert_id}")
async def delete_arrival_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a new arrival alert."""
    result = await db.execute(
        select(NewArrivalAlert).where(
            NewArrivalAlert.id == alert_id,
            NewArrivalAlert.user_id == current_user.id,
        )
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found",
        )

    alert.is_active = False
    await db.commit()

    return {"message": "Alert deleted successfully"}


