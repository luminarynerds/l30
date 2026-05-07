# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed data for room reservation system."""

from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.room import Room, RoomEquipment, RoomType


async def seed_rooms(db: AsyncSession) -> list[Room]:
    """Create sample rooms for testing and development.

    Returns list of created rooms.
    """
    rooms_data = [
        # Study Rooms (auto-approve)
        {
            "name": "Study Room A",
            "description": "Quiet individual study space with natural lighting. Perfect for focused work or studying.",
            "room_type": RoomType.study_room,
            "capacity": 2,
            "floor": "1st Floor",
            "room_number": "101",
            "amenities": ["WiFi", "Power Outlets", "Natural Light", "Whiteboard"],
            "available_equipment": [],
            "requires_approval": False,
            "max_duration_minutes": 120,
            "min_duration_minutes": 30,
            "advance_booking_days": 7,
            "min_advance_hours": 1,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "21:00"},
                "tuesday": {"open": "09:00", "close": "21:00"},
                "wednesday": {"open": "09:00", "close": "21:00"},
                "thursday": {"open": "09:00", "close": "21:00"},
                "friday": {"open": "09:00", "close": "18:00"},
                "saturday": {"open": "10:00", "close": "17:00"},
                "sunday": {"open": "12:00", "close": "17:00"},
            },
        },
        {
            "name": "Study Room B",
            "description": "Small group study room with comfortable seating for up to 4 people.",
            "room_type": RoomType.study_room,
            "capacity": 4,
            "floor": "1st Floor",
            "room_number": "102",
            "amenities": ["WiFi", "Power Outlets", "Whiteboard", "TV Display"],
            "available_equipment": [
                {"id": "whiteboard", "name": "Whiteboard", "requires_staff": False}
            ],
            "requires_approval": False,
            "max_duration_minutes": 180,
            "min_duration_minutes": 30,
            "advance_booking_days": 7,
            "min_advance_hours": 1,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "21:00"},
                "tuesday": {"open": "09:00", "close": "21:00"},
                "wednesday": {"open": "09:00", "close": "21:00"},
                "thursday": {"open": "09:00", "close": "21:00"},
                "friday": {"open": "09:00", "close": "18:00"},
                "saturday": {"open": "10:00", "close": "17:00"},
                "sunday": {"open": "12:00", "close": "17:00"},
            },
        },
        {
            "name": "Study Room C",
            "description": "Medium-sized study room ideal for group projects and collaborative work.",
            "room_type": RoomType.study_room,
            "capacity": 6,
            "floor": "2nd Floor",
            "room_number": "201",
            "amenities": ["WiFi", "Power Outlets", "Whiteboard", "Large Table"],
            "available_equipment": [
                {"id": "whiteboard", "name": "Whiteboard", "requires_staff": False},
                {"id": "tv_display", "name": "TV Display", "requires_staff": False},
            ],
            "requires_approval": False,
            "max_duration_minutes": 180,
            "min_duration_minutes": 30,
            "advance_booking_days": 14,
            "min_advance_hours": 2,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "21:00"},
                "tuesday": {"open": "09:00", "close": "21:00"},
                "wednesday": {"open": "09:00", "close": "21:00"},
                "thursday": {"open": "09:00", "close": "21:00"},
                "friday": {"open": "09:00", "close": "18:00"},
                "saturday": {"open": "10:00", "close": "17:00"},
            },
        },
        # Meeting Rooms (require approval)
        {
            "name": "Conference Room - Somewhere Up North",
            "description": "Large meeting room with professional AV equipment. Ideal for presentations, workshops, and community meetings.",
            "room_type": RoomType.meeting_room,
            "capacity": 20,
            "floor": "2nd Floor",
            "room_number": "210",
            "amenities": ["WiFi", "Power Outlets", "Projector", "Conference Phone", "Whiteboard", "Air Conditioning"],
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
            "min_advance_hours": 24,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "20:00"},
                "tuesday": {"open": "09:00", "close": "20:00"},
                "wednesday": {"open": "09:00", "close": "20:00"},
                "thursday": {"open": "09:00", "close": "20:00"},
                "friday": {"open": "09:00", "close": "17:00"},
                "saturday": {"open": "10:00", "close": "16:00"},
            },
        },
        {
            "name": "Meeting Room - Rose Apothecary",
            "description": "Cozy meeting room with modern amenities. Perfect for small team meetings and interviews.",
            "room_type": RoomType.meeting_room,
            "capacity": 8,
            "floor": "1st Floor",
            "room_number": "110",
            "amenities": ["WiFi", "Power Outlets", "TV Display", "Whiteboard"],
            "available_equipment": [
                {"id": "tv_display", "name": "TV Display", "requires_staff": False},
                {"id": "whiteboard", "name": "Whiteboard", "requires_staff": False},
                {"id": "video_conf", "name": "Video Conferencing", "requires_staff": True},
            ],
            "requires_approval": True,
            "max_duration_minutes": 180,
            "min_duration_minutes": 30,
            "advance_booking_days": 14,
            "min_advance_hours": 4,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "20:00"},
                "tuesday": {"open": "09:00", "close": "20:00"},
                "wednesday": {"open": "09:00", "close": "20:00"},
                "thursday": {"open": "09:00", "close": "20:00"},
                "friday": {"open": "09:00", "close": "17:00"},
                "saturday": {"open": "10:00", "close": "16:00"},
            },
        },
        # Computer Labs (auto-approve)
        {
            "name": "Computer Lab",
            "description": "Public computer lab with 10 workstations. All computers have Microsoft Office, internet access, and printing capabilities.",
            "room_type": RoomType.computer_lab,
            "capacity": 10,
            "floor": "1st Floor",
            "room_number": "115",
            "amenities": ["WiFi", "Computers", "Printers", "Scanner", "Air Conditioning"],
            "available_equipment": [],
            "requires_approval": False,
            "max_duration_minutes": 120,
            "min_duration_minutes": 30,
            "advance_booking_days": 3,
            "min_advance_hours": 0,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "21:00"},
                "tuesday": {"open": "09:00", "close": "21:00"},
                "wednesday": {"open": "09:00", "close": "21:00"},
                "thursday": {"open": "09:00", "close": "21:00"},
                "friday": {"open": "09:00", "close": "18:00"},
                "saturday": {"open": "10:00", "close": "17:00"},
                "sunday": {"open": "12:00", "close": "17:00"},
            },
        },
        # Event Spaces (require approval)
        {
            "name": "Community Room - Moira's Wig Collection",
            "description": "Large multipurpose room for library programs, author events, book clubs, and community gatherings. Full kitchen access available.",
            "room_type": RoomType.event_space,
            "capacity": 50,
            "floor": "Ground Floor",
            "room_number": "G01",
            "amenities": ["WiFi", "Power Outlets", "Projector", "Screen", "Microphone", "Kitchen Access", "Folding Chairs", "Tables"],
            "available_equipment": [
                {"id": "projector", "name": "Projector", "requires_staff": False},
                {"id": "video_conf", "name": "Video Conferencing", "requires_staff": True},
                {"id": "conf_phone", "name": "Conference Phone", "requires_staff": False},
            ],
            "requires_approval": True,
            "max_duration_minutes": 480,
            "min_duration_minutes": 60,
            "advance_booking_days": 60,
            "min_advance_hours": 48,
            "operating_hours": {
                "monday": {"open": "09:00", "close": "21:00"},
                "tuesday": {"open": "09:00", "close": "21:00"},
                "wednesday": {"open": "09:00", "close": "21:00"},
                "thursday": {"open": "09:00", "close": "21:00"},
                "friday": {"open": "09:00", "close": "21:00"},
                "saturday": {"open": "09:00", "close": "21:00"},
                "sunday": {"open": "12:00", "close": "18:00"},
            },
        },
        {
            "name": "Maker Space",
            "description": "Creative workshop space with 3D printers, crafting supplies, and maker equipment. Staff assistance available during operating hours.",
            "room_type": RoomType.event_space,
            "capacity": 12,
            "floor": "Basement",
            "room_number": "B01",
            "amenities": ["WiFi", "Power Outlets", "3D Printers", "Craft Supplies", "Work Tables", "Tool Storage"],
            "available_equipment": [],
            "requires_approval": True,
            "max_duration_minutes": 180,
            "min_duration_minutes": 60,
            "advance_booking_days": 14,
            "min_advance_hours": 24,
            "operating_hours": {
                "monday": {"open": "10:00", "close": "18:00"},
                "tuesday": {"open": "10:00", "close": "18:00"},
                "wednesday": {"open": "10:00", "close": "20:00"},
                "thursday": {"open": "10:00", "close": "18:00"},
                "friday": {"open": "10:00", "close": "17:00"},
                "saturday": {"open": "10:00", "close": "16:00"},
            },
        },
    ]

    created_rooms = []
    for room_data in rooms_data:
        room = Room(**room_data)
        db.add(room)
        created_rooms.append(room)

    await db.commit()

    # Refresh to get IDs
    for room in created_rooms:
        await db.refresh(room)

    return created_rooms


