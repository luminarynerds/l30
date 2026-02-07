"""
BibliographicRecord Aggregate Root - the core of the Cataloging bounded context.

A BibliographicRecord represents a single catalog entry (a work) and manages
all associated physical/digital copies (ItemCopy entities within the aggregate).

Lifecycle:
  Catalogued (draft) -> In Review -> Cataloged
  Copies: Added -> (status transitions) -> Withdrawn

All state transitions happen through domain events.
The aggregate enforces all business invariants for cataloging operations.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import date

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.cataloging.events import (
    ItemCatalogued,
    ItemCopyAdded,
    ItemCopyStatusChanged,
    ItemCopyWithdrawn,
    CatalogRecordUpdated,
)
from app.domain.cataloging.value_objects import (
    ItemType,
    ItemStatus,
    CatalogingStatus,
    ISBN,
    BibliographicData,
)


@dataclass
class ItemCopy:
    """
    Entity representing a single physical or digital copy of a catalog item.

    Managed within the BibliographicRecord aggregate boundary.
    """

    copy_id: str = ""
    barcode: str = ""
    branch_id: str = ""
    status: ItemStatus = ItemStatus.IN_PROCESSING
    item_type: str = ""


class BibliographicRecord(AggregateRoot):
    """
    Aggregate root for library catalog records.

    Invariants:
    - A record must have a title to be catalogued
    - Copy IDs must be unique within the record
    - Only copies in non-terminal statuses can have their status changed
    - Withdrawn copies cannot be reactivated
    - A copy must exist to be withdrawn or have its status changed
    """

    def __init__(self) -> None:
        super().__init__()
        self.title: str = ""
        self.author: str = ""
        self.isbn: ISBN | None = None
        self.publisher: str = ""
        self.publication_year: int | None = None
        self.subjects: tuple[str, ...] = ()
        self.language: str = "eng"
        self.item_type: ItemType = ItemType.BOOK
        self.cataloging_status: CatalogingStatus = CatalogingStatus.DRAFT
        self.copies: dict[str, ItemCopy] = {}

    # --- Commands (state transitions) ---

    def catalogue(
        self,
        record_id: str,
        bibliographic_data: BibliographicData,
        item_type: ItemType = ItemType.BOOK,
        cataloged_by: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Create a new catalog record with bibliographic data.

        This is the creation command for the aggregate.
        """
        if not bibliographic_data.title:
            raise ValueError("Cannot catalogue an item without a title")

        self._apply(
            ItemCatalogued(
                record_id=record_id,
                title=bibliographic_data.title,
                author=bibliographic_data.author,
                isbn=str(bibliographic_data.isbn) if bibliographic_data.isbn else "",
                publisher=bibliographic_data.publisher,
                publication_year=bibliographic_data.publication_year,
                item_type=item_type.value,
                subjects=bibliographic_data.subjects,
                language=bibliographic_data.language,
                cataloged_by=cataloged_by,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def add_copy(
        self,
        copy_id: str,
        barcode: str,
        branch_id: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Add a new physical copy to this catalog record.

        The copy starts in IN_PROCESSING status.
        """
        if not self._id:
            raise ValueError("Cannot add a copy to an uncatalogued record")

        if copy_id in self.copies:
            raise ValueError(f"Copy {copy_id} already exists in record {self._id}")

        self._apply(
            ItemCopyAdded(
                record_id=self._id,
                copy_id=copy_id,
                barcode=barcode,
                branch_id=branch_id,
                item_type=self.item_type.value,
                initial_status=ItemStatus.IN_PROCESSING.value,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def update_record(
        self,
        bibliographic_data: BibliographicData,
        updated_by: str = "",
        reason: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Update the bibliographic data on this catalog record.
        """
        if not self._id:
            raise ValueError("Cannot update an uncatalogued record")

        if not bibliographic_data.title:
            raise ValueError("Cannot remove the title from a catalog record")

        self._apply(
            CatalogRecordUpdated(
                record_id=self._id,
                title=bibliographic_data.title,
                author=bibliographic_data.author,
                isbn=str(bibliographic_data.isbn) if bibliographic_data.isbn else "",
                publisher=bibliographic_data.publisher,
                publication_year=bibliographic_data.publication_year,
                subjects=bibliographic_data.subjects,
                language=bibliographic_data.language,
                updated_by=updated_by,
                reason=reason,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def change_copy_status(
        self,
        copy_id: str,
        new_status: ItemStatus,
        reason: str = "",
        changed_by: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Transition a copy's status.

        Validates that the copy exists and is not in a terminal status (withdrawn).
        """
        if copy_id not in self.copies:
            raise ValueError(f"Copy {copy_id} not found in record {self._id}")

        copy = self.copies[copy_id]
        if copy.status == ItemStatus.WITHDRAWN:
            raise ValueError(
                f"Cannot change status of withdrawn copy {copy_id}"
            )

        if copy.status == new_status:
            return  # No-op if status is unchanged

        self._apply(
            ItemCopyStatusChanged(
                record_id=self._id,
                copy_id=copy_id,
                previous_status=copy.status.value,
                new_status=new_status.value,
                reason=reason,
                changed_by=changed_by,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def withdraw_copy(
        self,
        copy_id: str,
        reason: str = "",
        withdrawn_by: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Permanently remove a copy from circulation.

        The copy must exist and not already be withdrawn.
        """
        if copy_id not in self.copies:
            raise ValueError(f"Copy {copy_id} not found in record {self._id}")

        copy = self.copies[copy_id]
        if copy.status == ItemStatus.WITHDRAWN:
            raise ValueError(f"Copy {copy_id} is already withdrawn")

        if copy.status == ItemStatus.CHECKED_OUT:
            raise ValueError(
                f"Cannot withdraw copy {copy_id} while it is checked out"
            )

        self._apply(
            ItemCopyWithdrawn(
                record_id=self._id,
                copy_id=copy_id,
                reason=reason,
                withdrawn_by=withdrawn_by,
                withdrawn_date=date.today().isoformat(),
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    # --- Queries ---

    @property
    def available_copies(self) -> list[ItemCopy]:
        """Return all copies currently available for checkout."""
        return [
            copy for copy in self.copies.values()
            if copy.status == ItemStatus.AVAILABLE
        ]

    @property
    def total_copies(self) -> int:
        """Return the total number of non-withdrawn copies."""
        return sum(
            1 for copy in self.copies.values()
            if copy.status != ItemStatus.WITHDRAWN
        )

    def has_available_copy(self) -> bool:
        """Check if at least one copy is available for checkout."""
        return len(self.available_copies) > 0

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, ItemCatalogued):
            self._id = event.record_id
            self.title = event.title
            self.author = event.author
            self.isbn = ISBN(event.isbn) if event.isbn else None
            self.publisher = event.publisher
            self.publication_year = event.publication_year
            self.item_type = ItemType(event.item_type) if event.item_type else ItemType.BOOK
            self.subjects = event.subjects
            self.language = event.language
            self.cataloging_status = CatalogingStatus.DRAFT
            self.copies: dict[str, ItemCopy] = {}

        elif isinstance(event, CatalogRecordUpdated):
            self.title = event.title
            self.author = event.author
            self.isbn = ISBN(event.isbn) if event.isbn else None
            self.publisher = event.publisher
            self.publication_year = event.publication_year
            self.subjects = event.subjects
            self.language = event.language
            self.cataloging_status = CatalogingStatus.NEEDS_UPDATE

        elif isinstance(event, ItemCopyAdded):
            copy = ItemCopy(
                copy_id=event.copy_id,
                barcode=event.barcode,
                branch_id=event.branch_id,
                status=ItemStatus(event.initial_status),
                item_type=event.item_type,
            )
            self.copies[event.copy_id] = copy

        elif isinstance(event, ItemCopyStatusChanged):
            if event.copy_id in self.copies:
                self.copies[event.copy_id].status = ItemStatus(event.new_status)

        elif isinstance(event, ItemCopyWithdrawn):
            if event.copy_id in self.copies:
                self.copies[event.copy_id].status = ItemStatus.WITHDRAWN
