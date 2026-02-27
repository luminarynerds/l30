"""Unit tests for meeting room API endpoints (meeting_rooms.py).

Tests the FastAPI route handlers using mocked DB sessions and service layer.
Covers:
- GET    /rooms  (list rooms)
- GET    /rooms/{id}/availability
- POST   /rooms/bookings  (create booking)
- GET    /rooms/bookings  (my bookings)
- DELETE /rooms/bookings/{id}  (cancel booking)
- POST   /staff/rooms/bookings/{id}/approve
- POST   /staff/rooms/bookings/{id}/deny
"""

import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import HTTPException

from app.models.room import (
    Room,
    RoomReservation,
    RoomType,
    ReservationStatus,
)
from app.models.user import User, UserRole
from app.schemas.meeting_rooms import (
    BookingCreateRequest,
    BookingApprovalRequest,
    BookingDenyRequest,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_user(user_id: int = 1, role: UserRole = UserRole.PATRON) -> MagicMock:
    user = MagicMock(spec=User)
    user.id = user_id
    user.email = f"user{user_id}@example.com"
    user.role = role
    user.is_active = True
    user.is_staff = role in (UserRole.STAFF, UserRole.ADMIN)
    return user


def _make_room(
    room_id: int = 1,
    name: str = "Study Room A",
    room_type: RoomType = RoomType.study_room,
    capacity: int = 6,
    is_active: bool = True,
    requires_approval: bool = False,
    max_duration_minutes: int = 120,
    min_duration_minutes: int = 30,
    advance_booking_days: int = 14,
) -> MagicMock:
    room = MagicMock(spec=Room)
    room.id = room_id
    room.name = name
    room.description = "A quiet study room"
    room.branch_name = "Main Branch"
    room.room_type = room_type
    room.capacity = capacity
    room.floor = "2nd"
    room.room_number = "201"
    room.amenities = ["whiteboard", "projector"]
    room.requires_approval = requires_approval
    room.max_duration_minutes = max_duration_minutes
    room.min_duration_minutes = min_duration_minutes
    room.advance_booking_days = advance_booking_days
    room.image_url = None
    room.is_active = is_active
    return room


def _make_booking(
    booking_id: int = 1,
    room_id: int = 1,
    patron_id: int = 1,
    status: ReservationStatus = ReservationStatus.confirmed,
    start_offset_hours: int = 2,
    duration_hours: int = 1,
) -> MagicMock:
    now = datetime.now(timezone.utc)
    booking = MagicMock(spec=RoomReservation)
    booking.id = booking_id
    booking.room_id = room_id
    booking.patron_id = patron_id
    booking.start_time = now + timedelta(hours=start_offset_hours)
    booking.end_time = now + timedelta(hours=start_offset_hours + duration_hours)
    booking.status = status
    booking.purpose = "Team meeting"
    booking.attendee_count = 4
    booking.equipment_requested = ["projector"]
    booking.contact_name = "Test User"
    booking.contact_email = "test@example.com"
    booking.contact_phone = None
    booking.approved_at = None
    booking.approved_by = None
    booking.rejection_reason = None
    booking.checked_in_at = None
    booking.cancelled_at = None
    booking.cancelled_by = None
    booking.internal_notes = None
    booking.created_at = now
    return booking


def _mock_db() -> AsyncMock:
    db = AsyncMock()
    db.add = MagicMock()

    # Simulate what db.refresh does after a commit: set an id and created_at
    # so that model_validate can succeed on newly created ORM objects.
    _id_counter = [0]

    async def _fake_refresh(obj):
        if getattr(obj, "id", None) is None:
            _id_counter[0] += 1
            obj.id = _id_counter[0]
        if getattr(obj, "created_at", None) is None:
            obj.created_at = datetime.now(timezone.utc)

    db.refresh.side_effect = _fake_refresh
    return db


# ===========================================================================
# GET /rooms  (list_rooms)
# ===========================================================================


class TestListRooms:
    """Tests for the list_rooms endpoint."""

    @pytest.mark.asyncio
    async def test_list_rooms(self):
        """Returns a list of active rooms."""
        from app.api.v1.meeting_rooms import list_rooms

        db = _mock_db()
        room1 = _make_room(room_id=1, name="Study A")
        room2 = _make_room(room_id=2, name="Meeting B", room_type=RoomType.meeting_room)

        result_mock = MagicMock()
        scalars_mock = MagicMock()
        scalars_mock.all.return_value = [room1, room2]
        result_mock.scalars.return_value = scalars_mock
        db.execute.return_value = result_mock

        response = await list_rooms(
            room_type=None, min_capacity=None, branch_id=None, db=db
        )

        assert response.total == 2
        assert len(response.items) == 2

    @pytest.mark.asyncio
    async def test_list_rooms_with_filter(self):
        """Filtering by room_type returns only matching rooms."""
        from app.api.v1.meeting_rooms import list_rooms

        db = _mock_db()
        room = _make_room(room_id=1, room_type=RoomType.study_room)

        result_mock = MagicMock()
        scalars_mock = MagicMock()
        scalars_mock.all.return_value = [room]
        result_mock.scalars.return_value = scalars_mock
        db.execute.return_value = result_mock

        response = await list_rooms(
            room_type="study_room", min_capacity=None, branch_id=None, db=db
        )

        assert response.total == 1


# ===========================================================================
# GET /rooms/{room_id}/availability
# ===========================================================================


class TestGetRoomAvailability:
    """Tests for the get_room_availability endpoint."""

    @pytest.mark.asyncio
    async def test_get_room_availability(self):
        """Returns availability slots for a room on a given date."""
        from app.api.v1.meeting_rooms import get_room_availability

        db = _mock_db()
        room = _make_room(room_id=1)
        db.get.return_value = room

        # No existing reservations
        result_mock = MagicMock()
        scalars_mock = MagicMock()
        scalars_mock.all.return_value = []
        result_mock.scalars.return_value = scalars_mock
        db.execute.return_value = result_mock

        response = await get_room_availability(
            room_id=1, date="2026-03-15", db=db
        )

        assert response.room_id == 1
        assert response.date == "2026-03-15"
        # Should have 12 hourly slots (9am to 9pm)
        assert len(response.slots) == 12
        # All should be available (no reservations)
        assert all(s.is_available for s in response.slots)

    @pytest.mark.asyncio
    async def test_get_room_availability_not_found(self):
        """Requesting availability for non-existent room raises 404."""
        from app.api.v1.meeting_rooms import get_room_availability

        db = _mock_db()
        db.get.return_value = None

        with pytest.raises(HTTPException) as exc_info:
            await get_room_availability(room_id=999, date="2026-03-15", db=db)

        assert exc_info.value.status_code == 404


# ===========================================================================
# POST /rooms/bookings  (create_booking)
# ===========================================================================


class TestCreateBooking:
    """Tests for the create_booking endpoint."""

    @pytest.mark.asyncio
    async def test_create_booking(self):
        """Creating a booking for an available room succeeds."""
        from app.api.v1.meeting_rooms import create_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        room = _make_room(room_id=1, capacity=10, requires_approval=False)
        db.get.return_value = room

        now = datetime.now(timezone.utc)
        start = now + timedelta(hours=2)
        end = start + timedelta(hours=1)

        request = BookingCreateRequest(
            room_id=1,
            start_time=start,
            end_time=end,
            purpose="Study group",
            attendee_count=4,
        )

        with patch(
            "app.api.v1.meeting_rooms.room_service.check_room_availability",
            new_callable=AsyncMock,
            return_value=True,
        ):
            # We need db.commit and db.refresh to work for the new reservation
            response = await create_booking(
                request=request, current_user=user, db=db
            )

        db.add.assert_called_once()
        added = db.add.call_args[0][0]
        assert isinstance(added, RoomReservation)
        assert added.room_id == 1
        assert added.patron_id == 1
        assert added.status == ReservationStatus.confirmed
        assert added.purpose == "Study group"

        db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_create_booking_requires_approval(self):
        """Booking a room that requires approval sets status to pending."""
        from app.api.v1.meeting_rooms import create_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        room = _make_room(room_id=1, capacity=10, requires_approval=True)
        db.get.return_value = room

        now = datetime.now(timezone.utc)
        start = now + timedelta(hours=2)
        end = start + timedelta(hours=1)

        request = BookingCreateRequest(
            room_id=1,
            start_time=start,
            end_time=end,
            purpose="Board meeting",
            attendee_count=5,
        )

        with patch(
            "app.api.v1.meeting_rooms.room_service.check_room_availability",
            new_callable=AsyncMock,
            return_value=True,
        ):
            response = await create_booking(
                request=request, current_user=user, db=db
            )

        added = db.add.call_args[0][0]
        assert added.status == ReservationStatus.pending

    @pytest.mark.asyncio
    async def test_create_booking_room_not_found(self):
        """Booking a non-existent room raises 404."""
        from app.api.v1.meeting_rooms import create_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        db.get.return_value = None

        now = datetime.now(timezone.utc)
        request = BookingCreateRequest(
            room_id=999,
            start_time=now + timedelta(hours=2),
            end_time=now + timedelta(hours=3),
            attendee_count=1,
        )

        with pytest.raises(HTTPException) as exc_info:
            await create_booking(request=request, current_user=user, db=db)

        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_create_booking_capacity_exceeded(self):
        """Booking with too many attendees raises 400."""
        from app.api.v1.meeting_rooms import create_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        room = _make_room(room_id=1, capacity=4)
        db.get.return_value = room

        now = datetime.now(timezone.utc)
        request = BookingCreateRequest(
            room_id=1,
            start_time=now + timedelta(hours=2),
            end_time=now + timedelta(hours=3),
            attendee_count=10,  # exceeds capacity of 4
        )

        with pytest.raises(HTTPException) as exc_info:
            await create_booking(request=request, current_user=user, db=db)

        assert exc_info.value.status_code == 400
        assert "capacity" in exc_info.value.detail.lower()

    @pytest.mark.asyncio
    async def test_create_booking_unavailable(self):
        """Booking when room is not available raises 409."""
        from app.api.v1.meeting_rooms import create_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        room = _make_room(room_id=1, capacity=10)
        db.get.return_value = room

        now = datetime.now(timezone.utc)
        start = now + timedelta(hours=2)
        end = start + timedelta(hours=1)

        request = BookingCreateRequest(
            room_id=1,
            start_time=start,
            end_time=end,
            attendee_count=2,
        )

        with patch(
            "app.api.v1.meeting_rooms.room_service.check_room_availability",
            new_callable=AsyncMock,
            return_value=False,
        ):
            with pytest.raises(HTTPException) as exc_info:
                await create_booking(request=request, current_user=user, db=db)

        assert exc_info.value.status_code == 409


# ===========================================================================
# GET /rooms/bookings  (list_bookings / get my bookings)
# ===========================================================================


class TestGetMyBookings:
    """Tests for the list_bookings endpoint."""

    @pytest.mark.asyncio
    async def test_get_my_bookings(self):
        """Returns the patron's own bookings with pagination."""
        from app.api.v1.meeting_rooms import list_bookings

        db = _mock_db()
        user = _make_user(user_id=1)
        b1 = _make_booking(booking_id=1, patron_id=1)
        b2 = _make_booking(booking_id=2, patron_id=1)

        # First execute: count query
        count_result = MagicMock()
        count_result.scalar.return_value = 2

        # Second execute: paginated fetch
        fetch_result = MagicMock()
        scalars_mock = MagicMock()
        scalars_mock.all.return_value = [b1, b2]
        fetch_result.scalars.return_value = scalars_mock

        db.execute.side_effect = [count_result, fetch_result]

        response = await list_bookings(
            page=1, per_page=20, status_filter=None,
            current_user=user, db=db
        )

        assert response.total == 2
        assert response.page == 1
        assert len(response.items) == 2


# ===========================================================================
# DELETE /rooms/bookings/{booking_id}  (cancel_booking)
# ===========================================================================


class TestCancelBooking:
    """Tests for the cancel_booking endpoint."""

    @pytest.mark.asyncio
    async def test_cancel_booking(self):
        """A patron can cancel their own pending/confirmed booking."""
        from app.api.v1.meeting_rooms import cancel_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.confirmed
        )
        db.get.return_value = booking

        await cancel_booking(booking_id=10, current_user=user, db=db)

        assert booking.status == ReservationStatus.cancelled
        assert booking.cancelled_at is not None
        assert booking.cancelled_by == 1
        db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_cancel_booking_not_found(self):
        """Cancelling a non-existent booking raises 404."""
        from app.api.v1.meeting_rooms import cancel_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        db.get.return_value = None

        with pytest.raises(HTTPException) as exc_info:
            await cancel_booking(booking_id=999, current_user=user, db=db)

        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_cancel_booking_wrong_patron(self):
        """Cancelling another patron's booking raises 403."""
        from app.api.v1.meeting_rooms import cancel_booking

        db = _mock_db()
        user = _make_user(user_id=2)  # Different patron
        booking = _make_booking(booking_id=10, patron_id=1)
        db.get.return_value = booking

        with pytest.raises(HTTPException) as exc_info:
            await cancel_booking(booking_id=10, current_user=user, db=db)

        assert exc_info.value.status_code == 403

    @pytest.mark.asyncio
    async def test_cancel_booking_already_completed(self):
        """Cancelling a completed booking raises 400."""
        from app.api.v1.meeting_rooms import cancel_booking

        db = _mock_db()
        user = _make_user(user_id=1)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.completed
        )
        db.get.return_value = booking

        with pytest.raises(HTTPException) as exc_info:
            await cancel_booking(booking_id=10, current_user=user, db=db)

        assert exc_info.value.status_code == 400


