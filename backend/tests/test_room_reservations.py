"""
Tests for the room reservation system.
"""

import pytest
from datetime import datetime, timedelta, timezone

from app.models.room import (
    Room, RoomReservation, RoomEquipment, RoomType, ReservationStatus
)
from app.models.user import User, UserRole
from app.services import room_service


# ============================================================================
# Fixtures
# ============================================================================

@pytest.fixture
async def test_study_room(test_db):
    """Create a test study room (auto-approve)."""
    room = Room(
        name="Test Study Room",
        description="A small study room for testing",
        room_type=RoomType.study_room,
        capacity=4,
        floor="1st Floor",
        room_number="101",
        amenities=["WiFi", "Power Outlets"],
        requires_approval=False,
        max_duration_minutes=120,
        min_duration_minutes=30,
        advance_booking_days=14,
        min_advance_hours=1,
        operating_hours={
            "monday": {"open": "09:00", "close": "21:00"},
            "tuesday": {"open": "09:00", "close": "21:00"},
            "wednesday": {"open": "09:00", "close": "21:00"},
            "thursday": {"open": "09:00", "close": "21:00"},
            "friday": {"open": "09:00", "close": "18:00"},
            "saturday": {"open": "10:00", "close": "17:00"},
            "sunday": {"open": "12:00", "close": "17:00"},
        },
        is_active=True,
    )
    test_db.add(room)
    await test_db.commit()
    await test_db.refresh(room)
    return room


@pytest.fixture
async def test_meeting_room(test_db):
    """Create a test meeting room (requires approval)."""
    room = Room(
        name="Test Meeting Room",
        description="A meeting room requiring approval",
        room_type=RoomType.meeting_room,
        capacity=12,
        floor="2nd Floor",
        room_number="201",
        amenities=["WiFi", "Power Outlets", "Projector"],
        available_equipment=[
            {"id": "projector", "name": "Projector", "requires_staff": False},
            {"id": "video_conf", "name": "Video Conferencing", "requires_staff": True},
        ],
        requires_approval=True,
        max_duration_minutes=240,
        min_duration_minutes=60,
        advance_booking_days=30,
        min_advance_hours=24,
        operating_hours={
            "monday": {"open": "09:00", "close": "20:00"},
            "tuesday": {"open": "09:00", "close": "20:00"},
            "wednesday": {"open": "09:00", "close": "20:00"},
            "thursday": {"open": "09:00", "close": "20:00"},
            "friday": {"open": "09:00", "close": "17:00"},
        },
        is_active=True,
    )
    test_db.add(room)
    await test_db.commit()
    await test_db.refresh(room)
    return room


@pytest.fixture
async def test_reservation(test_db, test_study_room, test_patron):
    """Create a test reservation."""
    now = datetime.now(timezone.utc)
    start_time = now + timedelta(days=1, hours=2)
    end_time = start_time + timedelta(hours=1)

    reservation = RoomReservation(
        room_id=test_study_room.id,
        patron_id=test_patron.id,
        start_time=start_time,
        end_time=end_time,
        status=ReservationStatus.confirmed,
        purpose="Study session",
        attendee_count=2,
        contact_name=f"{test_patron.first_name} {test_patron.last_name}",
        contact_email=test_patron.email,
    )
    test_db.add(reservation)
    await test_db.commit()
    await test_db.refresh(reservation)
    return reservation


# ============================================================================
# Room Model Tests
# ============================================================================

class TestRoomModel:
    """Test Room model functionality."""

    async def test_create_room(self, test_db):
        """Test creating a room."""
        room = Room(
            name="New Test Room",
            room_type=RoomType.study_room,
            capacity=6,
            is_active=True,
        )
        test_db.add(room)
        await test_db.commit()
        await test_db.refresh(room)

        assert room.id is not None
        assert room.name == "New Test Room"
        assert room.room_type == RoomType.study_room
        assert room.capacity == 6
        assert room.is_active is True

    async def test_room_defaults(self, test_db):
        """Test room default values."""
        room = Room(
            name="Minimal Room",
            room_type=RoomType.study_room,
            capacity=2,
        )
        test_db.add(room)
        await test_db.commit()
        await test_db.refresh(room)

        assert room.requires_approval is False
        assert room.max_duration_minutes == 120
        assert room.min_duration_minutes == 30
        assert room.advance_booking_days == 14
        assert room.is_active is True

    async def test_meeting_room_requires_approval(self, test_meeting_room):
        """Test that meeting rooms require approval."""
        assert test_meeting_room.requires_approval is True
        assert test_meeting_room.room_type == RoomType.meeting_room


