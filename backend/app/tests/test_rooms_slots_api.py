# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for GET /rooms/{room_id}/slots endpoint."""

import pytest
from datetime import datetime, timedelta, timezone

from app.models.room import Room, RoomReservation, RoomType, ReservationStatus
from app.models.user import User, UserRole


# ============================================================================
# Fixtures
# ============================================================================

@pytest.fixture
async def study_room(test_db):
    room = Room(
        name="Slots Test Room",
        room_type=RoomType.study_room,
        capacity=4,
        requires_approval=False,
        max_duration_minutes=120,
        min_duration_minutes=30,
        advance_booking_days=30,
        min_advance_hours=0,
        operating_hours={
            "monday": {"open": "09:00", "close": "17:00"},
            "tuesday": {"open": "09:00", "close": "17:00"},
            "wednesday": {"open": "09:00", "close": "17:00"},
            "thursday": {"open": "09:00", "close": "17:00"},
            "friday": {"open": "09:00", "close": "17:00"},
            "saturday": {"open": "09:00", "close": "17:00"},
            "sunday": {"open": "09:00", "close": "17:00"},
        },
        is_active=True,
    )
    test_db.add(room)
    await test_db.commit()
    await test_db.refresh(room)
    return room


@pytest.fixture
async def patron_user(test_db):
    user = User(
        email="slots_patron@test.example",
        username="slots_patron",
        first_name="Slot",
        last_name="Tester",
        role=UserRole.patron,
        is_active=True,
        hashed_password="x",
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


# ============================================================================
# Tests
# ============================================================================

@pytest.mark.asyncio
async def test_slots_returns_all_slots_when_no_reservations(client, study_room):
    """Free day: every 30-min slot in a 9-17 window should be available."""
    tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d")
    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date={tomorrow}")
    assert r.status_code == 200
    data = r.json()
    assert data["room_id"] == study_room.id
    assert data["slot_duration_minutes"] == 30
    assert data["requires_approval"] is False
    # 9-17 = 8 hours = 16 x 30-min slots
    assert len(data["slots"]) == 16
    assert all(s["is_available"] is True for s in data["slots"])


@pytest.mark.asyncio
async def test_slots_marks_reserved_slots_taken(client, test_db, study_room, patron_user):
    """A confirmed reservation should flip its overlapping slots to is_available=False."""
    # Book 10:00-11:00 UTC (assumption: library in UTC-ish; operating hours are local)
    # Use a fixed future date so operating hours are always a weekday
    from zoneinfo import ZoneInfo
    tz = ZoneInfo("America/New_York")
    tomorrow = datetime.now(tz) + timedelta(days=1)
    date_str = tomorrow.strftime("%Y-%m-%d")
    res_start = datetime.combine(tomorrow.date(), datetime.strptime("10:00", "%H:%M").time(), tzinfo=tz).astimezone(timezone.utc)
    res_end = res_start + timedelta(hours=1)

    reservation = RoomReservation(
        room_id=study_room.id,
        patron_id=patron_user.id,
        start_time=res_start,
        end_time=res_end,
        status=ReservationStatus.confirmed,
        attendee_count=1,
    )
    test_db.add(reservation)
    await test_db.commit()

    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date={date_str}")
    assert r.status_code == 200
    data = r.json()

    taken = [s for s in data["slots"] if s["is_available"] is False]
    free = [s for s in data["slots"] if s["is_available"] is True]

    # 1-hour booking = 2 taken 30-min slots
    assert len(taken) == 2
    # Total slots still 16; 14 free
    assert len(free) == 14


@pytest.mark.asyncio
async def test_slots_custom_slot_duration(client, study_room):
    """slot_minutes param controls slot size."""
    tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d")
    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date={tomorrow}&slot_minutes=60")
    assert r.status_code == 200
    data = r.json()
    # 9-17 = 8 hours = 8 x 60-min slots
    assert len(data["slots"]) == 8
    assert data["slot_duration_minutes"] == 60


@pytest.mark.asyncio
async def test_slots_past_date_rejected(client, study_room):
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date={yesterday}")
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_slots_invalid_date_format(client, study_room):
    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date=13-06-2026")
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_slots_nonexistent_room(client):
    tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d")
    r = await client.get(f"/api/v1/rooms/99999/slots?date={tomorrow}")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_slots_pending_reservation_also_marks_taken(client, test_db, study_room, patron_user):
    """pending status (meeting room awaiting approval) must also block the slot."""
    from zoneinfo import ZoneInfo
    tz = ZoneInfo("America/New_York")
    tomorrow = datetime.now(tz) + timedelta(days=1)
    date_str = tomorrow.strftime("%Y-%m-%d")
    res_start = datetime.combine(tomorrow.date(), datetime.strptime("14:00", "%H:%M").time(), tzinfo=tz).astimezone(timezone.utc)
    res_end = res_start + timedelta(minutes=30)

    reservation = RoomReservation(
        room_id=study_room.id,
        patron_id=patron_user.id,
        start_time=res_start,
        end_time=res_end,
        status=ReservationStatus.pending,
        attendee_count=1,
    )
    test_db.add(reservation)
    await test_db.commit()

    r = await client.get(f"/api/v1/rooms/{study_room.id}/slots?date={date_str}")
    assert r.status_code == 200
    data = r.json()
    taken = [s for s in data["slots"] if s["is_available"] is False]
    assert len(taken) == 1