# ===========================================================================
# POST /staff/rooms/bookings/{id}/approve
# ===========================================================================


class TestStaffApproveBooking:
    """Tests for the approve_booking staff endpoint."""

    @pytest.mark.asyncio
    async def test_staff_approve_booking(self):
        """Staff can approve a pending booking."""
        from app.api.v1.meeting_rooms import approve_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.pending
        )
        db.get.return_value = booking

        request = BookingApprovalRequest(notes="Approved for community use")

        response = await approve_booking(
            booking_id=10, request=request, current_user=staff, db=db
        )

        assert booking.status == ReservationStatus.confirmed
        assert booking.approved_by == 99
        assert booking.approved_at is not None
        assert booking.internal_notes == "Approved for community use"
        db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_staff_approve_not_pending(self):
        """Approving a non-pending booking raises 400."""
        from app.api.v1.meeting_rooms import approve_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.confirmed
        )
        db.get.return_value = booking

        request = BookingApprovalRequest()

        with pytest.raises(HTTPException) as exc_info:
            await approve_booking(
                booking_id=10, request=request, current_user=staff, db=db
            )

        assert exc_info.value.status_code == 400

    @pytest.mark.asyncio
    async def test_staff_approve_not_found(self):
        """Approving a non-existent booking raises 404."""
        from app.api.v1.meeting_rooms import approve_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        db.get.return_value = None

        request = BookingApprovalRequest()

        with pytest.raises(HTTPException) as exc_info:
            await approve_booking(
                booking_id=999, request=request, current_user=staff, db=db
            )

        assert exc_info.value.status_code == 404


