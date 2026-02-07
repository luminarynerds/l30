"""
Event Registry - maps event type names to classes for deserialization.
"""

from __future__ import annotations

from typing import Type

from .base import DomainEvent


class EventRegistry:
    """
    Central registry for domain event types.
    Used by the event store to deserialize events from storage.
    """

    _registry: dict[str, Type[DomainEvent]] = {}

    @classmethod
    def register(cls, event_class: Type[DomainEvent]) -> Type[DomainEvent]:
        """Register an event class. Can be used as a decorator."""
        cls._registry[event_class.__name__] = event_class
        return event_class

    @classmethod
    def get(cls, event_type: str) -> Type[DomainEvent] | None:
        return cls._registry.get(event_type)

    @classmethod
    def all_types(cls) -> dict[str, Type[DomainEvent]]:
        return dict(cls._registry)
