# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from app.core.logging import get_logger
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.notification import NotificationType as DBNotificationType
from ...models.user import User, email_blind_hash
from .base import BaseNotificationService

logger = get_logger(__name__)


class ReviewNotificationService(BaseNotificationService):
    @staticmethod
    async def notify_event_response_created(
        db: AsyncSession, response, responder: User
    ) -> Optional[object]:
        from ...models.event_review import EventReview

        try:
            review = await db.get(EventReview, response.review_id)
            if not review:
                return None

            user_query = select(User).where(User.email_hash == email_blind_hash(review.patron_email))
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
        except Exception as e:  # noqa: BLE001  # notification dispatch boundary - failure must not break response handler
            logger.error(f"Failed to create notification for event response {response.id}: {str(e)}")
            return None
