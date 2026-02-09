"""Room and RoomReservation models for the library room reservation system."""

from datetime import datetime
from enum import Enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Index, Integer,
                        String, Text, text)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class RoomType(str, Enum):
    """Type of room - determines approval workflow."""
    study_room = "study_room"  # Auto-approved
    meeting_room = "meeting_room"  # Requires staff approval
    computer_lab = "computer_lab"  # Auto-approved
    event_space = "event_space"  # Requires staff approval


class ReservationStatus(str, Enum):
    """Status of a room reservation."""
    pending = "pending"  # Awaiting approval (meeting rooms)
    confirmed = "confirmed"  # Approved and confirmed
    checked_in = "checked_in"  # Patron has checked in
    completed = "completed"  # Reservation ended normally
    cancelled = "cancelled"  # Cancelled by patron or staff
    no_show = "no_show"  # Patron didn't check in within grace period
    rejected = "rejected"  # Staff rejected the request


class RecurrencePattern(str, Enum):
    """Pattern for recurring reservations."""
    daily = "daily"
    weekly = "weekly"
    biweekly = "biweekly"
    monthly = "monthly"


class RoomWaitlistStatus(str, Enum):
    """Status of a waitlist entry."""
    pending = "pending"  # Waiting for room availability
    notified = "notified"  # Patron was notified of availability
    accepted = "accepted"  # Patron accepted the availability
    rejected = "rejected"  # Patron rejected the availability
    expired = "expired"  # Waitlist entry expired
    cancelled = "cancelled"  # Patron cancelled the waitlist request


