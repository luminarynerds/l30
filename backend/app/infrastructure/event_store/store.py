"""
Event Store - append-only persistence for domain events.

The event store is the source of truth for event-sourced aggregates.
It supports:
- Appending events with optimistic concurrency control
- Loading all events for an aggregate (for reconstruction)
- Loading events by type (for projections and sagas)
- Subscribing to new events (for event-driven communication)
"""

from __future__ import annotations

import json
import logging
from typing import Any, Callable, Coroutine

from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.shared.events.base import DomainEvent
from app.domain.shared.events.registry import EventRegistry
from .models import StoredEvent

logger = logging.getLogger(__name__)


class ConcurrencyError(Exception):
    """Raised when an optimistic concurrency conflict is detected."""

    def __init__(self, aggregate_id: str, expected_version: int, actual_version: int):
        self.aggregate_id = aggregate_id
        self.expected_version = expected_version
        self.actual_version = actual_version
        super().__init__(
            f"Concurrency conflict for aggregate {aggregate_id}: "
            f"expected version {expected_version}, actual {actual_version}"
        )


EventHandler = Callable[[DomainEvent], Coroutine[Any, Any, None]]


class EventStore:
    """
    Persistent event store backed by PostgreSQL.

    Provides append-only event storage with optimistic concurrency,
    event replay, and pub/sub for event-driven projections.
    """

    def __init__(self) -> None:
        self._subscribers: dict[str, list[EventHandler]] = {}
        self._global_subscribers: list[EventHandler] = []

    async def append(
        self,
        session: AsyncSession,
        aggregate_type: str,
        aggregate_id: str,
        events: list[DomainEvent],
        expected_version: int,
    ) -> None:
        """
        Append events to the store for a given aggregate.

        Args:
            session: Database session (caller manages transaction)
            aggregate_type: Type name of the aggregate
            aggregate_id: Unique identifier of the aggregate instance
            events: New events to append
            expected_version: The version we expect the aggregate to be at.
                             Prevents concurrent writes from conflicting.
        """
        if not events:
            return

        current_version = await self._get_current_version(
            session, aggregate_type, aggregate_id
        )
        if current_version != expected_version:
            raise ConcurrencyError(aggregate_id, expected_version, current_version)

        for i, event in enumerate(events):
            version = expected_version + i + 1
            stored = StoredEvent(
                aggregate_type=aggregate_type,
                aggregate_id=aggregate_id,
                event_type=event.event_type,
                version=version,
                data=event.to_dict(),
                event_metadata={
                    "event_id": event.metadata.event_id,
                    "timestamp": event.metadata.timestamp.isoformat(),
                    "correlation_id": event.metadata.correlation_id,
                    "causation_id": event.metadata.causation_id,
                    "actor_id": event.metadata.actor_id,
                    "source_context": event.metadata.source_context,
                },
            )
            session.add(stored)

        try:
            await session.flush()
        except IntegrityError:
            raise ConcurrencyError(aggregate_id, expected_version, -1)

        # Notify subscribers after successful flush
        for event in events:
            await self._dispatch(event)

    async def load_events(
        self,
        session: AsyncSession,
        aggregate_type: str,
        aggregate_id: str,
        after_version: int = 0,
    ) -> list[StoredEvent]:
        """Load all events for an aggregate, optionally after a given version."""
        result = await session.execute(
            select(StoredEvent)
            .where(
                StoredEvent.aggregate_type == aggregate_type,
                StoredEvent.aggregate_id == aggregate_id,
                StoredEvent.version > after_version,
            )
            .order_by(StoredEvent.version)
        )
        return list(result.scalars().all())

    async def load_events_by_type(
        self,
        session: AsyncSession,
        event_type: str,
        limit: int = 100,
        offset: int = 0,
    ) -> list[StoredEvent]:
        """Load events by type across all aggregates (useful for projections)."""
        result = await session.execute(
            select(StoredEvent)
            .where(StoredEvent.event_type == event_type)
            .order_by(StoredEvent.created_at)
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())

    async def load_all_events_for_aggregate_type(
        self,
        session: AsyncSession,
        aggregate_type: str,
        limit: int = 1000,
        offset: int = 0,
    ) -> list[StoredEvent]:
        """Load events for all aggregates of a given type."""
        result = await session.execute(
            select(StoredEvent)
            .where(StoredEvent.aggregate_type == aggregate_type)
            .order_by(StoredEvent.created_at)
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())

    async def _get_current_version(
        self, session: AsyncSession, aggregate_type: str, aggregate_id: str
    ) -> int:
        result = await session.execute(
            select(func.max(StoredEvent.version)).where(
                StoredEvent.aggregate_type == aggregate_type,
                StoredEvent.aggregate_id == aggregate_id
            )
        )
        version = result.scalar()
        return version if version is not None else 0

    # --- Pub/Sub for event-driven communication ---

    def subscribe(self, event_type: str, handler: EventHandler) -> None:
        """Subscribe to a specific event type."""
        if event_type not in self._subscribers:
            self._subscribers[event_type] = []
        self._subscribers[event_type].append(handler)

    def subscribe_all(self, handler: EventHandler) -> None:
        """Subscribe to all events (useful for projections and sagas)."""
        self._global_subscribers.append(handler)

    async def _dispatch(self, event: DomainEvent) -> None:
        """Dispatch an event to all registered subscribers."""
        handlers = self._subscribers.get(event.event_type, []) + self._global_subscribers
        for handler in handlers:
            try:
                await handler(event)
            except Exception as e:
                logger.error(
                    f"Event handler failed for {event.event_type}: {e}",
                    exc_info=True,
                )
