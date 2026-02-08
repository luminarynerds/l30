"""
Notification domain events emitted by library services.

These events flow through the EventStore pub/sub system and are forwarded
to the PatronWebSocketManager for real-time delivery.

Each event maps to a WebSocket channel (holds, checkouts, fines, programs, catalog).
"""

from __future__ import annotations

from dataclasses import dataclass, field

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- Holds channel ---


@EventRegistry.register
@dataclass(frozen=True)
class HoldAvailable(DomainEvent):
    """A hold has become available for pickup."""

    patron_id: int = 0
    hold_id: int = 0
    title: str = ""
    author: str = ""
    pickup_location: str = ""
    expires_at: str = ""
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Hold"

    @property
    def aggregate_id(self) -> str:
        return str(self.hold_id)


# --- Checkouts channel ---


@EventRegistry.register
@dataclass(frozen=True)
class CheckoutDueSoon(DomainEvent):
    """A checkout is due within a few days."""

    patron_id: int = 0
    checkout_id: int = 0
    title: str = ""
    due_date: str = ""
    days_remaining: int = 0
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Checkout"

    @property
    def aggregate_id(self) -> str:
        return str(self.checkout_id)


@EventRegistry.register
@dataclass(frozen=True)
class CheckoutOverdue(DomainEvent):
    """A checkout has become overdue."""

    patron_id: int = 0
    checkout_id: int = 0
    title: str = ""
    due_date: str = ""
    days_overdue: int = 0
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Checkout"

    @property
    def aggregate_id(self) -> str:
        return str(self.checkout_id)


# --- Fines channel ---


@EventRegistry.register
@dataclass(frozen=True)
class FineAssessed(DomainEvent):
    """A fine has been assessed on a patron account."""

    patron_id: int = 0
    fine_id: int = 0
    amount_cents: int = 0
    reason: str = ""
    title: str = ""
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Fine"

    @property
    def aggregate_id(self) -> str:
        return str(self.fine_id)


@EventRegistry.register
@dataclass(frozen=True)
class FineWaived(DomainEvent):
    """A fine has been waived for a patron."""

    patron_id: int = 0
    fine_id: int = 0
    amount_cents: int = 0
    reason: str = ""
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Fine"

    @property
    def aggregate_id(self) -> str:
        return str(self.fine_id)


# --- Programs channel ---


@EventRegistry.register
@dataclass(frozen=True)
class ProgramMilestoneReached(DomainEvent):
    """A patron reached a milestone in a learning/reading program."""

    patron_id: int = 0
    program_id: int = 0
    program_name: str = ""
    milestone_name: str = ""
    progress_pct: int = 0
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "Program"

    @property
    def aggregate_id(self) -> str:
        return str(self.program_id)


# --- Catalog channel ---


@EventRegistry.register
@dataclass(frozen=True)
class RequestedBookAdded(DomainEvent):
    """A book that was requested by a patron has been added to the collection."""

    patron_id: int = 0
    catalog_item_id: int = 0
    title: str = ""
    author: str = ""
    isbn: str = ""
    metadata: EventMetadata = field(default_factory=EventMetadata)

    @property
    def aggregate_type(self) -> str:
        return "CatalogItem"

    @property
    def aggregate_id(self) -> str:
        return str(self.catalog_item_id)


# --- Channel mapping ---

EVENT_CHANNEL_MAP: dict[str, str] = {
    "HoldAvailable": "holds",
    "CheckoutDueSoon": "checkouts",
    "CheckoutOverdue": "checkouts",
    "FineAssessed": "fines",
    "FineWaived": "fines",
    "ProgramMilestoneReached": "programs",
    "RequestedBookAdded": "catalog",
}
