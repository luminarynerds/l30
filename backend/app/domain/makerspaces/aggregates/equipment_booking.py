"""
EquipmentBooking Aggregate Root - the core of the Makerspaces bounded context.

An EquipmentBooking represents the full lifecycle of a single equipment reservation:
  Created (pending) -> Confirmed -> In Progress -> Completed
                    -> Cancelled
                    -> No Show

All state transitions happen through domain events.
The aggregate enforces all business invariants for booking operations,
including certification requirements.
"""

from __future__ import annotations

from datetime import datetime, timezone

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.makerspaces.events import (
    BookingCreated,
    BookingConfirmed,
    BookingCancelled,
    BookingCompleted,
)
from app.domain.makerspaces.value_objects import (
    BookingStatus,
    CertificationLevel,
    TimeSlot,
)


class EquipmentBooking(AggregateRoot):
    """
    Aggregate root for the equipment booking lifecycle.

    Invariants:
    - A booking can only be confirmed if pending
    - A booking can only be cancelled if pending or confirmed
    - A booking can only be completed if confirmed or in_progress
    - A booking can only be marked no_show if confirmed
    - Patron must have the required certification level for the equipment
    """

    def __init__(self) -> None:
        super().__init__()
        self.patron_id: str = ""
        self.equipment_id: str = ""
        self.status: BookingStatus = BookingStatus.PENDING
        self.time_slot: TimeSlot | None = None
        self.certification_verified: bool = False

    # --- Commands (state transitions) ---

    def create_booking(
        self,
        booking_id: str,
        patron_id: str,
        equipment_id: str,
        time_slot: TimeSlot,
        patron_certification: CertificationLevel,
        required_certification: CertificationLevel,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Create a new equipment booking.

        Enforces the invariant that the patron must hold the required
        certification level for the equipment being booked.
        """
        if not patron_certification.meets_requirement(required_certification):
            raise ValueError(
                f"Patron {patron_id} has certification '{patron_certification.value}' "
                f"but '{required_certification.value}' is required for this equipment"
            )

        self._apply(
            BookingCreated(
                booking_id=booking_id,
                patron_id=patron_id,
                equipment_id=equipment_id,
                time_slot_start=time_slot.start_time.isoformat(),
                time_slot_end=time_slot.end_time.isoformat(),
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def confirm(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Confirm a pending booking."""
        if self.status != BookingStatus.PENDING:
            raise ValueError(
                f"Cannot confirm booking {self._id} in status {self.status.value}"
            )

        self._apply(
            BookingConfirmed(
                booking_id=self._id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def cancel(
        self,
        reason: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Cancel a booking. Only pending or confirmed bookings can be cancelled."""
        if self.status not in (BookingStatus.PENDING, BookingStatus.CONFIRMED):
            raise ValueError(
                f"Cannot cancel booking {self._id} in status {self.status.value}"
            )

        self._apply(
            BookingCancelled(
                booking_id=self._id,
                reason=reason,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def complete(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Mark a booking as completed after the session is done."""
        if self.status not in (BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS):
            raise ValueError(
                f"Cannot complete booking {self._id} in status {self.status.value}"
            )

        self._apply(
            BookingCompleted(
                booking_id=self._id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def mark_no_show(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Mark a booking as no-show when the patron fails to appear."""
        if self.status != BookingStatus.CONFIRMED:
            raise ValueError(
                f"Cannot mark booking {self._id} as no-show in status {self.status.value}"
            )

        self._apply(
            BookingCancelled(
                booking_id=self._id,
                reason="no_show",
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, BookingCreated):
            self._id = event.booking_id
            self.patron_id = event.patron_id
            self.equipment_id = event.equipment_id
            self.time_slot = TimeSlot(
                start_time=datetime.fromisoformat(event.time_slot_start),
                end_time=datetime.fromisoformat(event.time_slot_end),
            )
            self.status = BookingStatus.PENDING
            self.certification_verified = True
        elif isinstance(event, BookingConfirmed):
            self.status = BookingStatus.CONFIRMED
        elif isinstance(event, BookingCancelled):
            if event.reason == "no_show":
                self.status = BookingStatus.NO_SHOW
            else:
                self.status = BookingStatus.CANCELLED
        elif isinstance(event, BookingCompleted):
            self.status = BookingStatus.COMPLETED
