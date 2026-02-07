"""
Repository interface for the BibliographicRecord aggregate.
"""

from __future__ import annotations

from abc import abstractmethod

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.cataloging.aggregates.bibliographic_record import BibliographicRecord
from app.domain.cataloging.value_objects import ItemType, ItemStatus


class CatalogRepository(EventSourcedRepository[BibliographicRecord]):
    """
    Repository for persisting and retrieving BibliographicRecord aggregates.

    The event-sourced implementation stores/loads events from the event store.
    The bridge implementation delegates to the existing SQLAlchemy Item model
    during migration.
    """

    @abstractmethod
    async def find_by_isbn(self, isbn: str) -> BibliographicRecord | None:
        """Find a catalog record by its ISBN."""
        ...

    @abstractmethod
    async def find_by_title(self, title: str, limit: int = 50) -> list[BibliographicRecord]:
        """Search for catalog records by title (partial match)."""
        ...

    @abstractmethod
    async def find_by_author(self, author: str, limit: int = 50) -> list[BibliographicRecord]:
        """Search for catalog records by author (partial match)."""
        ...

    @abstractmethod
    async def find_by_subject(self, subject: str, limit: int = 50) -> list[BibliographicRecord]:
        """Search for catalog records by subject."""
        ...

    @abstractmethod
    async def find_by_item_type(
        self, item_type: ItemType, limit: int = 50
    ) -> list[BibliographicRecord]:
        """Find all catalog records of a given item type."""
        ...

    @abstractmethod
    async def find_with_available_copies(
        self, limit: int = 50
    ) -> list[BibliographicRecord]:
        """Find catalog records that have at least one available copy."""
        ...

    @abstractmethod
    async def find_by_copy_id(self, copy_id: str) -> BibliographicRecord | None:
        """Find the catalog record that owns a specific copy."""
        ...

    @abstractmethod
    async def search(
        self,
        query: str,
        item_type: ItemType | None = None,
        limit: int = 50,
    ) -> list[BibliographicRecord]:
        """Full-text search across title, author, and subjects."""
        ...
