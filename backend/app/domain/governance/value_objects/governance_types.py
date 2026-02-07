"""
Value objects for the Governance bounded context.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass

from app.domain.shared.value_objects.base import ValueObject


class MeetingType(str, enum.Enum):
    REGULAR = "regular"
    SPECIAL = "special"
    EMERGENCY = "emergency"
    COMMITTEE = "committee"
    WORKSHOP = "workshop"
    PUBLIC_HEARING = "public_hearing"


class MeetingStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    ADJOURNED = "adjourned"
    CANCELLED = "cancelled"


class MotionStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING = "pending"
    SECONDED = "seconded"
    UNDER_DISCUSSION = "under_discussion"
    CALLED_TO_VOTE = "called_to_vote"
    PASSED = "passed"
    FAILED = "failed"
    TABLED = "tabled"
    WITHDRAWN = "withdrawn"


class VoteType(str, enum.Enum):
    ROLL_CALL = "roll_call"
    VOICE = "voice"
    UNANIMOUS_CONSENT = "unanimous_consent"
    BALLOT = "ballot"


@dataclass(frozen=True)
class QuorumRequirement(ValueObject):
    """Defines quorum thresholds for a meeting to conduct official business."""

    minimum_members: int
    minimum_percentage: float = 0.0

    def __post_init__(self) -> None:
        if self.minimum_members < 0:
            raise ValueError(
                f"Minimum members cannot be negative: {self.minimum_members}"
            )
        if not (0.0 <= self.minimum_percentage <= 100.0):
            raise ValueError(
                f"Minimum percentage must be between 0 and 100: {self.minimum_percentage}"
            )

    def is_met(self, attendee_count: int, total_members: int) -> bool:
        """Check whether quorum requirements are satisfied."""
        if attendee_count < self.minimum_members:
            return False
        if total_members > 0 and self.minimum_percentage > 0:
            actual_percentage = (attendee_count / total_members) * 100
            if actual_percentage < self.minimum_percentage:
                return False
        return True