# ============================================================================
# Reservation Service Tests
# ============================================================================

class TestRoomAvailability:
    """Test room availability checking."""

    async def test_check_room_availability_empty(self, test_db, test_study_room):
        """Test availability check with no existing reservations."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=1, hours=10)
        end_time = start_time + timedelta(hours=1)

        is_available = await room_service.check_room_availability(
            test_db, test_study_room.id, start_time, end_time
        )
        assert is_available is True

    async def test_check_room_availability_conflict(self, test_db, test_reservation):
        """Test availability check with conflicting reservation."""
        # Try to book overlapping time
        is_available = await room_service.check_room_availability(
            test_db,
            test_reservation.room_id,
            test_reservation.start_time,
            test_reservation.end_time,
        )
        assert is_available is False

    async def test_check_room_availability_adjacent(self, test_db, test_reservation):
        """Test that adjacent (non-overlapping) times are available."""
        # Book right after existing reservation
        start_time = test_reservation.end_time
        end_time = start_time + timedelta(hours=1)

        is_available = await room_service.check_room_availability(
            test_db, test_reservation.room_id, start_time, end_time
        )
        assert is_available is True

    async def test_check_room_availability_exclude_self(self, test_db, test_reservation):
        """Test that excluding a reservation ID works."""
        is_available = await room_service.check_room_availability(
            test_db,
            test_reservation.room_id,
            test_reservation.start_time,
            test_reservation.end_time,
            exclude_reservation_id=test_reservation.id,
        )
        assert is_available is True


class TestReservationValidation:
    """Test reservation rule validation."""

    async def test_validate_rules_valid(self, test_db, test_study_room, test_patron):
        """Test validation with valid reservation."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=1, hours=10)
        end_time = start_time + timedelta(hours=1)

        errors = await room_service.validate_reservation_rules(
            test_db, test_study_room, start_time, end_time, test_patron
        )
        assert len(errors) == 0

    async def test_validate_rules_past_time(self, test_db, test_study_room, test_patron):
        """Test validation rejects past times."""
        now = datetime.now(timezone.utc)
        start_time = now - timedelta(hours=1)
        end_time = now

        errors = await room_service.validate_reservation_rules(
            test_db, test_study_room, start_time, end_time, test_patron
        )
        assert any("past" in e.lower() for e in errors)

    async def test_validate_rules_too_short(self, test_db, test_study_room, test_patron):
        """Test validation rejects too-short reservations."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=1, hours=10)
        end_time = start_time + timedelta(minutes=15)  # Less than min 30 minutes

        errors = await room_service.validate_reservation_rules(
            test_db, test_study_room, start_time, end_time, test_patron
        )
        assert any("minimum" in e.lower() for e in errors)

    async def test_validate_rules_too_long(self, test_db, test_study_room, test_patron):
        """Test validation rejects too-long reservations."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=1, hours=10)
        end_time = start_time + timedelta(hours=5)  # More than max 2 hours

        errors = await room_service.validate_reservation_rules(
            test_db, test_study_room, start_time, end_time, test_patron
        )
        assert any("maximum" in e.lower() for e in errors)

    async def test_validate_rules_too_far_advance(self, test_db, test_study_room, test_patron):
        """Test validation rejects bookings too far in advance."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=30)  # More than 14 day limit
        end_time = start_time + timedelta(hours=1)

        errors = await room_service.validate_reservation_rules(
            test_db, test_study_room, start_time, end_time, test_patron
        )
        assert any("advance" in e.lower() for e in errors)

    async def test_validate_rules_inactive_room(self, test_db, test_patron):
        """Test validation rejects inactive rooms."""
        room = Room(
            name="Inactive Room",
            room_type=RoomType.study_room,
            capacity=2,
            is_active=False,
        )
        test_db.add(room)
        await test_db.commit()
        await test_db.refresh(room)

        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=1, hours=10)
        end_time = start_time + timedelta(hours=1)

        errors = await room_service.validate_reservation_rules(
            test_db, room, start_time, end_time, test_patron
        )
        assert any("not available" in e.lower() for e in errors)


class TestReservationCreation:
    """Test reservation creation."""

    async def test_create_study_room_reservation_auto_approves(
        self, test_db, test_study_room, test_patron
    ):
        """Test that study room reservations are auto-approved."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=2, hours=10)
        end_time = start_time + timedelta(hours=1)

        reservation = await room_service.create_reservation(
            db=test_db,
            room=test_study_room,
            patron=test_patron,
            start_time=start_time,
            end_time=end_time,
            purpose="Study session",
            attendee_count=2,
        )

        assert reservation.status == ReservationStatus.confirmed
        assert reservation.approved_at is not None

    async def test_create_meeting_room_reservation_pending(
        self, test_db, test_meeting_room, test_patron
    ):
        """Test that meeting room reservations require approval."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=2, hours=10)
        end_time = start_time + timedelta(hours=2)

        reservation = await room_service.create_reservation(
            db=test_db,
            room=test_meeting_room,
            patron=test_patron,
            start_time=start_time,
            end_time=end_time,
            purpose="Team meeting",
            attendee_count=8,
        )

        assert reservation.status == ReservationStatus.pending
        assert reservation.approved_at is None


class TestApprovalWorkflow:
    """Test reservation approval workflow."""

    async def test_approve_reservation(self, test_db, test_meeting_room, test_patron, test_staff):
        """Test approving a pending reservation."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=3, hours=10)
        end_time = start_time + timedelta(hours=2)

        reservation = await room_service.create_reservation(
            db=test_db,
            room=test_meeting_room,
            patron=test_patron,
            start_time=start_time,
            end_time=end_time,
            purpose="Meeting",
            attendee_count=6,
        )
        await test_db.commit()
        await test_db.refresh(reservation)

        assert reservation.status == ReservationStatus.pending

        # Approve the reservation
        await room_service.approve_reservation(
            test_db, reservation, test_staff, "Approved for team meeting"
        )
        await test_db.commit()
        await test_db.refresh(reservation)

        assert reservation.status == ReservationStatus.confirmed
        assert reservation.approved_by == test_staff.id
        assert reservation.approved_at is not None

    async def test_reject_reservation(self, test_db, test_meeting_room, test_patron, test_staff):
        """Test rejecting a pending reservation."""
        now = datetime.now(timezone.utc)
        start_time = now + timedelta(days=3, hours=14)
        end_time = start_time + timedelta(hours=2)

        reservation = await room_service.create_reservation(
            db=test_db,
            room=test_meeting_room,
            patron=test_patron,
            start_time=start_time,
            end_time=end_time,
            purpose="Party",
            attendee_count=50,  # Exceeds capacity
        )
        await test_db.commit()
        await test_db.refresh(reservation)

        # Reject the reservation
        await room_service.reject_reservation(
            test_db, reservation, test_staff, "Exceeds room capacity"
        )
        await test_db.commit()
        await test_db.refresh(reservation)

        assert reservation.status == ReservationStatus.rejected
        assert reservation.rejection_reason == "Exceeds room capacity"


