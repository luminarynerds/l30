"""
Review Response Notification Service (Unified Facade)

Sends notifications when authors/staff respond to reviews.
Now delegates to unified_notification_service.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.user import User
from ..models.notification import NotificationQueue, NotificationStatus, NotificationType as DBNotificationType
from ..models.review_response import (
    CannabisStrainReviewResponse,
    EbookReviewResponse,
    EventReviewResponse,
    IndieEbookReview,
)
from ..models.cannabis_strain import StrainReview
from ..models.event_review import EventReview
from .unified_notification_service import notification_service

logger = logging.getLogger(__name__)


class ReviewResponseNotificationService:
    """Service for sending notifications on review responses."""

    @staticmethod
    async def notify_cannabis_response_created(
        db: AsyncSession,
        response: CannabisStrainReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """Send notification when author responds to a cannabis review."""
        try:
            review = await db.get(StrainReview, response.review_id)
            if not review:
                return None

            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                return None

            subject = "New Response to Your Review"
            html = f"<p>{responder.full_name} responded to your cannabis review: '{review.title or 'Untitled'}'</p>"

            return await notification_service.queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={
                    "responder_name": responder.full_name,
                    "review_title": review.title or "Untitled",
                },
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for cannabis response {response.id}: {str(e)}")
            return None

    @staticmethod
    async def notify_ebook_response_created(
        db: AsyncSession,
        response: EbookReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """Send notification when author responds to an ebook review."""
        try:
            review = await db.get(IndieEbookReview, response.review_id)
            if not review or review.is_anonymous:
                return None

            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                return None

            subject = "New Response to Your Book Review"
            html = f"<p>{responder.full_name} responded to your review of '{review.title or 'Untitled'}'</p>"

            return await notification_service.queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={
                    "responder_name": responder.full_name,
                    "book_title": review.title,
                },
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for ebook response {response.id}: {str(e)}")
            return None

    @staticmethod
    async def notify_event_response_created(
        db: AsyncSession,
        response: EventReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """Send notification when staff responds to an event review."""
        try:
            review = await db.get(EventReview, response.review_id)
            if not review:
                return None

            user_query = select(User).where(User.email == review.patron_email)
            user_result = await db.execute(user_query)
            reviewer = user_result.scalar()

            if not reviewer:
                return None

            subject = "New Response to Your Event Review"
            html = "<p>The library staff responded to your event review</p>"

            return await notification_service.queue_notification(
                user_id=reviewer.id,
                notification_type=DBNotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                html_body=html,
                context_data={"responder_name": responder.full_name},
                db=db,
            )
        except Exception as e:
            logger.error(f"Failed to create notification for event response {response.id}: {str(e)}")
            return None
