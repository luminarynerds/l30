"""
Repository interface for the PatronAccount aggregate.
"""

from __future__ import annotations

from abc import abstractmethod

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.finance.aggregates.patron_account import PatronAccount


class PatronAccountRepository(EventSourcedRepository[PatronAccount]):
    """Repository for patron financial accounts."""

    @abstractmethod
    async def find_blocked_accounts(self, limit: int = 100) -> list[PatronAccount]:
        """Find all blocked patron accounts."""
        ...

    @abstractmethod
    async def find_accounts_with_outstanding_fines(
        self, min_amount_cents: int = 0, limit: int = 100
    ) -> list[PatronAccount]:
        """Find accounts with outstanding balances above a threshold."""
        ...
