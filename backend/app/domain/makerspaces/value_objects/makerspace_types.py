"""
Value objects for the Makerspaces bounded context.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass
from datetime import datetime

from app.domain.shared.value_objects.base import ValueObject


class EquipmentStatus(str, enum.Enum):
    AVAILABLE = "available"
    IN_USE = "in_use"
    MAINTENANCE = "maintenance"
    OUT_OF_ORDER = "out_of_order"
    RETIRED = "retired"


class BookingStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class CertificationLevel(str, enum.Enum):
    NONE = "none"
    BASIC = "basic"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    INSTRUCTOR = "instructor"

    def meets_requirement(self, required: CertificationLevel) -> bool:
        """Check if this certification level meets or exceeds the required level."""
        order = [
            CertificationLevel.NONE,
            CertificationLevel.BASIC,
            CertificationLevel.INTERMEDIATE,
            CertificationLevel.ADVANCED,
            CertificationLevel.INSTRUCTOR,
        ]
        return order.index(self) >= order.index(required)


@dataclass(frozen=True)
class TimeSlot(ValueObject):
    """
    Represents a reserved time window for equipment usage.

    Invariants:
    - end_time must be after start_time
    - a time slot cannot overlap with another for the same equipment
    """

    start_time: datetime
    end_time: datetime

    def __post_init__(self) -> None:
        if self.end_time <= self.start_time:
            raise ValueError(
                f"End time {self.end_time} must be after start time {self.start_time}"
            )

    @property
    def duration_minutes(self) -> int:
        """Duration of the time slot in minutes."""
        delta = self.end_time - self.start_time
        return int(delta.total_seconds() / 60)

    def overlaps(self, other: TimeSlot) -> bool:
        """Check if this time slot overlaps with another."""
        return self.start_time < other.end_time and other.start_time < self.end_time

    def contains(self, dt: datetime) -> bool:
        """Check if a datetime falls within this time slot."""
        return self.start_time <= dt <= self.end_time
