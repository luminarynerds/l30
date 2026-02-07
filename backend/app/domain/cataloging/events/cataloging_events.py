"""
Domain events for the Cataloging bounded context.

These events represent state transitions in the catalog lifecycle:
cataloging new items, adding physical copies, status changes, and withdrawals.
They are published to the event store and message bus for cross-context communication.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- Bibliographic Record Events ---


@EventRegistry.register
@dataclass(frozen=True)
class ItemCatalogued(DomainEvent):
    """A new bibliographic record has been added to the catalog."""

    record_id: str = ""
    title: str = ""
    author: str = ""
    isbn: str = ""
    publisher: str = ""
    publication_year: int | None = None
    item_type: str = ""
    subjects: tuple[str, ...] = field(default_factory=tuple)
    language: str = "eng"
    cataloged_by: str = ""

    @property
    def aggregate_type(self) -> str:
        return "BibliographicRecord"

    @property
    def aggregate_id(self) -> str:
        return self.record_id


@EventRegistry.register
@dataclass(frozen=True)
class CatalogRecordUpdated(DomainEvent):
    """Bibliographic data on a catalog record has been modified."""

    record_id: str = ""
    title: str = ""
    author: str = ""
    isbn: str = ""
    publisher: str = ""
    publication_year: int | None = None
    subjects: tuple[str, ...] = field(default_factory=tuple)
    language: str = "eng"
    updated_by: str = ""
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "BibliographicRecord"

    @property
    def aggregate_id(self) -> str:
        return self.record_id


# --- Item Copy Events ---


@EventRegistry.register
@dataclass(frozen=True)
class ItemCopyAdded(DomainEvent):
    """A physical copy has been added to a bibliographic record."""

    record_id: str = ""
    copy_id: str = ""
    barcode: str = ""
    branch_id: str = ""
    item_type: str = ""
    initial_status: str = "in_processing"

    @property
    def aggregate_type(self) -> str:
        return "BibliographicRecord"

    @property
    def aggregate_id(self) -> str:
        return self.record_id


@EventRegistry.register
@dataclass(frozen=True)
class ItemCopyStatusChanged(DomainEvent):
    """A copy's status has transitioned (e.g., available -> checked_out)."""

    record_id: str = ""
    copy_id: str = ""
    previous_status: str = ""
    new_status: str = ""
    reason: str = ""
    changed_by: str = ""

    @property
    def aggregate_type(self) -> str:
        return "BibliographicRecord"

    @property
    def aggregate_id(self) -> str:
        return self.record_id


@EventRegistry.register
@dataclass(frozen=True)
class ItemCopyWithdrawn(DomainEvent):
    """A copy has been permanently removed from circulation."""

    record_id: str = ""
    copy_id: str = ""
    reason: str = ""
    withdrawn_by: str = ""
    withdrawn_date: str = ""

    @property
    def aggregate_type(self) -> str:
        return "BibliographicRecord"

    @property
    def aggregate_id(self) -> str:
        return self.record_id