class TestCheckInAndNoShow:
    """Test check-in and no-show functionality."""

    async def test_check_in_reservation(self, test_db, test_reservation):
        """Test checking in to a reservation."""
        # Move start time to now for check-in
        test_reservation.start_time = datetime.now(timezone.utc) - timedelta(minutes=5)
        test_reservation.end_time = test_reservation.start_time + timedelta(hours=1)
        await test_db.commit()
        await test_db.refresh(test_reservation)

        await room_service.check_in_reservation(test_db, test_reservation)
        await test_db.commit()
        await test_db.refresh(test_reservation)

        assert test_reservation.status == ReservationStatus.checked_in
        assert test_reservation.checked_in_at is not None

    async def test_check_in_too_early(self, test_db, test_reservation):
        """Test that early check-in fails."""
        # Reservation starts in 30 minutes (more than 15 min early limit)
        test_reservation.start_time = datetime.now(timezone.utc) + timedelta(minutes=30)
        test_reservation.end_time = test_reservation.start_time + timedelta(hours=1)
        await test_db.commit()

        with pytest.raises(ValueError, match="not yet available"):
            await room_service.check_in_reservation(test_db, test_reservation)

    async def test_process_no_shows(self, test_db, test_study_room, test_patron):
        """Test no-show processing."""
        # Create a reservation that started 20 minutes ago without check-in
        start_time = datetime.now(timezone.utc) - timedelta(minutes=20)
        end_time = start_time + timedelta(hours=1)

        reservation = RoomReservation(
            room_id=test_study_room.id,
            patron_id=test_patron.id,
            start_time=start_time,
            end_time=end_time,
            status=ReservationStatus.confirmed,
            purpose="Missed meeting",
            attendee_count=1,
            contact_email=test_patron.email,
        )
        test_db.add(reservation)
        await test_db.commit()
        await test_db.refresh(reservation)

        # Process no-shows
        no_show_count = await room_service.process_no_shows(test_db)
        await test_db.commit()
        await test_db.refresh(reservation)

        assert no_show_count >= 1
        assert reservation.status == ReservationStatus.no_show


