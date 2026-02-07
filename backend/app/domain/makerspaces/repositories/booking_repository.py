"""
Repository interface for the EquipmentBooking aggregate.
"""

from __future__ import annotations

from abc import abstractmethod
from datetime import datetime

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.makerspaces.aggregates.equipment_booking import EquipmentBooking
from app.domain.makerspaces.value_objects import BookingStatus, TimeSlot


class BookingRepository(EventSourcedRepository[EquipmentBooking]):
    """
    Repository for persisting and retrieving EquipmentBooking aggregates.

    The event-sourced implementation stores/loads events from the event store.
    Query methods support scheduling and availability checks.
    """

    @abstractmethod
    async def find_by_equipment(
        self,
        equipment_id: str,
        status: BookingStatus | None = None,
    ) -> list[EquipmentBooking]:
        """Find all bookings for a specific piece of equipment, optionally filtered by status."""
        ...

    @abstractmethod
    async def find_by_patron(
        self,
        patron_id: str,
        status: BookingStatus | None = None,
    ) -> list[EquipmentBooking]:
        """Find all bookings for a specific patron, optionally filtered by status."""
        ...

    @abstractmethod
    async def check_availability(
        self,
        equipment_id: str,
        time_slot: TimeSlot,
    ) -> bool:
        """
        Check if a piece of equipment is available during the given time slot.

        Returns True if no confirmed or in-progress bookings overlap with
        the requested time slot.
        """
        ...
