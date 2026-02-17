"""
Repository interfaces for aggregate persistence.

Repositories abstract the data storage mechanism - the domain layer
never knows about databases, ORMs, or SQL.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Generic, TypeVar

from .aggregate import AggregateRoot

T = TypeVar("T", bound=AggregateRoot)


class Repository(ABC, Generic[T]):
    """
    Base repository interface for aggregate roots.

    Implementations live in the infrastructure layer and handle
    the actual persistence (SQL, event store, etc.).
    """

    @abstractmethod
    async def get_by_id(self, aggregate_id: str) -> T | None:
        """Load an aggregate by its ID."""
        ...

    @abstractmethod
    async def save(self, aggregate: T) -> None:
        """Persist an aggregate and its uncommitted events."""
        ...


class EventSourcedRepository(Repository[T]):
    """
    Repository that persists aggregates via event sourcing.
    State is reconstructed by replaying events from the event store.
    """

    @abstractmethod
    async def get_events(self, aggregate_id: str) -> list:
        """Load all events for an aggregate."""
        ...

    @abstractmethod
    async def append_events(self, aggregate_id: str, events: list, expected_version: int) -> None:
        """
        Append new events for an aggregate.
        Raises ConcurrencyError if expected_version doesn't match stored version.
        """
        ...
