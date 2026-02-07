"""
Cataloging Domain Service - orchestrates operations that span multiple aggregates
or require coordination beyond a single BibliographicRecord.

Domain services handle operations that don't naturally belong to a single aggregate,
such as checking availability across the catalog, allocating copies for holds, and
managing cross-record concerns.
"""

from __future__ import annotations

import uuid

from app.domain.cataloging.aggregates import BibliographicRecord
from app.domain.cataloging.repositories import CatalogRepository
from app.domain.cataloging.value_objects import (
    ItemType,
    ItemStatus,
    BibliographicData,
    ISBN,
)
from app.domain.shared.events.base import DomainEvent


class CatalogingDomainService:
    """
    Coordinates complex cataloging operations that cross aggregate boundaries
    or require external coordination.

    This service enforces cross-aggregate invariants like ISBN uniqueness
    and handles operations such as availability checking and copy allocation.
    """

    def __init__(self, catalog_repo: CatalogRepository) -> None:
        self._catalog_repo = catalog_repo

    async def catalogue_new_item(
        self,
        bibliographic_data: BibliographicData,
        item_type: ItemType = ItemType.BOOK,
        cataloged_by: str = "",
        actor_id: str | None = None,
    ) -> BibliographicRecord:
        """
        Add a new item to the catalog.

        Enforces:
        - ISBN uniqueness (no duplicate records for the same ISBN)
        - Required bibliographic data validation
        """
        # Check for duplicate ISBN
        if bibliographic_data.isbn and bibliographic_data.isbn.value:
            existing = await self._catalog_repo.find_by_isbn(
                bibliographic_data.isbn.value
            )
            if existing is not None:
                raise ValueError(
                    f"A catalog record with ISBN {bibliographic_data.isbn.value} "
                    f"already exists (record {existing.id})"
                )

        record = BibliographicRecord()
        record_id = str(uuid.uuid4())

        record.catalogue(
            record_id=record_id,
            bibliographic_data=bibliographic_data,
            item_type=item_type,
            cataloged_by=cataloged_by,
            actor_id=actor_id,
        )
        await self._catalog_repo.save(record)
        return record

    async def add_copy_to_record(
        self,
        record_id: str,
        barcode: str,
        branch_id: str = "",
        actor_id: str | None = None,
    ) -> BibliographicRecord:
        """
        Add a new physical copy to an existing catalog record.
        """
        record = await self._catalog_repo.get_by_id(record_id)
        if record is None:
            raise ValueError(f"Catalog record {record_id} not found")

        copy_id = str(uuid.uuid4())
        record.add_copy(
            copy_id=copy_id,
            barcode=barcode,
            branch_id=branch_id,
            actor_id=actor_id,
        )
        await self._catalog_repo.save(record)
        return record

    async def check_availability(self, record_id: str) -> bool:
        """
        Check if a catalog item has any copies available for checkout.
        """
        record = await self._catalog_repo.get_by_id(record_id)
        if record is None:
            raise ValueError(f"Catalog record {record_id} not found")

        return record.has_available_copy()

    async def allocate_copy_for_hold(
        self,
        record_id: str,
        preferred_branch_id: str | None = None,
        actor_id: str | None = None,
    ) -> str | None:
        """
        Allocate an available copy for a hold request.

        Prefers copies at the patron's preferred branch. Returns the copy_id
        of the allocated copy, or None if no copies are available.

        The copy's status is changed to ON_HOLD to prevent it from being
        checked out by someone else.
        """
        record = await self._catalog_repo.get_by_id(record_id)
        if record is None:
            raise ValueError(f"Catalog record {record_id} not found")

        available = record.available_copies

        if not available:
            return None

        # Prefer a copy at the patron's preferred branch
        selected = None
        if preferred_branch_id:
            for copy in available:
                if copy.branch_id == preferred_branch_id:
                    selected = copy
                    break

        # Fall back to any available copy
        if selected is None:
            selected = available[0]

        record.change_copy_status(
            copy_id=selected.copy_id,
            new_status=ItemStatus.ON_HOLD,
            reason="Allocated for hold request",
            actor_id=actor_id,
        )
        await self._catalog_repo.save(record)
        return selected.copy_id

    async def release_copy_from_hold(
        self,
        record_id: str,
        copy_id: str,
        actor_id: str | None = None,
    ) -> None:
        """
        Release a copy that was allocated for a hold back to available status.

        Called when a hold is cancelled or expires.
        """
        record = await self._catalog_repo.get_by_id(record_id)
        if record is None:
            raise ValueError(f"Catalog record {record_id} not found")

        if copy_id not in record.copies:
            raise ValueError(
                f"Copy {copy_id} not found in record {record_id}"
            )

        copy = record.copies[copy_id]
        if copy.status != ItemStatus.ON_HOLD:
            return  # Only release copies that are actually on hold

        record.change_copy_status(
            copy_id=copy_id,
            new_status=ItemStatus.AVAILABLE,
            reason="Released from hold",
            actor_id=actor_id,
        )
        await self._catalog_repo.save(record)

    async def withdraw_copy(
        self,
        record_id: str,
        copy_id: str,
        reason: str = "",
        withdrawn_by: str = "",
        actor_id: str | None = None,
    ) -> BibliographicRecord:
        """
        Permanently withdraw a copy from circulation.
        """
        record = await self._catalog_repo.get_by_id(record_id)
        if record is None:
            raise ValueError(f"Catalog record {record_id} not found")

        record.withdraw_copy(
            copy_id=copy_id,
            reason=reason,
            withdrawn_by=withdrawn_by,
            actor_id=actor_id,
        )
        await self._catalog_repo.save(record)
        return record

    def collect_events(self, *aggregates: BibliographicRecord) -> list[DomainEvent]:
        """Collect uncommitted events from aggregates for publishing."""
        events: list[DomainEvent] = []
        for aggregate in aggregates:
            events.extend(aggregate.uncommitted_events)
        return events