class TestCancellation:
    """Test reservation cancellation."""

    async def test_cancel_reservation(self, test_db, test_reservation, test_patron):
        """Test cancelling a reservation."""
        await room_service.cancel_reservation(
            test_db, test_reservation, test_patron, "Schedule conflict"
        )
        await test_db.commit()
        await test_db.refresh(test_reservation)

        assert test_reservation.status == ReservationStatus.cancelled
        assert test_reservation.cancelled_by == test_patron.id
        assert test_reservation.cancellation_reason == "Schedule conflict"


class TestAvailabilitySlots:
    """Test availability slot calculation."""

    async def test_get_available_slots_empty_day(self, test_db, test_study_room):
        """Test getting available slots with no reservations."""
        # Use a Monday (room is open 09:00-21:00)
        test_date = datetime.now(timezone.utc) + timedelta(days=1)
        # Find next Monday
        while test_date.weekday() != 0:
            test_date += timedelta(days=1)

        slots = await room_service.get_room_availability_slots(
            test_db, test_study_room, test_date
        )

        # Should have at least one slot covering most of the day
        assert len(slots) >= 1
        total_minutes = sum(s["duration_minutes"] for s in slots)
        assert total_minutes > 0

    async def test_get_available_slots_with_reservation(
        self, test_db, test_study_room, test_patron
    ):
        """Test that reservations create gaps in availability."""
        # Use next Monday
        test_date = datetime.now(timezone.utc) + timedelta(days=1)
        while test_date.weekday() != 0:
            test_date += timedelta(days=1)

        # Create a reservation in the middle of the day
        start_time = test_date.replace(hour=12, minute=0, second=0, microsecond=0)
        end_time = start_time + timedelta(hours=2)

        reservation = RoomReservation(
            room_id=test_study_room.id,
            patron_id=test_patron.id,
            start_time=start_time,
            end_time=end_time,
            status=ReservationStatus.confirmed,
            purpose="Lunch meeting",
            attendee_count=2,
        )
        test_db.add(reservation)
        await test_db.commit()

        slots = await room_service.get_room_availability_slots(
            test_db, test_study_room, test_date
        )

        # Should have slots before and after the reservation
        assert len(slots) >= 2


# ============================================================================
# Statistics Tests
# ============================================================================

class TestUsageStatistics:
    """Test usage statistics calculation."""

    async def test_get_utilization_stats(self, test_db, test_study_room, test_patron):
        """Test calculating utilization statistics."""
        now = datetime.now(timezone.utc)
        start_date = now - timedelta(days=7)
        end_date = now

        # Create some completed reservations
        for i in range(3):
            reservation = RoomReservation(
                room_id=test_study_room.id,
                patron_id=test_patron.id,
                start_time=start_date + timedelta(days=i, hours=10),
                end_time=start_date + timedelta(days=i, hours=12),
                status=ReservationStatus.completed,
                purpose=f"Session {i}",
                attendee_count=2,
            )
            test_db.add(reservation)

        await test_db.commit()

        stats = await room_service.get_room_utilization_stats(
            test_db, test_study_room.id, start_date, end_date
        )

        assert stats["completed_reservations"] >= 3
        assert stats["total_hours_booked"] > 0

    async def test_get_popular_times(self, test_db, test_study_room, test_patron):
        """Test getting popular times analysis."""
        now = datetime.now(timezone.utc)
        start_date = now - timedelta(days=30)

        # Create reservations at various times
        for i in range(5):
            # Create reservations at 10 AM on different days
            reservation = RoomReservation(
                room_id=test_study_room.id,
                patron_id=test_patron.id,
                start_time=start_date + timedelta(days=i * 2, hours=10),
                end_time=start_date + timedelta(days=i * 2, hours=11),
                status=ReservationStatus.completed,
                purpose=f"Morning session {i}",
                attendee_count=2,
            )
            test_db.add(reservation)

        await test_db.commit()

        popular = await room_service.get_popular_times(
            test_db, test_study_room.id, start_date, now
        )

        assert "by_day" in popular
        assert "by_hour" in popular
        assert "peak_hour" in popular
        assert "peak_day" in popular
