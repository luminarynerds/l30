"""
Repository interface for the Loan aggregate.
"""

from __future__ import annotations

from abc import abstractmethod
from typing import List

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.circulation.aggregates.loan import Loan
from app.domain.circulation.value_objects import LoanStatus


class LoanRepository(EventSourcedRepository[Loan]):
    """
    Repository for persisting and retrieving Loan aggregates.

    The event-sourced implementation stores/loads events from the event store.
    The bridge implementation delegates to the existing SQLAlchemy Checkout model
    during migration.
    """

    @abstractmethod
    async def find_active_by_patron(self, patron_id: str) -> list[Loan]:
        """Find all active loans for a patron."""
        ...

    @abstractmethod
    async def find_overdue(self, limit: int = 100) -> list[Loan]:
        """Find all overdue loans across the system."""
        ...

    @abstractmethod
    async def find_by_item_copy(self, item_copy_id: str) -> Loan | None:
        """Find the active loan for a specific item copy."""
        ...

    @abstractmethod
    async def count_active_by_patron(self, patron_id: str) -> int:
        """Count active checkouts for a patron (for limit enforcement)."""
        ...
