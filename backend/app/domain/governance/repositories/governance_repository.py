"""
Repository interfaces for the Governance bounded context aggregates.
"""

from __future__ import annotations

from abc import abstractmethod
from datetime import datetime

from app.domain.shared.interfaces.repository import EventSourcedRepository
from app.domain.governance.aggregates.board_meeting import BoardMeeting
from app.domain.governance.aggregates.motion import Motion
from app.domain.governance.value_objects import MeetingStatus, MotionStatus


class MeetingRepository(EventSourcedRepository[BoardMeeting]):
    """
    Repository for persisting and retrieving BoardMeeting aggregates.

    The event-sourced implementation stores/loads events from the event store.
    """

    @abstractmethod
    async def find_by_status(self, status: MeetingStatus) -> list[BoardMeeting]:
        """Find all meetings with a given status."""
        ...

    @abstractmethod
    async def find_upcoming(self, limit: int = 20) -> list[BoardMeeting]:
        """Find upcoming scheduled meetings."""
        ...

    @abstractmethod
    async def find_by_date_range(
        self, start: datetime, end: datetime
    ) -> list[BoardMeeting]:
        """Find meetings within a date range."""
        ...


class MotionRepository(EventSourcedRepository[Motion]):
    """
    Repository for persisting and retrieving Motion aggregates.

    The event-sourced implementation stores/loads events from the event store.
    """

    @abstractmethod
    async def find_by_meeting(self, meeting_id: str) -> list[Motion]:
        """Find all motions for a given meeting."""
        ...

    @abstractmethod
    async def find_by_status(self, status: MotionStatus) -> list[Motion]:
        """Find all motions with a given status."""
        ...

    @abstractmethod
    async def find_by_proposer(self, member_id: str) -> list[Motion]:
        """Find all motions proposed by a specific member."""
        ...
