"""
Aggregate Root base class with event sourcing support.

Aggregates are consistency boundaries — all state changes go through them,
and they emit domain events for every mutation.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from ..events.base import DomainEvent, EventMetadata


class AggregateRoot(ABC):
    """
    Base class for all aggregate roots.

    An aggregate root:
    - Is the entry point for all modifications within its boundary
    - Maintains a list of uncommitted domain events
    - Supports event sourcing (rebuilding state from events)
    - Tracks its version for optimistic concurrency control

    Usage:
        class Checkout(AggregateRoot):
            def check_out(self, patron_id, item_id, due_date):
                self._apply(ItemCheckedOut(patron_id=patron_id, ...))

            def _when(self, event):
                if isinstance(event, ItemCheckedOut):
                    self.patron_id = event.patron_id
                    ...
    """

    def __init__(self) -> None:
        self._uncommitted_events: list[DomainEvent] = []
        self._version: int = 0
        self._id: str = ""

    @property
    def id(self) -> str:
        return self._id

    @property
    def version(self) -> int:
        return self._version

    @property
    def uncommitted_events(self) -> list[DomainEvent]:
        return list(self._uncommitted_events)

    def clear_events(self) -> None:
        """Clear uncommitted events after they've been persisted."""
        self._uncommitted_events.clear()

    def _apply(self, event: DomainEvent) -> None:
        """
        Apply an event: mutate state via _when() and record the event.
        This is the ONLY way state should change on an aggregate.
        """
        self._when(event)
        self._uncommitted_events.append(event)
        self._version += 1

    @abstractmethod
    def _when(self, event: DomainEvent) -> None:
        """
        State mutation handler. Apply the event's data to the aggregate's fields.
        Must handle all event types this aggregate can produce.
        """
        ...

    @classmethod
    def from_events(cls, events: list[DomainEvent]) -> "AggregateRoot":
        """
        Reconstruct an aggregate from its event history (event sourcing).
        Events are replayed in order to rebuild current state.
        """
        instance = cls.__new__(cls)
        AggregateRoot.__init__(instance)
        for event in events:
            instance._when(event)
            instance._version += 1
        return instance

    def _make_metadata(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
        causation_id: str | None = None,
    ) -> EventMetadata:
        """Helper to create event metadata with context."""
        return EventMetadata(
            actor_id=actor_id,
            correlation_id=correlation_id,
            causation_id=causation_id,
            source_context=self.__class__.__name__,
        )
