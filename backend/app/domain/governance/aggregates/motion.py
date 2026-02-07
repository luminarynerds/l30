"""
Motion Aggregate Root - manages parliamentary procedure for formal proposals.

A Motion represents the lifecycle of a formal proposal during a board meeting:
  Draft -> Pending -> Seconded -> Under Discussion -> Called to Vote -> Passed/Failed
                                                                     -> Tabled
                   -> Withdrawn

All state transitions happen through domain events.
The aggregate enforces parliamentary procedure invariants.
"""

from __future__ import annotations

import uuid

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.governance.events import (
    MotionProposed,
    MotionSeconded,
    VoteRecorded,
    MotionPassed,
    MotionFailed,
)
from app.domain.governance.value_objects import MotionStatus, VoteType


class Motion(AggregateRoot):
    """
    Aggregate root for parliamentary motions.

    Invariants:
    - A motion must be proposed before any other action
    - A motion must be seconded before it can be discussed or voted on
    - A vote can only be called when the motion is under discussion
    - A motion cannot be voted on without quorum in the parent meeting
    - The proposer cannot second their own motion
    - Once passed or failed, a motion cannot be modified
    """

    def __init__(self) -> None:
        super().__init__()
        self.meeting_id: str = ""
        self.motion_text: str = ""
        self.status: MotionStatus = MotionStatus.DRAFT
        self.proposed_by: str = ""
        self.seconded_by: str = ""
        self.vote_type: VoteType | None = None
        self.ayes: int = 0
        self.nays: int = 0
        self.abstentions: int = 0
        self.vote_result: str = ""
        self.vote_id: str = ""

    # --- Commands (state transitions) ---

    def propose(
        self,
        motion_id: str,
        meeting_id: str,
        motion_text: str,
        proposed_by: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Formally propose a motion during a meeting."""
        self._apply(
            MotionProposed(
                motion_id=motion_id,
                meeting_id=meeting_id,
                motion_text=motion_text,
                proposed_by=proposed_by,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def second(
        self,
        seconded_by: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Second a pending motion."""
        if self.status != MotionStatus.PENDING:
            raise ValueError(
                f"Cannot second motion {self._id} in status {self.status.value}"
            )

        if seconded_by == self.proposed_by:
            raise ValueError(
                f"Member {seconded_by} cannot second their own motion"
            )

        self._apply(
            MotionSeconded(
                motion_id=self._id,
                seconded_by=seconded_by,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def open_discussion(self) -> None:
        """Open the motion for discussion after it has been seconded."""
        if self.status != MotionStatus.SECONDED:
            raise ValueError(
                f"Cannot open discussion on motion {self._id} in status {self.status.value}; "
                f"motion must be seconded first"
            )
        self.status = MotionStatus.UNDER_DISCUSSION

    def call_vote(self, vote_type: VoteType = VoteType.ROLL_CALL) -> None:
        """Call the motion to a vote, closing discussion."""
        if self.status != MotionStatus.UNDER_DISCUSSION:
            raise ValueError(
                f"Cannot call vote on motion {self._id} in status {self.status.value}; "
                f"motion must be under discussion"
            )
        self.status = MotionStatus.CALLED_TO_VOTE
        self.vote_type = vote_type

    def record_vote(
        self,
        ayes: int,
        nays: int,
        abstentions: int = 0,
        quorum_met: bool = True,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """
        Record the outcome of a vote on this motion.

        Business rules:
        - Motion must be in called_to_vote status
        - Quorum must be met in the parent meeting
        - Simple majority (ayes > nays) determines passage
        """
        if self.status != MotionStatus.CALLED_TO_VOTE:
            raise ValueError(
                f"Cannot record vote on motion {self._id} in status {self.status.value}; "
                f"motion must be called to vote first"
            )

        if not quorum_met:
            raise ValueError(
                f"Cannot record vote on motion {self._id}: quorum not met"
            )

        passed = ayes > nays
        vote_result = "passed" if passed else "failed"
        vote_id = str(uuid.uuid4())

        self._apply(
            VoteRecorded(
                motion_id=self._id,
                vote_result=vote_result,
                ayes=ayes,
                nays=nays,
                abstentions=abstentions,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

        if passed:
            self._apply(
                MotionPassed(
                    motion_id=self._id,
                    vote_id=vote_id,
                    metadata=self._make_metadata(actor_id, correlation_id),
                )
            )
        else:
            self._apply(
                MotionFailed(
                    motion_id=self._id,
                    vote_id=vote_id,
                    metadata=self._make_metadata(actor_id, correlation_id),
                )
            )

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, MotionProposed):
            self._id = event.motion_id
            self.meeting_id = event.meeting_id
            self.motion_text = event.motion_text
            self.proposed_by = event.proposed_by
            self.status = MotionStatus.PENDING
        elif isinstance(event, MotionSeconded):
            self.seconded_by = event.seconded_by
            self.status = MotionStatus.SECONDED
        elif isinstance(event, VoteRecorded):
            self.ayes = event.ayes
            self.nays = event.nays
            self.abstentions = event.abstentions
            self.vote_result = event.vote_result
        elif isinstance(event, MotionPassed):
            self.status = MotionStatus.PASSED
            self.vote_id = event.vote_id
        elif isinstance(event, MotionFailed):
            self.status = MotionStatus.FAILED
            self.vote_id = event.vote_id
