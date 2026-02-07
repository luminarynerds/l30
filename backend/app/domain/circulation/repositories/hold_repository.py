"""
Repository interface for the HoldRequest aggregate.
"""

from __future__ import annotations

from abc import abstractmethod

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.circulation.aggregates.hold_request import HoldRequest
from app.domain.circulation.value_objects import HoldStatus


class HoldRepository(EventSourcedRepository[HoldRequest]):
    """Repository for persisting and retrieving HoldRequest aggregates."""

    @abstractmethod
    async def find_active_by_patron(self, patron_id: str) -> list[HoldRequest]:
        """Find all active holds for a patron."""
        ...

    @abstractmethod
    async def find_by_catalog_item(
        self, catalog_item_id: str, status: HoldStatus | None = None
    ) -> list[HoldRequest]:
        """Find holds for a catalog item, optionally filtered by status."""
        ...

    @abstractmethod
    async def find_expired_ready(self) -> list[HoldRequest]:
        """Find holds that are ready but past their expiration date."""
        ...

    @abstractmethod
    async def count_active_by_patron(self, patron_id: str) -> int:
        """Count active holds for a patron (for limit enforcement)."""
        ...

    @abstractmethod
    async def get_next_queue_position(self, catalog_item_id: str) -> int:
        """Get the next queue position for a catalog item."""
        ...
