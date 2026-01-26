"""
Reading Log models for Read to Reduce program.
Children can log reading minutes to reduce their "reading minutes owed" balance.
"""

from datetime import date
from enum import Enum

from sqlalchemy import Boolean, Column, Date, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ReadingLogStatus(str, Enum):
    pending = "pending"  # Awaiting staff approval
    approved = "approved"  # Approved and applied to balance
    rejected = "rejected"  # Rejected by staff


class ReadingLog(Base):
    """Track reading minutes logged by patrons for the Read to Reduce program."""

    __tablename__ = "reading_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    # Reading details
    minutes = Column(Integer, nullable=False)
    book_title = Column(String(500), nullable=True)  # Optional - what they read
    book_author = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)  # Brief description or parent note

    # Status
    status = Column(
        SQLEnum(ReadingLogStatus, name="readinglogstatus", create_type=False),
        default=ReadingLogStatus.pending,
        nullable=False,
    )

    # Approval tracking
    reviewed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Timestamps
    reading_date = Column(
        DateTime(timezone=True), nullable=False
    )  # When they did the reading
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="reading_logs")
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])


class ReadingStats(Base):
    """Track reading gamification stats per user."""

    __tablename__ = "reading_stats"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    # Streak tracking (based on submissions, not approvals)
    current_streak = Column(Integer, default=0, nullable=False)
    longest_streak = Column(Integer, default=0, nullable=False)
    last_log_date = Column(Date, nullable=True)  # Date of last submission

    # Progress stats
    total_approved_minutes = Column(Integer, default=0, nullable=False)
    total_submissions = Column(Integer, default=0, nullable=False)
    unique_books = Column(Integer, default=0, nullable=False)
    notes_written = Column(Integer, default=0, nullable=False)

    # XP (1 per approved minute)
    xp = Column(Integer, default=0, nullable=False)

    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    @property
    def level(self) -> int:
        """Calculate level from XP. Every 100 XP = 1 level."""
        return (self.xp // 100) + 1

    @property
    def xp_to_next_level(self) -> int:
        """XP needed for next level."""
        return 100 - (self.xp % 100)


class ReadingExport(Base):
    """Track reading report exports for verification."""

    __tablename__ = "reading_exports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Verification
    verification_code = Column(String(20), unique=True, nullable=False, index=True)

    # Report params
    date_from = Column(Date, nullable=True)
    date_to = Column(Date, nullable=True)
    teacher_name = Column(String(200), nullable=True)
    school_name = Column(String(200), nullable=True)

    # Stats snapshot at time of export
    total_minutes = Column(Integer, default=0)
    total_sessions = Column(Integer, default=0)
    books_read = Column(Text, nullable=True)  # JSON array of book titles

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)  # Optional expiry

    # Relationships
    user = relationship("User")


# ============================================================================
# Reading Programs & Challenges (Summer Reading, Year-Round Programs)
# ============================================================================


class ReadingProgramType(str, Enum):
    """Types of reading programs."""

    summer = "summer"  # Summer reading challenge
    winter = "winter"  # Winter reading challenge
    year_round = "year_round"  # Ongoing reading program
    special = "special"  # Special event-based program


class ReadingProgram(Base):
    """Reading programs and challenges (summer reading, etc)."""

    __tablename__ = "reading_programs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)

    # Program type
    program_type = Column(
        SQLEnum(ReadingProgramType, name="readingprogramtype", create_type=False),
        default=ReadingProgramType.year_round,
        nullable=False,
    )

    # Target audience
    age_group = Column(
        String(50), nullable=True
    )  # e.g. "Children", "Teens", "Adults", "All Ages"
    target_age_min = Column(Integer, nullable=True)
    target_age_max = Column(Integer, nullable=True)

    # Program dates
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    # Reading goal configuration
    reading_goal_type = Column(String(20), nullable=True)  # "minutes", "books", "pages"
    reading_goal_value = Column(Integer, nullable=True)  # Target value

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Relationships
    registrations = relationship(
        "ReadingRegistration", back_populates="program", cascade="all, delete-orphan"
    )
    created_by = relationship("User", foreign_keys=[created_by_id])


class ReadingRegistration(Base):
    """Patron registration in a reading program."""

    __tablename__ = "reading_registrations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Registration details
    registered_at = Column(DateTime(timezone=True), server_default=func.now())
    goal_target = Column(
        Integer, nullable=True
    )  # Personal goal (can override program default)

    # Relationships
    user = relationship("User", backref="reading_program_registrations")
    program = relationship("ReadingProgram", back_populates="registrations")
    log_entries = relationship(
        "ReadingLogEntry", back_populates="registration", cascade="all, delete-orphan"
    )


class ReadingLogEntry(Base):
    """Individual reading log entry for a program registration."""

    __tablename__ = "reading_log_entries"

    id = Column(Integer, primary_key=True, index=True)
    registration_id = Column(
        Integer,
        ForeignKey("reading_registrations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Reading activity
    logged_at = Column(DateTime(timezone=True), server_default=func.now())
    books_read = Column(Integer, default=0, nullable=False)
    minutes_read = Column(Integer, default=0, nullable=False)
    pages_read = Column(Integer, default=0, nullable=False)

    # Book details (optional)
    title = Column(String(500), nullable=True)
    author = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)
    rating = Column(Integer, nullable=True)  # 1-5 star rating
    book_cover_url = Column(String(500), nullable=True)

    # Relationships
    registration = relationship("ReadingRegistration", back_populates="log_entries")


class ReadingAchievement(Base):
    """Unlocked achievements/badges for reading programs."""

    __tablename__ = "reading_achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Badge details
    badge_id = Column(
        String(100), nullable=False
    )  # e.g. "first-book", "bookworm", "speed-reader"
    badge_name = Column(String(200), nullable=False)  # Display name
    badge_description = Column(Text, nullable=True)  # What this badge is for

    # Unlock timestamp
    unlocked_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", backref="reading_achievements")
    program = relationship("ReadingProgram", backref="achievements")
