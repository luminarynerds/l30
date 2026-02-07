"""
Publishing Domain Service - orchestrates operations that span multiple aggregates.

Domain services handle operations that don't naturally belong to a single aggregate.
For example, publishing an ebook involves both the EbookSubmission aggregate and
catalog integration, while royalty calculation spans submissions and author profiles.
"""

from __future__ import annotations

import uuid
from datetime import date
from decimal import Decimal

from app.domain.publishing.aggregates import EbookSubmission
from app.domain.publishing.repositories import SubmissionRepository, AuthorRepository
from app.domain.publishing.value_objects import (
    SubmissionStatus,
    ReviewDecision,
    ContentRating,
    RoyaltyRate,
)
from app.domain.publishing.events import RoyaltyEarned
from app.domain.shared.events.base import DomainEvent, EventMetadata


class PublishingDomainService:
    """
    Coordinates complex publishing operations that cross aggregate boundaries.

    This service enforces cross-aggregate invariants like author verification
    requirements and royalty calculations.
    """

    def __init__(
        self,
        submission_repo: SubmissionRepository,
        author_repo: AuthorRepository,
    ) -> None:
        self._submission_repo = submission_repo
        self._author_repo = author_repo

    async def submit_ebook(
        self,
        author_id: str,
        title: str,
        genre: str,
        content_rating: ContentRating = ContentRating.GENERAL,
        actor_id: str | None = None,
    ) -> EbookSubmission:
        """
        Submit an ebook for review.

        Validates that the author exists before creating the submission.
        """
        author = await self._author_repo.get_by_id(author_id)
        if author is None:
            raise ValueError(f"Author {author_id} not found")

        submission = EbookSubmission()
        submission_id = str(uuid.uuid4())

        submission.submit(
            submission_id=submission_id,
            author_id=author_id,
            title=title,
            genre=genre,
            content_rating=content_rating,
            actor_id=actor_id,
        )
        await self._submission_repo.save(submission)
        return submission

    async def review_submission(
        self,
        submission_id: str,
        reviewer_id: str,
        decision: ReviewDecision,
        feedback: str = "",
        actor_id: str | None = None,
    ) -> EbookSubmission:
        """
        Record a reviewer's decision on an ebook submission.

        Supports approve, reject, and request_changes decisions.
        """
        submission = await self._submission_repo.get_by_id(submission_id)
        if submission is None:
            raise ValueError(f"Submission {submission_id} not found")

        if decision == ReviewDecision.REQUEST_CHANGES:
            submission.request_changes(
                reviewer_id=reviewer_id,
                feedback=feedback,
                actor_id=actor_id,
            )
        else:
            submission.review(
                reviewer_id=reviewer_id,
                decision=decision,
                feedback=feedback,
                actor_id=actor_id,
            )

        await self._submission_repo.save(submission)
        return submission

    async def publish_ebook(
        self,
        submission_id: str,
        catalog_item_id: str,
        publish_date: date | None = None,
        actor_id: str | None = None,
    ) -> EbookSubmission:
        """
        Publish an approved ebook to the catalog.

        The submission must be in approved status. The catalog_item_id is the
        identifier assigned by the cataloging context.
        """
        submission = await self._submission_repo.get_by_id(submission_id)
        if submission is None:
            raise ValueError(f"Submission {submission_id} not found")

        submission.publish(
            catalog_item_id=catalog_item_id,
            publish_date=publish_date,
            actor_id=actor_id,
        )
        await self._submission_repo.save(submission)
        return submission

    async def calculate_royalty(
        self,
        submission_id: str,
        borrow_id: str,
        gross_amount_cents: int,
        royalty_rate: RoyaltyRate,
        actor_id: str | None = None,
    ) -> int:
        """
        Calculate and record a royalty earned from a borrow.

        Returns the royalty amount in cents.
        """
        submission = await self._submission_repo.get_by_id(submission_id)
        if submission is None:
            raise ValueError(f"Submission {submission_id} not found")

        if submission.status != SubmissionStatus.PUBLISHED:
            raise ValueError(
                f"Cannot calculate royalty for unpublished submission {submission_id}"
            )

        royalty_cents = royalty_rate.apply_to(gross_amount_cents)

        submission._apply(
            RoyaltyEarned(
                author_id=submission.author_id,
                submission_id=submission_id,
                amount_cents=royalty_cents,
                borrow_id=borrow_id,
                metadata=EventMetadata(
                    actor_id=actor_id,
                    source_context="PublishingDomainService",
                ),
            )
        )
        await self._submission_repo.save(submission)
        return royalty_cents

    def collect_events(self, *aggregates: EbookSubmission) -> list[DomainEvent]:
        """Collect uncommitted events from aggregates for publishing."""
        events: list[DomainEvent] = []
        for aggregate in aggregates:
            events.extend(aggregate.uncommitted_events)
        return events
