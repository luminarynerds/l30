"""
BoardMeeting Aggregate Root - manages the lifecycle of a board meeting.

A BoardMeeting represents the full lifecycle of a governance meeting:
  Scheduled -> In Progress -> Adjourned
            -> Cancelled

All state transitions happen through domain events.
The aggregate enforces all business invariants for meeting operations.
"""

from __future__ import annotations

from datetime import datetime, timezone

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.governance.events import (
    MeetingScheduled,
    MeetingConvened,
    MeetingAdjourned,
)
from app.domain.governance.value_objects import MeetingType, MeetingStatus, QuorumRequirement


class BoardMeeting(AggregateRoot):
    """
    Aggregate root for the board meeting lifecycle.

    Invariants:
    - A meeting must be scheduled before it can be convened
    - A meeting can only be convened if it is in scheduled status
    - A meeting can only be adjourned if it is in progress
    - Agenda items can only be added before the meeting is adjourned
    - Quorum must be assessed when convening
    """

    def __init__(self) -> None:
        super().__init__()
        self.meeting_type: MeetingType = MeetingType.REGULAR
        self.status: MeetingStatus = MeetingStatus.SCHEDULED
        self.scheduled_date: str = ""
        self.location: str = ""
        self.is_virtual: bool = False
        self.quorum_met: bool = False
        self.attendees: list[str] = []
        self.motions: list[str] = []
        self.agenda_items: list[str] = []

    # --- Commands (state transitions) ---

    def schedule(
        self,
        meeting_id: str,
        meeting_type: MeetingType,
        scheduled_date: datetime,
        location: str,
        is_virtual: bool = False,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Schedule a new board meeting."""
        self._apply(
            MeetingScheduled(
                meeting_id=meeting_id,
                meeting_type=meeting_type.value,
                scheduled_date=scheduled_date.isoformat(),
                location=location,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )
        self.is_virtual = is_virtual

    def convene(
        self,
        attendees: list[str],
        quorum_requirement: QuorumRequirement,
        total_members: int,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Call the meeting to order."""
        if self.status != MeetingStatus.SCHEDULED:
            raise ValueError(
                f"Cannot convene meeting {self._id} in status {self.status.value}"
            )

        quorum_met = quorum_requirement.is_met(len(attendees), total_members)
        self.attendees = list(attendees)

        self._apply(
            MeetingConvened(
                meeting_id=self._id,
                quorum_met=quorum_met,
                attendee_count=len(attendees),
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def adjourn(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Adjourn the meeting."""
        if self.status != MeetingStatus.IN_PROGRESS:
            raise ValueError(
                f"Cannot adjourn meeting {self._id} in status {self.status.value}"
            )

        self._apply(
            MeetingAdjourned(
                meeting_id=self._id,
                adjourned_at=datetime.now(timezone.utc).isoformat(),
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def add_agenda_item(self, item: str) -> None:
        """Add an item to the meeting agenda."""
        if self.status == MeetingStatus.ADJOURNED:
            raise ValueError(
                f"Cannot add agenda items to adjourned meeting {self._id}"
            )
        if self.status == MeetingStatus.CANCELLED:
            raise ValueError(
                f"Cannot add agenda items to cancelled meeting {self._id}"
            )
        self.agenda_items.append(item)

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, MeetingScheduled):
            self._id = event.meeting_id
            self.meeting_type = MeetingType(event.meeting_type)
            self.scheduled_date = event.scheduled_date
            self.location = event.location
            self.status = MeetingStatus.SCHEDULED
        elif isinstance(event, MeetingConvened):
            self.quorum_met = event.quorum_met
            self.status = MeetingStatus.IN_PROGRESS
        elif isinstance(event, MeetingAdjourned):
            self.status = MeetingStatus.ADJOURNED
