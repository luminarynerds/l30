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



class NewsletterSignupRequest(BaseModel):
    """Request to sign up for newsletter"""
    email: EmailStr
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    frequency: NewsletterFrequency = NewsletterFrequency.WEEKLY
    interest_ids: Optional[list[int]] = None
    consent_source: MarketingConsentSource = MarketingConsentSource.NEWSLETTER_FORM


class NewsletterConfirmRequest(BaseModel):
    """Request to confirm newsletter subscription"""
    token: str


class InterestUpdateRequest(BaseModel):
    """Request to update interest preferences"""
    interest_ids: list[int]


class NewArrivalAlertRequest(BaseModel):
    """Request to create a new arrival alert"""
    category_id: Optional[int] = None
    search_query: Optional[str] = Field(None, max_length=500)
    author_name: Optional[str] = Field(None, max_length=255)
    series_name: Optional[str] = Field(None, max_length=255)
    delivery_method: str = Field(default="email", pattern="^(email|sms|both)$")
    frequency: NewsletterFrequency = NewsletterFrequency.WEEKLY


class UnsubscribeRequest(BaseModel):
    """Request to unsubscribe"""
    token: str
    reason: Optional[UnsubscribeReason] = None
    feedback: Optional[str] = Field(None, max_length=1000)


class PreferencesUpdateRequest(BaseModel):
    """Request to update email preferences via token"""
    token: str
    newsletter_enabled: Optional[bool] = None
    frequency: Optional[NewsletterFrequency] = None
    interest_ids: Optional[list[int]] = None


class InterestCategoryResponse(BaseModel):
    """Response for an interest category"""
    id: int
    name: str
    slug: str
    description: Optional[str]
    icon: Optional[str]
    color: Optional[str]
    parent_id: Optional[int]

    class Config:
        from_attributes = True


class NewsletterSubscriptionResponse(BaseModel):
    """Response for newsletter subscription status"""
    email: str
    status: str
    frequency: str
    confirmed: bool
    interests: list[InterestCategoryResponse]


