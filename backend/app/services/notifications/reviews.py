# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Review Notification Service.

Handles notifications for review responses across different content types:
ebook reviews and event reviews.
"""

import logging
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.notification import NotificationType as DBNotificationType
from ...models.user import User
from .base import BaseNotificationService

logger = logging.getLogger(__name__)


class ReviewNotificationService(BaseNotificationService):
    """
    Service for review response notifications.

    Handles notifications when authors or staff respond to
    ebook or event reviews.
    """
    @staticmethod
    async def notify_event_response_created(
        db: AsyncSession, response, responder: User
    ) -> Optional[object]:
        """Send notification when staff responds to an event review."""
        from ...models.event_review import EventReview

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

            service = ReviewNotificationService()
            return await service.queue_notification(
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
