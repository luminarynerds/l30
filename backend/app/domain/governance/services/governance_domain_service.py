"""
Governance Domain Service - orchestrates operations that span multiple aggregates.

Domain services handle operations that don't naturally belong to a single aggregate.
For example, proposing a motion involves both the BoardMeeting aggregate (verifying
the meeting is in progress) and the Motion aggregate (creating the proposal).
"""

from __future__ import annotations

import uuid
from datetime import datetime

from app.domain.governance.aggregates import BoardMeeting, Motion
from app.domain.governance.repositories import MeetingRepository, MotionRepository
from app.domain.governance.value_objects import (
    MeetingType,
    MeetingStatus,
    MotionStatus,
    VoteType,
    QuorumRequirement,
)
from app.domain.shared.events.base import DomainEvent


class GovernanceDomainService:
    """
    Coordinates complex governance operations that cross aggregate boundaries.

    This service enforces cross-aggregate invariants such as ensuring a meeting
    is in progress before motions can be proposed and that quorum is met before
    votes are recorded.
    """

    def __init__(
        self,
        meeting_repo: MeetingRepository,
        motion_repo: MotionRepository,
    ) -> None:
        self._meeting_repo = meeting_repo
        self._motion_repo = motion_repo

    async def schedule_meeting(
        self,
        meeting_type: MeetingType,
        scheduled_date: datetime,
        location: str,
        is_virtual: bool = False,
        actor_id: str | None = None,
    ) -> BoardMeeting:
        """Schedule a new board meeting."""
        meeting = BoardMeeting()
        meeting_id = str(uuid.uuid4())

        meeting.schedule(
            meeting_id=meeting_id,
            meeting_type=meeting_type,
            scheduled_date=scheduled_date,
            location=location,
            is_virtual=is_virtual,
            actor_id=actor_id,
        )
        await self._meeting_repo.save(meeting)
        return meeting

    async def convene_meeting(
        self,
        meeting_id: str,
        attendees: list[str],
        quorum_requirement: QuorumRequirement,
        total_members: int,
        actor_id: str | None = None,
    ) -> BoardMeeting:
        """Convene (call to order) a scheduled meeting."""
        meeting = await self._meeting_repo.get_by_id(meeting_id)
        if meeting is None:
            raise ValueError(f"Meeting {meeting_id} not found")

        meeting.convene(
            attendees=attendees,
            quorum_requirement=quorum_requirement,
            total_members=total_members,
            actor_id=actor_id,
        )
        await self._meeting_repo.save(meeting)
        return meeting

    async def adjourn_meeting(
        self,
        meeting_id: str,
        actor_id: str | None = None,
    ) -> BoardMeeting:
        """Adjourn an in-progress meeting."""
        meeting = await self._meeting_repo.get_by_id(meeting_id)
        if meeting is None:
            raise ValueError(f"Meeting {meeting_id} not found")

        meeting.adjourn(actor_id=actor_id)
        await self._meeting_repo.save(meeting)
        return meeting

    async def propose_motion(
        self,
        meeting_id: str,
        motion_text: str,
        proposed_by: str,
        actor_id: str | None = None,
    ) -> Motion:
        """
        Propose a motion during a meeting.

        Enforces:
        - Meeting must exist and be in progress
        - Creates the motion aggregate linked to the meeting
        """
        meeting = await self._meeting_repo.get_by_id(meeting_id)
        if meeting is None:
            raise ValueError(f"Meeting {meeting_id} not found")
        if meeting.status != MeetingStatus.IN_PROGRESS:
            raise ValueError(
                f"Cannot propose motion: meeting {meeting_id} is not in progress"
            )

        motion = Motion()
        motion_id = str(uuid.uuid4())

        motion.propose(
            motion_id=motion_id,
            meeting_id=meeting_id,
            motion_text=motion_text,
            proposed_by=proposed_by,
            actor_id=actor_id,
        )
        await self._motion_repo.save(motion)

        # Track motion on the meeting
        meeting.motions.append(motion_id)
        await self._meeting_repo.save(meeting)

        return motion

    async def second_motion(
        self,
        motion_id: str,
        seconded_by: str,
        actor_id: str | None = None,
    ) -> Motion:
        """Second a pending motion."""
        motion = await self._motion_repo.get_by_id(motion_id)
        if motion is None:
            raise ValueError(f"Motion {motion_id} not found")

        motion.second(seconded_by=seconded_by, actor_id=actor_id)
        await self._motion_repo.save(motion)
        return motion

    async def conduct_vote(
        self,
        motion_id: str,
        ayes: int,
        nays: int,
        abstentions: int = 0,
        vote_type: VoteType = VoteType.ROLL_CALL,
        actor_id: str | None = None,
    ) -> Motion:
        """
        Conduct a vote on a motion.

        Enforces:
        - Motion must exist and be seconded
        - Opens discussion, calls vote, and records the result
        - Quorum must be met in the parent meeting
        """
        motion = await self._motion_repo.get_by_id(motion_id)
        if motion is None:
            raise ValueError(f"Motion {motion_id} not found")

        # Verify meeting has quorum
        meeting = await self._meeting_repo.get_by_id(motion.meeting_id)
        if meeting is None:
            raise ValueError(f"Meeting {motion.meeting_id} not found for motion")

        if not meeting.quorum_met:
            raise ValueError(
                f"Cannot vote on motion {motion_id}: quorum not met in meeting {motion.meeting_id}"
            )

        # Advance through parliamentary procedure if needed
        if motion.status == MotionStatus.SECONDED:
            motion.open_discussion()
        if motion.status == MotionStatus.UNDER_DISCUSSION:
            motion.call_vote(vote_type)

        motion.record_vote(
            ayes=ayes,
            nays=nays,
            abstentions=abstentions,
            quorum_met=meeting.quorum_met,
            actor_id=actor_id,
        )
        await self._motion_repo.save(motion)
        return motion

    def collect_events(self, *aggregates: BoardMeeting | Motion) -> list[DomainEvent]:
        """Collect uncommitted events from aggregates for publishing."""
        events: list[DomainEvent] = []
        for aggregate in aggregates:
            events.extend(aggregate.uncommitted_events)
        return events