class Room(Base):
    """Library room available for reservation."""
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Branch/location association (nullable for single-branch libraries)
    branch_id = Column(Integer, nullable=True)
    branch_name = Column(String(255), nullable=True)

    # Room characteristics
    room_type = Column(
        SQLEnum(RoomType, name="roomtype", create_type=False),
        default=RoomType.study_room,
        nullable=False,
    )
    capacity = Column(Integer, nullable=False, default=4)
    floor = Column(String(50), nullable=True)
    room_number = Column(String(50), nullable=True)

    # Available equipment/amenities (stored as array)
    amenities = Column(ARRAY(String(100)), nullable=True, default=list)

    # Equipment add-ons available for this room
    available_equipment = Column(JSONB, nullable=True, default=list)
    # Example: [{"id": "projector", "name": "Projector", "requires_staff": false},
    #           {"id": "video_conf", "name": "Video Conferencing", "requires_staff": true}]

    # Booking rules
    requires_approval = Column(Boolean, default=False)
    max_duration_minutes = Column(Integer, default=120)  # Maximum booking length
    min_duration_minutes = Column(Integer, default=30)   # Minimum booking length
    advance_booking_days = Column(Integer, default=14)   # How far in advance can book
    min_advance_hours = Column(Integer, default=1)       # Minimum hours before reservation

    # Operating hours (stored as JSON for flexibility)
    # Example: {"monday": {"open": "09:00", "close": "21:00"}, ...}
    operating_hours = Column(JSONB, nullable=True)

    # Images
    image_url = Column(String(500), nullable=True)

    # Status
    is_active = Column(Boolean, default=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    reservations = relationship("RoomReservation", back_populates="room", lazy="dynamic")

    __table_args__ = (
        # Composite index for room listing queries
        Index("ix_rooms_active_type", "is_active", "room_type"),
        Index("ix_rooms_branch_active", "branch_id", "is_active"),
    )


class RoomReservation(Base):
    """A reservation for a library room."""
    __tablename__ = "room_reservations"

    id = Column(Integer, primary_key=True, index=True)

    # Room and patron references
    room_id = Column(
        Integer,
        ForeignKey("rooms.id", ondelete="CASCADE"),
    )
    patron_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
    )

    # Reservation timing
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)

    # Status tracking
    status = Column(
        SQLEnum(ReservationStatus, name="reservationstatus", create_type=False),
        default=ReservationStatus.pending,
        nullable=False,
    )

    # Booking details
    purpose = Column(String(500), nullable=True)
    attendee_count = Column(Integer, default=1)

    # Equipment add-ons requested
    equipment_requested = Column(ARRAY(String(100)), nullable=True, default=list)
    # Example: ["projector", "whiteboard", "video_conf"]

    # Contact information (for non-logged-in users or group bookings)
    contact_name = Column(String(255), nullable=True)
    contact_email = Column(String(255), nullable=True, index=True)
    contact_phone = Column(String(50), nullable=True)

    # Recurring reservation support
    is_recurring = Column(Boolean, default=False)
    recurrence_pattern = Column(
        SQLEnum(RecurrencePattern, name="recurrencepattern", create_type=False),
    )
    recurrence_end_date = Column(DateTime(timezone=True), nullable=True)
    parent_reservation_id = Column(
        Integer,
        ForeignKey("room_reservations.id", ondelete="SET NULL"),
        index=True
    )

    # Approval workflow
    approved_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(String(500), nullable=True)

    # Check-in tracking for no-show detection
    checked_in_at = Column(DateTime(timezone=True), nullable=True)

    # Cancellation tracking
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    cancellation_reason = Column(String(500), nullable=True)

    # Staff override (for priority bookings or emergencies)
    is_staff_override = Column(Boolean, default=False)
    override_reason = Column(String(500), nullable=True)

    # Notes
    internal_notes = Column(Text, nullable=True)  # Staff-only notes

    # Notification tracking
    confirmation_sent_at = Column(DateTime(timezone=True), nullable=True)
    reminder_sent_at = Column(DateTime(timezone=True), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    room = relationship("Room", back_populates="reservations")
    patron = relationship("User", foreign_keys=[patron_id], backref="room_reservations")
    approver = relationship("User", foreign_keys=[approved_by])
    canceller = relationship("User", foreign_keys=[cancelled_by])
    parent_reservation = relationship("RoomReservation", remote_side=[id], backref="child_reservations")

    # Partial unique constraint: prevent overlapping confirmed/checked_in reservations
    __table_args__ = (
        # Composite index for availability queries (room + time range + status)
        Index("ix_reservations_room_time", "room_id", "start_time", "end_time"),
        # Index for patron's reservations
        Index("ix_reservations_patron_status", "patron_id", "status"),
        # Index for upcoming reservations (for reminders)
        Index("ix_reservations_start_status", "start_time", "status"),
        # Index for no-show detection
        Index(
            "ix_reservations_noshow_check",
            "start_time",
            "status",
            "checked_in_at",
            postgresql_where=text("status = 'confirmed' AND checked_in_at IS NULL"),
        ),
    )


class RoomEquipment(Base):
    """Equipment items that can be added to room reservations."""
    __tablename__ = "room_equipment"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    equipment_code = Column(String(50), nullable=False, unique=True)  # e.g., "projector", "whiteboard"

    # Availability
    total_quantity = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)

    # Requirements
    requires_staff_setup = Column(Boolean, default=False)
    setup_instructions = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class RoomUsageStats(Base):
    """Aggregated usage statistics for rooms (updated periodically)."""
    __tablename__ = "room_usage_stats"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)

    # Time period
    date = Column(DateTime(timezone=True), nullable=False)

    # Metrics
    total_reservations = Column(Integer, default=0)
    completed_reservations = Column(Integer, default=0)
    cancelled_reservations = Column(Integer, default=0)
    no_show_count = Column(Integer, default=0)
    total_hours_booked = Column(Integer, default=0)  # In minutes
    total_attendees = Column(Integer, default=0)

    # Peak hours tracking (JSON with hour -> count mapping)
    hourly_usage = Column(JSONB, nullable=True, default=dict)

    # Relationships
    room = relationship("Room")

    __table_args__ = (
        Index("ix_room_stats_room_date", "room_id", "date", unique=True),
    )


class RoomWaitlist(Base):
    """Waitlist for patrons waiting for room availability."""
    __tablename__ = "room_waitlist"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Desired booking details
    desired_start_time = Column(DateTime(timezone=True), nullable=False)
    desired_end_time = Column(DateTime(timezone=True), nullable=False)
    desired_date = Column(DateTime(timezone=True), nullable=False)

    # Waitlist management
    status = Column(
        SQLEnum(RoomWaitlistStatus, name="roomwaitliststatus", create_type=False),
        default=RoomWaitlistStatus.pending,
        nullable=False,
        index=True
    )
    position = Column(Integer, nullable=True)  # Position in waitlist queue
    expires_at = Column(DateTime(timezone=True), nullable=False)  # When waitlist entry expires

    # Notification tracking
    notification_sent_at = Column(DateTime(timezone=True), nullable=True)
    response_by = Column(DateTime(timezone=True), nullable=True)  # Deadline for patron to respond

    # Notes
    notes = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    room = relationship("Room", backref="waitlist_entries")
    user = relationship("User", backref="room_waitlist_entries")

    __table_args__ = (
        Index("ix_room_waitlist_room_status", "room_id", "status"),
        Index("ix_room_waitlist_user_status", "user_id", "status"),
        Index("ix_room_waitlist_expires", "expires_at"),
    )
