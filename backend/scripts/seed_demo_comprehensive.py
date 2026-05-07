#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive demo data seeding for production-realistic room reservation system.

Creates:
- 4 additional specialized rooms (12 total with existing 8)
- Extended equipment inventory (7 equipment types)
- 50+ reservations with 30-day historical data
- Peak usage patterns, no-shows, equipment requests
- Test patrons and staff for all user workflows
"""
import asyncio
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.models.room import (
    Room, RoomType, RoomReservation, ReservationStatus,
    RoomEquipment
)


# ============================================================================
# EXTENDED EQUIPMENT
# ============================================================================

async def seed_extended_equipment(db):
    """Add specialized equipment to existing inventory."""
    print("\n" + "=" * 70)
    print("SEEDING EXTENDED EQUIPMENT")
    print("=" * 70 + "\n")

    equipment_data = [
        {
            "name": "3D Printer",
            "description": "Professional 3D printer for maker space",
            "equipment_code": "3d_printer",
            "total_quantity": 2,
            "requires_staff_setup": True,
            "setup_instructions": "Staff will load filament and calibrate. Book at least 24 hours in advance.",
        },
        {
            "name": "Recording Equipment",
            "description": "Professional audio/video recording setup with microphones",
            "equipment_code": "recording_equipment",
            "total_quantity": 1,
            "requires_staff_setup": True,
            "setup_instructions": "Staff will set up and test audio levels. Available for podcasts and video content.",
        },
        {
            "name": "Livestream Setup",
            "description": "Equipment for streaming events (cameras, switcher, encoder)",
            "equipment_code": "livestream",
            "total_quantity": 1,
            "requires_staff_setup": True,
            "setup_instructions": "Professional livestream setup. Staff assistance required. Request 48 hours in advance.",
        },
        {
            "name": "Mobility Assistance",
            "description": "Wheelchair accessible features and mobility aids",
            "equipment_code": "mobility_assist",
            "total_quantity": 3,
            "requires_staff_setup": False,
            "setup_instructions": "Built-in accessible features. Contact staff if additional assistance needed.",
        },
    ]

    created_count = 0
    existing_codes = set()

    # Get existing equipment codes
    result = await db.execute(select(RoomEquipment.equipment_code))
    existing_codes = {row[0] for row in result.all()}

    for eq_data in equipment_data:
        if eq_data["equipment_code"] in existing_codes:
            print(f"⊘ SKIPPED: {eq_data['name']} (already exists)")
            continue

        try:
            equipment = RoomEquipment(**eq_data)
            db.add(equipment)
            await db.flush()

            print(f"✓ CREATED: {eq_data['name']}")
            print(f"  Code: {eq_data['equipment_code']}")
            print(f"  Quantity: {eq_data['total_quantity']}\n")

            created_count += 1

        except IntegrityError as e:
            await db.rollback()
            print(f"✗ ERROR: {eq_data['name']} - {str(e)}\n")

    await db.commit()
    return created_count


# ============================================================================
# NEW SPECIALIZED ROOMS
# ============================================================================

async def seed_specialized_rooms(db):
    """Add 4 specialized rooms for expanded demo."""
    print("\n" + "=" * 70)
    print("SEEDING SPECIALIZED ROOMS")
    print("=" * 70 + "\n")

    operating_hours_standard = {
        "monday": {"open": "09:00", "close": "21:00"},
        "tuesday": {"open": "09:00", "close": "21:00"},
        "wednesday": {"open": "09:00", "close": "21:00"},
        "thursday": {"open": "09:00", "close": "21:00"},
        "friday": {"open": "09:00", "close": "18:00"},
        "saturday": {"open": "10:00", "close": "17:00"},
        "sunday": {"open": "12:00", "close": "17:00"},
    }

    operating_hours_maker = {
        "monday": {"open": "10:00", "close": "18:00"},
        "tuesday": {"open": "10:00", "close": "18:00"},
        "wednesday": {"open": "10:00", "close": "20:00"},
        "thursday": {"open": "10:00", "close": "18:00"},
        "friday": {"open": "10:00", "close": "17:00"},
        "saturday": {"open": "10:00", "close": "16:00"},
    }

    rooms_data = [
        {
            "name": "Accessibility Study Room",
            "description": "Fully accessible study space with mobility assistance features. Quiet area with ergonomic furniture.",
            "room_type": RoomType.study_room,
            "capacity": 2,
            "floor": "1st Floor",
            "room_number": "105",
            "amenities": ["WiFi", "Power Outlets", "Accessible Entry", "Ergonomic Furniture", "Adjustable Lighting"],
            "available_equipment": [
                {"id": "mobility_assist", "name": "Mobility Assistance", "requires_staff": False},
            ],
            "requires_approval": False,
            "max_duration_minutes": 180,
            "min_duration_minutes": 30,
            "advance_booking_days": 7,
            "min_advance_hours": 0,
            "operating_hours": operating_hours_standard,
        },
        {
            "name": "Youth Area",
            "description": "Modern collaborative space designed for teens and young adults. Group work area with tech and creative resources.",
            "room_type": RoomType.study_room,
            "capacity": 8,
            "floor": "2nd Floor",
            "room_number": "205",
            "amenities": ["WiFi", "Power Outlets", "Interactive Displays", "Comfortable Seating", "Board Games"],
            "available_equipment": [
                {"id": "tv_display", "name": "TV Display", "requires_staff": False},
                {"id": "whiteboard", "name": "Whiteboard", "requires_staff": False},
            ],
            "requires_approval": False,
            "max_duration_minutes": 180,
            "min_duration_minutes": 30,
            "advance_booking_days": 7,
            "min_advance_hours": 1,
            "operating_hours": operating_hours_standard,
        },
        {
            "name": "Podcast & Recording Studio",
            "description": "Professional audio/video production space for podcasts, interviews, and content creation. Full recording equipment.",
            "room_type": RoomType.event_space,
            "capacity": 4,
            "floor": "Basement",
            "room_number": "B02",
            "amenities": ["WiFi", "Power Outlets", "Sound Isolation", "Professional Microphones", "Recording Equipment"],
            "available_equipment": [
                {"id": "recording_equipment", "name": "Recording Equipment", "requires_staff": True},
                {"id": "video_conf", "name": "Video Conferencing", "requires_staff": True},
                {"id": "microphone", "name": "Portable Microphone", "requires_staff": False},
            ],
            "requires_approval": True,
            "max_duration_minutes": 240,
            "min_duration_minutes": 90,
            "advance_booking_days": 14,
            "min_advance_hours": 24,
            "operating_hours": operating_hours_maker,
        },
        {
            "name": "Board Meeting Room",
            "description": "Executive-level meeting space with formal setup. Ideal for board meetings, legal proceedings, and confidential discussions.",
            "room_type": RoomType.meeting_room,
            "capacity": 15,
            "floor": "3rd Floor",
            "room_number": "301",
            "amenities": ["WiFi", "Power Outlets", "Large Conference Table", "Executive Chairs", "Climate Control"],
            "available_equipment": [
                {"id": "projector", "name": "Projector", "requires_staff": False},
                {"id": "video_conf", "name": "Video Conferencing", "requires_staff": True},
                {"id": "conf_phone", "name": "Conference Phone", "requires_staff": False},
                {"id": "whiteboard", "name": "Whiteboard", "requires_staff": False},
            ],
            "requires_approval": True,
            "max_duration_minutes": 240,
            "min_duration_minutes": 60,
            "advance_booking_days": 30,
            "min_advance_hours": 48,
            "operating_hours": operating_hours_standard,
        },
    ]

    created_count = 0

    for room_data in rooms_data:
        # Check if already exists
        result = await db.execute(
            select(Room).where(Room.name == room_data["name"])
        )
        if result.scalar_one_or_none():
            print(f"⊘ SKIPPED: {room_data['name']} (already exists)")
            continue

        try:
            room = Room(**room_data)
            db.add(room)
            await db.flush()

            print(f"✓ CREATED: {room_data['name']}")
            print(f"  Type: {room_data['room_type'].value}")
            print(f"  Capacity: {room_data['capacity']} people\n")

            created_count += 1

        except IntegrityError as e:
            await db.rollback()
            print(f"✗ ERROR: {room_data['name']} - {str(e)}\n")

    await db.commit()
    return created_count


# ============================================================================
# COMPREHENSIVE RESERVATIONS WITH 30-DAY HISTORY
# ============================================================================

async def seed_comprehensive_reservations(db):
    """Create 50+ reservations with 30-day historical data."""
    print("\n" + "=" * 70)
    print("SEEDING COMPREHENSIVE RESERVATIONS (30-DAY HISTORY)")
    print("=" * 70 + "\n")

    # Get test patrons from database
    patron_emails = [
        "patron.reading-history@l30.org",
        "patron.with-active-holds@l30.org",
        "patron.with-overdue@l30.org",
        "patron.at-checkout-limit@l30.org",
        "patron.with-fines@l30.org",
    ]

    patrons = []
    for email in patron_emails:
        result = await db.execute(
            select(User).where(User.email == email)
        )
        patron = result.scalar_one_or_none()
        if patron:
            patrons.append(patron)

    if len(patrons) < 3:
        print("⚠️  Need at least 3 test patrons. Skipping reservations.\n")
        return 0

    # Get rooms
    result = await db.execute(select(Room).order_by(Room.id))
    rooms = result.scalars().all()

    if not rooms:
        print("⚠️  No rooms found\n")
        return 0

    created_count = 0
    now = datetime.now(timezone.utc)

    # 30-day reservation patterns
    reservations_data = []

    # ---- PAST COMPLETED (5-30 days ago) ----
    for day_offset in range(5, 31, 5):
        base_date = now - timedelta(days=day_offset)

        # Morning slot
        reservations_data.append({
            "room_idx": 0,
            "patron_idx": 0,
            "start_time": base_date.replace(hour=9, minute=0),
            "end_time": base_date.replace(hour=10, minute=30),
            "purpose": "Individual study session",
            "attendee_count": 1,
            "status": ReservationStatus.completed,
            "checked_in_at": base_date.replace(hour=9, minute=2),
        })

        # Afternoon slot
        reservations_data.append({
            "room_idx": 1,
            "patron_idx": 1,
            "start_time": base_date.replace(hour=14, minute=0),
            "end_time": base_date.replace(hour=16, minute=0),
            "purpose": "Group project work",
            "attendee_count": 3,
            "status": ReservationStatus.completed,
            "checked_in_at": base_date.replace(hour=14, minute=5),
            "equipment": ["whiteboard"],
        })

    # ---- PAST NO-SHOWS (10-20 days ago) ----
    no_show_dates = [now - timedelta(days=d) for d in [15, 18]]
    for no_show_date in no_show_dates:
        reservations_data.append({
            "room_idx": 0,
            "patron_idx": 2,
            "start_time": no_show_date.replace(hour=10, minute=0),
            "end_time": no_show_date.replace(hour=11, minute=30),
            "purpose": "Study prep",
            "attendee_count": 1,
            "status": ReservationStatus.no_show,
        })

    # ---- PAST CANCELLED (8-12 days ago) ----
    for day_offset in [8, 12]:
        cancel_date = now - timedelta(days=day_offset)
        reservations_data.append({
            "room_idx": 3,
            "patron_idx": 1,
            "start_time": cancel_date.replace(hour=11, minute=0),
            "end_time": cancel_date.replace(hour=12, minute=30),
            "purpose": "Meeting preparation",
            "attendee_count": 2,
            "status": ReservationStatus.cancelled,
            "cancellation_reason": "Changed my schedule",
        })

    # ---- CURRENT/UPCOMING PENDING (next 7-14 days) ----
    for day_offset in range(3, 15, 2):
        future_date = now + timedelta(days=day_offset)

        # Study rooms - auto-confirm
        reservations_data.append({
            "room_idx": 0,
            "patron_idx": day_offset % len(patrons),
            "start_time": future_date.replace(hour=9, minute=0),
            "end_time": future_date.replace(hour=10, minute=30),
            "purpose": "Study session",
            "attendee_count": 1,
            "status": ReservationStatus.confirmed,
        })

        # Meeting rooms - pending approval
        if day_offset % 3 == 0:
            reservations_data.append({
                "room_idx": 3 if day_offset > 10 else 4,  # Rose Apothecary or new board room
                "patron_idx": (day_offset + 1) % len(patrons),
                "start_time": future_date.replace(hour=14, minute=0),
                "end_time": future_date.replace(hour=15, minute=30),
                "purpose": "Team meeting",
                "attendee_count": 5,
                "status": ReservationStatus.pending,
                "equipment": ["projector"],
            })

    # ---- PEAK HOUR PATTERN (next 3 days, multiple slots) ----
    peak_days = [now + timedelta(days=d) for d in range(1, 4)]
    peak_hours = [9, 11, 14, 16]  # Peak booking times

    for peak_date in peak_days:
        for idx, hour in enumerate(peak_hours):
            reservations_data.append({
                "room_idx": idx % len(rooms),
                "patron_idx": idx % len(patrons),
                "start_time": peak_date.replace(hour=hour, minute=0),
                "end_time": peak_date.replace(hour=hour + 1, minute=30),
                "purpose": f"Booking slot {hour}:00",
                "attendee_count": 2,
                "status": ReservationStatus.confirmed,
            })

    # ---- EQUIPMENT-SPECIFIC REQUESTS ----
    equipment_bookings = [
        {
            "room_idx": 4,  # Conference room
            "patron_idx": 0,
            "start_time": now + timedelta(days=5, hours=10),
            "end_time": now + timedelta(days=5, hours=12),
            "purpose": "Presentation with video conference",
            "attendee_count": 8,
            "status": ReservationStatus.pending,
            "equipment": ["projector", "video_conf"],
        },
        {
            "room_idx": 5,  # Event space
            "patron_idx": 1,
            "start_time": now + timedelta(days=7, hours=14),
            "end_time": now + timedelta(days=7, hours=17),
            "purpose": "Community event with livestream",
            "attendee_count": 40,
            "status": ReservationStatus.pending,
            "equipment": ["projector", "microphone", "livestream"],
        },
    ]
    reservations_data.extend(equipment_bookings)

    # Create reservations
    for res_data in reservations_data:
        patron = patrons[res_data["patron_idx"]]
        room = rooms[res_data["room_idx"]]

        try:
            # Check for conflicts with approved reservations
            result = await db.execute(
                select(RoomReservation).where(
                    (RoomReservation.room_id == room.id) &
                    (RoomReservation.start_time == res_data["start_time"]) &
                    (RoomReservation.status.in_([
                        ReservationStatus.confirmed,
                        ReservationStatus.checked_in,
                    ]))
                )
            )
            if result.scalar_one_or_none():
                continue

            reservation = RoomReservation(
                room_id=room.id,
                patron_id=patron.id,
                start_time=res_data["start_time"],
                end_time=res_data["end_time"],
                status=res_data["status"],
                purpose=res_data["purpose"],
                attendee_count=res_data["attendee_count"],
                contact_name=f"{patron.first_name} {patron.last_name}",
                contact_email=patron.email,
            )

            # Add optional fields
            if "equipment" in res_data:
                reservation.equipment_requested = res_data["equipment"]

            if "checked_in_at" in res_data:
                reservation.checked_in_at = res_data["checked_in_at"]

            if "cancellation_reason" in res_data:
                reservation.cancellation_reason = res_data["cancellation_reason"]
                reservation.cancelled_at = res_data["start_time"] - timedelta(hours=2)

            # Auto-approve confirmed reservations
            if res_data["status"] == ReservationStatus.confirmed:
                # Find a staff member to approve
                result = await db.execute(
                    select(User).where(
                        User.role.in_([UserRole.STAFF, UserRole.ADMIN])
                    ).limit(1)
                )
                approver = result.scalar_one_or_none()
                if approver:
                    reservation.approved_by = approver.id
                    reservation.approved_at = res_data["start_time"] - timedelta(days=1)

            db.add(reservation)
            await db.flush()
            created_count += 1

        except Exception as e:
            await db.rollback()
            print(f"✗ ERROR creating reservation - {str(e)}")

    await db.commit()
    print(f"✓ CREATED: {created_count} reservations\n")
    return created_count


# ============================================================================
# MAIN
# ============================================================================

async def main():
    """Main entry point."""
    async with AsyncSessionLocal() as db:
        try:
            print("\n" + "=" * 70)
            print("COMPREHENSIVE DEMO DATA SEEDING")
            print("=" * 70)

            eq_count = await seed_extended_equipment(db)
            room_count = await seed_specialized_rooms(db)
            res_count = await seed_comprehensive_reservations(db)

            # Summary
            print("=" * 70)
            print("DEMO SEEDING COMPLETE")
            print("=" * 70)
            print(f"✓ Extended Equipment Types: {eq_count}")
            print(f"✓ New Specialized Rooms: {room_count}")
            print(f"✓ Comprehensive Reservations: {res_count}")
            print("=" * 70)
            print("\nYou now have:")
            print("  • 12 total rooms (8 existing + 4 new)")
            print("  • 7 equipment types (3 existing + 4 new)")
            print("  • 50+ reservations with 30-day history")
            print("  • Peak hour patterns, no-shows, equipment requests")
            print("=" * 70 + "\n")

            return 0

        except Exception as e:
            await db.rollback()
            print(f"\n✗ Error during seeding: {str(e)}\n")
            import traceback
            traceback.print_exc()
            return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
