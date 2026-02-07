"""
Domain events for the Makerspaces bounded context.

These events represent state transitions in the equipment booking and
equipment management lifecycles. They are published to the event store
and message bus for cross-context communication.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- Booking Events ---


@EventRegistry.register
@dataclass(frozen=True)
class BookingCreated(DomainEvent):
    """A patron has created a booking for makerspace equipment."""

    booking_id: str = ""
    patron_id: str = ""
    equipment_id: str = ""
    time_slot_start: str = ""  # ISO datetime
    time_slot_end: str = ""  # ISO datetime

    @property
    def aggregate_type(self) -> str:
        return "EquipmentBooking"

    @property
    def aggregate_id(self) -> str:
        return self.booking_id


@EventRegistry.register
@dataclass(frozen=True)
class BookingConfirmed(DomainEvent):
    """A pending booking has been confirmed."""

    booking_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EquipmentBooking"

    @property
    def aggregate_id(self) -> str:
        return self.booking_id


@EventRegistry.register
@dataclass(frozen=True)
class BookingCancelled(DomainEvent):
    """A booking has been cancelled."""

    booking_id: str = ""
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EquipmentBooking"

    @property
    def aggregate_id(self) -> str:
        return self.booking_id


@EventRegistry.register
@dataclass(frozen=True)
class BookingCompleted(DomainEvent):
    """A booking session has been completed."""

    booking_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "EquipmentBooking"

    @property
    def aggregate_id(self) -> str:
        return self.booking_id


# --- Equipment Events ---


@EventRegistry.register
@dataclass(frozen=True)
class EquipmentRegistered(DomainEvent):
    """A new piece of equipment has been registered in the makerspace."""

    equipment_id: str = ""
    name: str = ""
    equipment_type: str = ""
    location: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Equipment"

    @property
    def aggregate_id(self) -> str:
        return self.equipment_id


@EventRegistry.register
@dataclass(frozen=True)
class EquipmentMaintenanceScheduled(DomainEvent):
    """Maintenance has been scheduled for a piece of equipment."""

    equipment_id: str = ""
    scheduled_date: str = ""  # ISO date
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Equipment"

    @property
    def aggregate_id(self) -> str:
        return self.equipment_id


# --- Certification Events ---


@EventRegistry.register
@dataclass(frozen=True)
class CertificationGranted(DomainEvent):
    """A patron has been granted a certification for an equipment type."""

    patron_id: str = ""
    equipment_type: str = ""
    certification_level: str = ""  # CertificationLevel value

    @property
    def aggregate_type(self) -> str:
        return "EquipmentBooking"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id