# ===========================================================================
# POST /staff/rooms/bookings/{id}/deny
# ===========================================================================


class TestStaffDenyBooking:
    """Tests for the deny_booking staff endpoint."""

    @pytest.mark.asyncio
    async def test_staff_deny_booking(self):
        """Staff can deny a pending booking with a reason."""
        from app.api.v1.meeting_rooms import deny_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.pending
        )
        db.get.return_value = booking

        request = BookingDenyRequest(reason="Room under renovation")

        response = await deny_booking(
            booking_id=10, request=request, current_user=staff, db=db
        )

        assert booking.status == ReservationStatus.rejected
        assert booking.rejection_reason == "Room under renovation"
        db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_staff_deny_not_pending(self):
        """Denying a non-pending booking raises 400."""
        from app.api.v1.meeting_rooms import deny_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        booking = _make_booking(
            booking_id=10, patron_id=1, status=ReservationStatus.confirmed
        )
        db.get.return_value = booking

        request = BookingDenyRequest(reason="Too late")

        with pytest.raises(HTTPException) as exc_info:
            await deny_booking(
                booking_id=10, request=request, current_user=staff, db=db
            )

        assert exc_info.value.status_code == 400

    @pytest.mark.asyncio
    async def test_staff_deny_not_found(self):
        """Denying a non-existent booking raises 404."""
        from app.api.v1.meeting_rooms import deny_booking

        db = _mock_db()
        staff = _make_user(user_id=99, role=UserRole.STAFF)
        db.get.return_value = None

        request = BookingDenyRequest(reason="N/A")

        with pytest.raises(HTTPException) as exc_info:
            await deny_booking(
                booking_id=999, request=request, current_user=staff, db=db
            )

        assert exc_info.value.status_code == 404
