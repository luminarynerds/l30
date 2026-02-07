"""
Domain events for the Publishing bounded context.

These events represent state transitions in the ebook submission and
author publishing lifecycle. They are published to the event store and
message bus for cross-context communication.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- EbookSubmission Events ---


@EventRegistry.register
@dataclass(frozen=True)
class EbookSubmitted(DomainEvent):
    """An indie author has submitted an ebook for review."""

    submission_id: str = ""
    author_id: str = ""
    title: str = ""
    genre: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EbookSubmission"

    @property
    def aggregate_id(self) -> str:
        return self.submission_id


@EventRegistry.register
@dataclass(frozen=True)
class EbookReviewed(DomainEvent):
    """A reviewer has made a decision on an ebook submission."""

    submission_id: str = ""
    reviewer_id: str = ""
    decision: str = ""  # ReviewDecision value
    feedback: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EbookSubmission"

    @property
    def aggregate_id(self) -> str:
        return self.submission_id


@EventRegistry.register
@dataclass(frozen=True)
class EbookPublished(DomainEvent):
    """An approved ebook has been published to the catalog."""

    submission_id: str = ""
    catalog_item_id: str = ""
    publish_date: str = ""  # ISO date

    @property
    def aggregate_type(self) -> str:
        return "EbookSubmission"

    @property
    def aggregate_id(self) -> str:
        return self.submission_id


@EventRegistry.register
@dataclass(frozen=True)
class EbookWithdrawn(DomainEvent):
    """An ebook has been withdrawn from the catalog or submission pipeline."""

    submission_id: str = ""
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EbookSubmission"

    @property
    def aggregate_id(self) -> str:
        return self.submission_id


# --- Royalty Events ---


@EventRegistry.register
@dataclass(frozen=True)
class RoyaltyEarned(DomainEvent):
    """A royalty has been earned by an author from a borrow."""

    author_id: str = ""
    submission_id: str = ""
    amount_cents: int = 0
    borrow_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EbookSubmission"

    @property
    def aggregate_id(self) -> str:
        return self.submission_id


@EventRegistry.register
@dataclass(frozen=True)
class RoyaltyPaidOut(DomainEvent):
    """Accumulated royalties have been paid out to an author."""

    author_id: str = ""
    payout_id: str = ""
    amount_cents: int = 0
    stripe_transfer_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "AuthorProfile"

    @property
    def aggregate_id(self) -> str:
        return self.author_id


# --- Author Events ---


@EventRegistry.register
@dataclass(frozen=True)
class AuthorVerified(DomainEvent):
    """An author's identity has been verified by staff."""

    author_id: str = ""
    verified_by: str = ""

    @property
    def aggregate_type(self) -> str:
        return "AuthorProfile"

    @property
    def aggregate_id(self) -> str:
        return self.author_id
