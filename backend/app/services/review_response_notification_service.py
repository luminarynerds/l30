"""
Notification service for review responses.

Sends notifications when authors/staff respond to reviews.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.user import User
from ..models.notification import NotificationQueue, NotificationStatus, NotificationType
from ..models.review_response import (
    CannabisStrainReviewResponse,
    EbookReviewResponse,
    EventReviewResponse,
    IndieEbookReview,
)
from ..models.cannabis_strain import StrainReview
from ..models.event_review import EventReview

logger = logging.getLogger(__name__)


class ReviewResponseNotificationService:
    """Service for sending notifications on review responses."""

    @staticmethod
    async def notify_cannabis_response_created(
        db: AsyncSession,
        response: CannabisStrainReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """
        Send notification when author responds to a cannabis review.

        Notifies the reviewer who left the original review.
        """
        try:
            # Get the review and its author
            review = await db.get(StrainReview, response.review_id)
            if not review:
                logger.warning(f"Review {response.review_id} not found for notification")
                return None

            # Get the reviewer user
            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                logger.warning(f"Reviewer {review.user_id} not found for notification")
                return None

            # Create notification queue entry
            subject = f"New Response to Your Review"
            message = f"{responder.full_name} responded to your cannabis review: '{review.title or 'Untitled'}'"

            notification = NotificationQueue(
                user_id=reviewer.id,
                notification_type=NotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                message=message,
                status=NotificationStatus.PENDING,
            )

            db.add(notification)
            await db.flush()

            logger.info(
                f"Created notification queue entry for cannabis review response {response.id} "
                f"to user {reviewer.id} ({reviewer.email})"
            )

            return notification

        except Exception as e:
            logger.error(
                f"Failed to create notification for cannabis response {response.id}: {str(e)}"
            )
            return None

    @staticmethod
    async def notify_ebook_response_created(
        db: AsyncSession,
        response: EbookReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """
        Send notification when author responds to an ebook review.

        Notifies the reviewer who left the original review.
        """
        try:
            # Get the review and its author
            review = await db.get(IndieEbookReview, response.review_id)
            if not review:
                logger.warning(f"Review {response.review_id} not found for notification")
                return None

            # Don't notify if review is anonymous
            if review.is_anonymous:
                logger.info(
                    f"Skipping notification for anonymous review {review.id}"
                )
                return None

            # Get the reviewer user
            reviewer = await db.get(User, review.user_id)
            if not reviewer:
                logger.warning(f"Reviewer {review.user_id} not found for notification")
                return None

            # Create notification queue entry
            subject = f"New Response to Your Book Review"
            message = f"{responder.full_name} responded to your review of '{review.title or 'Untitled'}'"

            notification = NotificationQueue(
                user_id=reviewer.id,
                notification_type=NotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                message=message,
                status=NotificationStatus.PENDING,
            )

            db.add(notification)
            await db.flush()

            logger.info(
                f"Created notification queue entry for ebook review response {response.id} "
                f"to user {reviewer.id} ({reviewer.email})"
            )

            return notification

        except Exception as e:
            logger.error(
                f"Failed to create notification for ebook response {response.id}: {str(e)}"
            )
            return None

    @staticmethod
    async def notify_event_response_created(
        db: AsyncSession,
        response: EventReviewResponse,
        responder: User,
    ) -> Optional[NotificationQueue]:
        """
        Send notification when staff responds to an event review.

        Notifies the patron who left the original review.
        """
        try:
            # Get the review
            review = await db.get(EventReview, response.review_id)
            if not review:
                logger.warning(f"Review {response.review_id} not found for notification")
                return None

            # Find user by email
            user_query = select(User).where(User.email == review.patron_email)
            user_result = await db.execute(user_query)
            reviewer = user_result.scalar()

            if not reviewer:
                logger.warning(
                    f"Reviewer with email {review.patron_email} not found for notification"
                )
                return None

            # Create notification queue entry
            subject = f"New Response to Your Event Review"
            message = f"The library staff responded to your event review"

            notification = NotificationQueue(
                user_id=reviewer.id,
                notification_type=NotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                message=message,
                status=NotificationStatus.PENDING,
            )

            db.add(notification)
            await db.flush()

            logger.info(
                f"Created notification queue entry for event review response {response.id} "
                f"to user {reviewer.id} ({reviewer.email})"
            )

            return notification

        except Exception as e:
            logger.error(
                f"Failed to create notification for event response {response.id}: {str(e)}"
            )
            return None

    @staticmethod
    async def notify_response_updated(
        db: AsyncSession,
        response_id: int,
        review_type: str,
    ) -> Optional[NotificationQueue]:
        """
        Send notification when a response is edited.
        """
        try:
            # Get the appropriate response model
            if review_type == "cannabis":
                response = await db.get(CannabisStrainReviewResponse, response_id)
                review = await db.get(StrainReview, response.review_id)
                message_prefix = "cannabis review"
            elif review_type == "ebook":
                response = await db.get(EbookReviewResponse, response_id)
                review = await db.get(IndieEbookReview, response.review_id)
                if review.is_anonymous:
                    return None  # Don't notify for anonymous reviews
                message_prefix = "book review"
            elif review_type == "event":
                response = await db.get(EventReviewResponse, response_id)
                review = await db.get(EventReview, response.review_id)
                message_prefix = "event review"
            else:
                logger.error(f"Unknown review type: {review_type}")
                return None

            if not response or not review:
                return None

            # Get reviewer
            if review_type == "event":
                user_query = select(User).where(User.email == review.patron_email)
                user_result = await db.execute(user_query)
                reviewer = user_result.scalar()
            else:
                reviewer = await db.get(User, review.user_id)

            if not reviewer:
                return None

            # Get responder
            responder = await db.get(User, response.author_id)
            if not responder:
                return None

            # Create notification queue entry
            subject = "Response Updated"
            message = f"{responder.full_name} edited their response to your {message_prefix}"

            notification = NotificationQueue(
                user_id=reviewer.id,
                notification_type=NotificationType.REVIEW_RESPONSE,
                recipient_email=reviewer.email,
                subject=subject,
                message=message,
                status=NotificationStatus.PENDING,
            )

            db.add(notification)
            await db.flush()

            logger.info(
                f"Created update notification queue entry for {review_type} review response {response_id}"
            )

            return notification

        except Exception as e:
            logger.error(f"Failed to create update notification: {str(e)}")
            return None
