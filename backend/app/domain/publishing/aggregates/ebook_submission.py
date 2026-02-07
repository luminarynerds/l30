"""
EbookSubmission Aggregate Root - the core of the Publishing bounded context.

An EbookSubmission represents the full lifecycle of an indie author's ebook:
  Draft -> Submitted -> InReview -> (Approved | Rejected | ChangesRequested)
                                        -> Published -> (Withdrawn)?
                                    Rejected -> (resubmit) -> Submitted
                                    ChangesRequested -> (resubmit) -> Submitted

All state transitions happen through domain events.
The aggregate enforces all business invariants for publishing operations.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timezone

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.publishing.events import (
    EbookSubmitted,
    EbookReviewed,
    EbookPublished,
    EbookWithdrawn,
    RoyaltyEarned,
)
from app.domain.publishing.value_objects import (
    SubmissionStatus,
    ReviewDecision,
    ContentRating,
)


@dataclass
class ReviewRecord:
    """Immutable record of a single review action on a submission."""

    reviewer_id: str
    decision: str
    feedback: str
    reviewed_at: str  # ISO datetime


class EbookSubmission(AggregateRoot):
    """
    Aggregate root for the ebook submission and publishing lifecycle.

    Invariants:
    - An ebook must be reviewed (approved) before it can be published
    - A rejected ebook cannot be published without resubmission
    - A withdrawn ebook cannot be modified further
    - Only submitted ebooks can enter review
    - Only approved ebooks can be published
    """

    def __init__(self) -> None:
        super().__init__()
        self.author_id: str = ""
        self.title: str = ""
        self.genre: str = ""
        self.status: SubmissionStatus = SubmissionStatus.DRAFT
        self.content_rating: ContentRating = ContentRating.GENERAL
        self.review_history: list[ReviewRecord] = []
        self.catalog_item_id: str | None = None

    # --- Commands (state transitions) ---

    def submit(
        self,
        submission_id: str,
        author_id: str,
        title: str,
        genre: str,
        content_rating: ContentRating = ContentRating.GENERAL,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Submit an ebook for review."""
        if self.status not in (
            SubmissionStatus.DRAFT,
            SubmissionStatus.REJECTED,
            SubmissionStatus.IN_REVIEW,  # allow resubmission after changes requested
        ):
            if self._id:
                raise ValueError(
                    f"Cannot submit ebook in status {self.status}"
                )

        self._apply(
            EbookSubmitted(
                submission_id=submission_id,
                author_id=author_id,
                title=title,
                genre=genre,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def review(
        self,
        reviewer_id: str,
        decision: ReviewDecision,
        feedback: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Record a review decision on the submission."""
        if self.status not in (SubmissionStatus.SUBMITTED, SubmissionStatus.IN_REVIEW):
            raise ValueError(
                f"Cannot review ebook submission {self._id} in status {self.status}"
            )

        self._apply(
            EbookReviewed(
                submission_id=self._id,
                reviewer_id=reviewer_id,
                decision=decision.value,
                feedback=feedback,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def publish(
        self,
        catalog_item_id: str,
        publish_date: date | None = None,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Publish an approved ebook to the catalog."""
        if self.status != SubmissionStatus.APPROVED:
            raise ValueError(
                f"Cannot publish ebook submission {self._id}: "
                f"must be approved first (current status: {self.status})"
            )

        pub_date = (publish_date or date.today()).isoformat()
        self._apply(
            EbookPublished(
                submission_id=self._id,
                catalog_item_id=catalog_item_id,
                publish_date=pub_date,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def withdraw(
        self,
        reason: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Withdraw an ebook from the catalog or submission pipeline."""
        if self.status == SubmissionStatus.WITHDRAWN:
            raise ValueError(
                f"Ebook submission {self._id} is already withdrawn"
            )
        if self.status == SubmissionStatus.DRAFT:
            raise ValueError(
                f"Cannot withdraw ebook submission {self._id}: not yet submitted"
            )

        self._apply(
            EbookWithdrawn(
                submission_id=self._id,
                reason=reason,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def request_changes(
        self,
        reviewer_id: str,
        feedback: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Request changes from the author on their submission."""
        if self.status not in (SubmissionStatus.SUBMITTED, SubmissionStatus.IN_REVIEW):
            raise ValueError(
                f"Cannot request changes on ebook submission {self._id} "
                f"in status {self.status}"
            )

        self._apply(
            EbookReviewed(
                submission_id=self._id,
                reviewer_id=reviewer_id,
                decision=ReviewDecision.REQUEST_CHANGES.value,
                feedback=feedback,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, EbookSubmitted):
            self._id = event.submission_id
            self.author_id = event.author_id
            self.title = event.title
            self.genre = event.genre
            self.status = SubmissionStatus.SUBMITTED
            self.content_rating = ContentRating.GENERAL
            self.review_history = []
            self.catalog_item_id = None
        elif isinstance(event, EbookReviewed):
            decision = ReviewDecision(event.decision)
            self.review_history.append(
                ReviewRecord(
                    reviewer_id=event.reviewer_id,
                    decision=event.decision,
                    feedback=event.feedback,
                    reviewed_at=event.timestamp.isoformat(),
                )
            )
            if decision == ReviewDecision.APPROVE:
                self.status = SubmissionStatus.APPROVED
            elif decision == ReviewDecision.REJECT:
                self.status = SubmissionStatus.REJECTED
            elif decision == ReviewDecision.REQUEST_CHANGES:
                self.status = SubmissionStatus.IN_REVIEW
        elif isinstance(event, EbookPublished):
            self.catalog_item_id = event.catalog_item_id
            self.status = SubmissionStatus.PUBLISHED
        elif isinstance(event, EbookWithdrawn):
            self.status = SubmissionStatus.WITHDRAWN
        elif isinstance(event, RoyaltyEarned):
            # Royalty events are recorded but do not change submission state.
            pass
