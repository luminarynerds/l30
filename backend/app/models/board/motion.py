from enum import Enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ...core.database import Base


class MotionType(str, Enum):
    MAIN = "main"  # Primary motion introducing new business
    AMENDMENT = "amendment"  # Modifies a pending motion
    SUBSIDIARY = "subsidiary"  # Applied to other motions (postpone, refer, etc.)
    PRIVILEGED = "privileged"  # Urgent matters (recess, adjourn)
    INCIDENTAL = "incidental"  # Procedural (point of order, appeal)


class MotionStatus(str, Enum):
    DRAFT = "draft"  # Being prepared
    PENDING = "pending"  # Awaiting second
    SECONDED = "seconded"  # Has a second, ready for discussion
    UNDER_DISCUSSION = "under_discussion"  # Being discussed
    CALLED_TO_VOTE = "called_to_vote"  # Discussion closed, voting
    PASSED = "passed"  # Approved
    FAILED = "failed"  # Not approved
    TABLED = "tabled"  # Postponed indefinitely
    WITHDRAWN = "withdrawn"  # Withdrawn by mover
    REFERRED = "referred"  # Referred to committee
    AMENDED = "amended"  # Motion was amended


class ResolutionStatus(str, Enum):
    DRAFT = "draft"
    PROPOSED = "proposed"
    UNDER_REVIEW = "under_review"
    ADOPTED = "adopted"
    REJECTED = "rejected"
    SUPERSEDED = "superseded"
    RESCINDED = "rescinded"


class BoardMotion(Base):
    """Tracks formal motions made during board meetings."""
    __tablename__ = "board_motions"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(
        Integer,
        ForeignKey("board_meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    motion_type = Column(String(30), nullable=False, default="main", index=True)
    status = Column(String(30), nullable=False, default="draft", index=True)

    # Motion content
    motion_number = Column(String(50))  # e.g., "2026-001"
    title = Column(String(500), nullable=False)
    motion_text = Column(Text, nullable=False)  # The actual motion wording
    rationale = Column(Text)  # Why this motion is being proposed

    # If this is an amendment, link to parent motion
    parent_motion_id = Column(Integer, ForeignKey("board_motions.id"), nullable=True)
    amended_text = Column(Text)  # For amendments, the proposed new text

    # Motion workflow
    moved_by_id = Column(Integer, ForeignKey("board_members.id"), nullable=False)
    moved_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    seconded_by_id = Column(Integer, ForeignKey("board_members.id"))
    seconded_at = Column(DateTime(timezone=True))

    # Discussion tracking
    discussion_opened_at = Column(DateTime(timezone=True))
    discussion_closed_at = Column(DateTime(timezone=True))
    discussion_notes = Column(Text)  # Summary of key discussion points

    # Vote tracking (links to BoardVote for detailed vote records)
    vote_id = Column(Integer, ForeignKey("board_votes.id"))
    vote_called_at = Column(DateTime(timezone=True))

    # Outcome
    outcome_recorded_at = Column(DateTime(timezone=True))
    outcome_notes = Column(Text)

    # For referred motions
    referred_to_committee_id = Column(Integer, ForeignKey("board_committees.id"))
    referred_at = Column(DateTime(timezone=True))
    referred_notes = Column(Text)

    # For tabled motions
    tabled_at = Column(DateTime(timezone=True))
    tabled_until = Column(DateTime(timezone=True))
    tabled_reason = Column(Text)

    # For withdrawn motions
    withdrawn_at = Column(DateTime(timezone=True))
    withdrawn_reason = Column(Text)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    # DISABLED: meeting = relationship("BoardMeeting", backref="motions")
    # Self-referential relationship with lazy loading to prevent circular reference GC issues
    # DISABLED: parent_motion = relationship(
        "BoardMotion",
        remote_side=[id],
        back_populates="amendments",
        lazy="select"
    )
    # DISABLED: amendments = relationship(
        "BoardMotion",
        back_populates="parent_motion",
        lazy="select"
    )
    # DISABLED: moved_by = relationship("BoardMember", foreign_keys=[moved_by_id])
    # DISABLED: seconded_by = relationship("BoardMember", foreign_keys=[seconded_by_id])
    # DISABLED: vote = relationship("BoardVote")
    # DISABLED: referred_to_committee = relationship("Committee")
    # DISABLED: created_by = relationship("User", foreign_keys=[created_by_id])


class BoardResolution(Base):
    """Formal resolutions adopted by the board."""
    __tablename__ = "board_resolutions"

    id = Column(Integer, primary_key=True, index=True)

    # Resolution identification
    resolution_number = Column(String(50), nullable=False, unique=True, index=True)  # e.g., "RES-2026-001"
    title = Column(String(500), nullable=False)
    status = Column(String(30), nullable=False, default="draft", index=True)

    # Content
    preamble = Column(Text)  # "WHEREAS" clauses
    resolution_text = Column(Text, nullable=False)  # "RESOLVED" clauses
    summary = Column(Text)  # Plain language summary

    # Categories for organization
    category = Column(String(100), index=True)  # e.g., "Policy", "Budget", "Personnel"
    tags = Column(JSONB, default=list)

    # Source
    originating_motion_id = Column(Integer, ForeignKey("board_motions.id"))
    meeting_id = Column(Integer, ForeignKey("board_meetings.id"))
    committee_id = Column(Integer, ForeignKey("board_committees.id"))

    # Adoption
    proposed_date = Column(DateTime(timezone=True))
    proposed_by_id = Column(Integer, ForeignKey("board_members.id"))

    adopted_date = Column(DateTime(timezone=True))
    adopted_vote_id = Column(Integer, ForeignKey("board_votes.id"))

    # Effective dates
    effective_date = Column(DateTime(timezone=True))
    expiration_date = Column(DateTime(timezone=True))  # For time-limited resolutions

    # Supersession
    supersedes_resolution_id = Column(Integer, ForeignKey("board_resolutions.id"))
    superseded_by_resolution_id = Column(Integer, ForeignKey("board_resolutions.id"))
    superseded_date = Column(DateTime(timezone=True))

    # Rescission
    rescinded_date = Column(DateTime(timezone=True))
    rescinded_by_motion_id = Column(Integer, ForeignKey("board_motions.id"))
    rescinded_reason = Column(Text)

    # Publication
    is_public = Column(Boolean, default=True, index=True)
    published_date = Column(DateTime(timezone=True))
    published_by_id = Column(Integer, ForeignKey("users.id"))

    # Attachments - linked to board documents
    attachment_document_ids = Column(JSONB, default=list)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    # DISABLED: originating_motion = relationship("BoardMotion", foreign_keys=[originating_motion_id])
    # DISABLED: meeting = relationship("BoardMeeting", backref="resolutions")
    # DISABLED: committee = relationship("Committee", backref="resolutions")
    # DISABLED: proposed_by = relationship("BoardMember", foreign_keys=[proposed_by_id])
    # DISABLED: adopted_vote = relationship("BoardVote")
    # DISABLED: supersedes = relationship("BoardResolution", foreign_keys=[supersedes_resolution_id], remote_side=[id])
    # DISABLED: superseded_by = relationship("BoardResolution", foreign_keys=[superseded_by_resolution_id], remote_side=[id])
    # DISABLED: rescinded_by_motion = relationship("BoardMotion", foreign_keys=[rescinded_by_motion_id])
    # DISABLED: created_by = relationship("User", foreign_keys=[created_by_id])
    # DISABLED: published_by = relationship("User", foreign_keys=[published_by_id])