async def seed_equipment(db: AsyncSession) -> list[RoomEquipment]:
    """Create equipment items if they don't already exist.

    Note: The migration already seeds basic equipment, this adds more.
    """
    from sqlalchemy import select

    # Check existing equipment
    result = await db.execute(select(RoomEquipment))
    existing = {e.equipment_code for e in result.scalars().all()}

    equipment_data = [
        {
            "name": "Projector",
            "description": "Ceiling-mounted projector with HDMI and VGA connections",
            "equipment_code": "projector",
            "total_quantity": 3,
            "requires_staff_setup": False,
            "setup_instructions": "Use the wall-mounted HDMI port. Remote is in the top drawer.",
        },
        {
            "name": "Whiteboard",
            "description": "Large wall-mounted whiteboard with markers and eraser",
            "equipment_code": "whiteboard",
            "total_quantity": 5,
            "requires_staff_setup": False,
            "setup_instructions": None,
        },
        {
            "name": "Video Conferencing",
            "description": "Zoom/Teams compatible video conferencing equipment with camera and microphone",
            "equipment_code": "video_conf",
            "total_quantity": 2,
            "requires_staff_setup": True,
            "setup_instructions": "Staff will set up the video conferencing equipment 15 minutes before your meeting.",
        },
        {
            "name": "Conference Phone",
            "description": "Polycom conference phone for audio calls",
            "equipment_code": "conf_phone",
            "total_quantity": 3,
            "requires_staff_setup": False,
            "setup_instructions": "Press the green button to start. Dial 9 for outside line.",
        },
        {
            "name": "TV Display",
            "description": "65-inch TV for presentations with HDMI input",
            "equipment_code": "tv_display",
            "total_quantity": 4,
            "requires_staff_setup": False,
            "setup_instructions": "Use the remote to switch inputs. HDMI 1 is for laptop connection.",
        },
        {
            "name": "Laptop",
            "description": "Library laptop for presentations",
            "equipment_code": "laptop",
            "total_quantity": 2,
            "requires_staff_setup": True,
            "setup_instructions": "Request at the front desk. Requires valid library card.",
        },
        {
            "name": "Portable Microphone",
            "description": "Wireless handheld microphone with speaker",
            "equipment_code": "microphone",
            "total_quantity": 2,
            "requires_staff_setup": True,
            "setup_instructions": "Available for events with 20+ attendees. Request 24 hours in advance.",
        },
    ]

    created_equipment = []
    for eq_data in equipment_data:
        if eq_data["equipment_code"] not in existing:
            equipment = RoomEquipment(**eq_data)
            db.add(equipment)
            created_equipment.append(equipment)

    if created_equipment:
        await db.commit()
        for eq in created_equipment:
            await db.refresh(eq)

    return created_equipment
