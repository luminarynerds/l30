"""
Repository interfaces for the Publishing bounded context.
"""

from __future__ import annotations

from abc import abstractmethod

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.publishing.aggregates.ebook_submission import EbookSubmission
from app.domain.publishing.value_objects import SubmissionStatus, AuthorVerificationStatus


class SubmissionRepository(EventSourcedRepository[EbookSubmission]):
    """
    Repository for persisting and retrieving EbookSubmission aggregates.

    The event-sourced implementation stores/loads events from the event store.
    """

    @abstractmethod
    async def find_by_author(self, author_id: str) -> list[EbookSubmission]:
        """Find all submissions by an author."""
        ...

    @abstractmethod
    async def find_by_status(
        self, status: SubmissionStatus, limit: int = 100
    ) -> list[EbookSubmission]:
        """Find submissions in a given status (e.g., for review queue)."""
        ...

    @abstractmethod
    async def find_published_by_author(self, author_id: str) -> list[EbookSubmission]:
        """Find all published ebooks by an author."""
        ...


class AuthorRepository:
    """
    Repository for persisting and retrieving AuthorProfile aggregates.

    AuthorProfile tracks verification status, royalty rates, and payout history
    for indie authors on the platform.
    """

    @abstractmethod
    async def get_by_id(self, author_id: str) -> dict | None:
        """Load an author profile by ID."""
        ...

    @abstractmethod
    async def save(self, author_profile: dict) -> None:
        """Persist an author profile."""
        ...

    @abstractmethod
    async def find_by_verification_status(
        self, status: AuthorVerificationStatus
    ) -> list[dict]:
        """Find authors by their verification status."""
        ...

    @abstractmethod
    async def find_with_pending_payouts(self) -> list[dict]:
        """Find authors who have accumulated royalties awaiting payout."""
        ...
