"""
Domain events for the Governance bounded context.

These events represent state transitions in the meeting and motion lifecycles.
They are published to the event store and message bus for cross-context communication.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- Meeting Events ---


@EventRegistry.register
@dataclass(frozen=True)
class MeetingScheduled(DomainEvent):
    """A board meeting has been scheduled."""

    meeting_id: str = ""
    meeting_type: str = ""
    scheduled_date: str = ""  # ISO datetime
    location: str = ""

    @property
    def aggregate_type(self) -> str:
        return "BoardMeeting"

    @property
    def aggregate_id(self) -> str:
        return self.meeting_id


@EventRegistry.register
@dataclass(frozen=True)
class MeetingConvened(DomainEvent):
    """A scheduled meeting has been called to order."""

    meeting_id: str = ""
    quorum_met: bool = False
    attendee_count: int = 0

    @property
    def aggregate_type(self) -> str:
        return "BoardMeeting"

    @property
    def aggregate_id(self) -> str:
        return self.meeting_id


@EventRegistry.register
@dataclass(frozen=True)
class MeetingAdjourned(DomainEvent):
    """A meeting has been adjourned."""

    meeting_id: str = ""
    adjourned_at: str = ""  # ISO datetime

    @property
    def aggregate_type(self) -> str:
        return "BoardMeeting"

    @property
    def aggregate_id(self) -> str:
        return self.meeting_id


# --- Motion Events ---


@EventRegistry.register
@dataclass(frozen=True)
class MotionProposed(DomainEvent):
    """A motion has been formally proposed during a meeting."""

    motion_id: str = ""
    meeting_id: str = ""
    motion_text: str = ""
    proposed_by: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Motion"

    @property
    def aggregate_id(self) -> str:
        return self.motion_id


@EventRegistry.register
@dataclass(frozen=True)
class MotionSeconded(DomainEvent):
    """A proposed motion has been seconded by another member."""

    motion_id: str = ""
    seconded_by: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Motion"

    @property
    def aggregate_id(self) -> str:
        return self.motion_id


@EventRegistry.register
@dataclass(frozen=True)
class VoteRecorded(DomainEvent):
    """A vote has been taken on a motion."""

    motion_id: str = ""
    vote_result: str = ""  # "passed" or "failed"
    ayes: int = 0
    nays: int = 0
    abstentions: int = 0

    @property
    def aggregate_type(self) -> str:
        return "Motion"

    @property
    def aggregate_id(self) -> str:
        return self.motion_id


@EventRegistry.register
@dataclass(frozen=True)
class MotionPassed(DomainEvent):
    """A motion has passed following a successful vote."""

    motion_id: str = ""
    vote_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Motion"

    @property
    def aggregate_id(self) -> str:
        return self.motion_id


@EventRegistry.register
@dataclass(frozen=True)
class MotionFailed(DomainEvent):
    """A motion has failed following an unsuccessful vote."""

    motion_id: str = ""
    vote_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Motion"

    @property
    def aggregate_id(self) -> str:
        return self.motion_id
