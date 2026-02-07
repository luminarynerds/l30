"""
Makerspace Domain Service - orchestrates operations that span multiple aggregates.

Domain services handle operations that don't naturally belong to a single aggregate.
For example, booking equipment involves checking availability, verifying certifications,
and creating the booking aggregate.
"""

from __future__ import annotations

import uuid

from app.domain.makerspaces.aggregates import EquipmentBooking
from app.domain.makerspaces.repositories import BookingRepository
from app.domain.makerspaces.value_objects import (
    BookingStatus,
    CertificationLevel,
    TimeSlot,
)
from app.domain.shared.events.base import DomainEvent


class MakerspaceDomainService:
    """
    Coordinates complex makerspace operations that cross aggregate boundaries.

    This service enforces cross-aggregate invariants like equipment availability
    and patron certification verification.
    """

    def __init__(
        self,
        booking_repo: BookingRepository,
    ) -> None:
        self._booking_repo = booking_repo

    async def book_equipment(
        self,
        patron_id: str,
        equipment_id: str,
        time_slot: TimeSlot,
        patron_certification: CertificationLevel,
        required_certification: CertificationLevel,
        actor_id: str | None = None,
    ) -> EquipmentBooking:
        """
        Book a piece of equipment for a patron.

        Enforces:
        - Equipment availability during the requested time slot
        - Patron certification requirements
        - Creates the booking aggregate
        """
        # Check equipment availability
        is_available = await self._booking_repo.check_availability(
            equipment_id, time_slot
        )
        if not is_available:
            raise ValueError(
                f"Equipment {equipment_id} is not available during the requested time slot "
                f"({time_slot.start_time.isoformat()} - {time_slot.end_time.isoformat()})"
            )

        # Create the booking
        booking = EquipmentBooking()
        booking_id = str(uuid.uuid4())

        booking.create_booking(
            booking_id=booking_id,
            patron_id=patron_id,
            equipment_id=equipment_id,
            time_slot=time_slot,
            patron_certification=patron_certification,
            required_certification=required_certification,
            actor_id=actor_id,
        )
        await self._booking_repo.save(booking)

        return booking

    def verify_certification(
        self,
        patron_certification: CertificationLevel,
        required_certification: CertificationLevel,
    ) -> bool:
        """
        Verify that a patron's certification level meets the requirement.

        This is a pure domain logic check that can be used independently
        of the booking flow (e.g., for UI validation).
        """
        return patron_certification.meets_requirement(required_certification)

    def collect_events(self, *aggregates: EquipmentBooking) -> list[DomainEvent]:
        """Collect uncommitted events from aggregates for publishing."""
        events: list[DomainEvent] = []
        for aggregate in aggregates:
            events.extend(aggregate.uncommitted_events)
        return events
