# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive demo data seeding script for LSC library system.
Populates empty tables with realistic sample data for demonstration purposes.
"""
import asyncio
from datetime import datetime, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

# Import models
from app.models.catalog import CatalogItem
from app.models.circulation import Checkout, Hold
from app.models.fine import Fine
from app.models.room import Room, RoomEquipment
from app.models.staff_picks import StaffPicksList, StaffPicksItem
from app.models.user import User
from app.core.datetime_utils import utc_now

# Database connection
DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed_rooms(session: AsyncSession):
    """Seed library rooms and spaces"""
    print("Seeding rooms...")

    # Check if rooms already exist
    result = await session.execute(select(Room).limit(1))
    if result.scalar_one_or_none():
        print("  Rooms already exist, skipping...")
        return

    rooms_data = [
        {
            "name": "Study Room A",
            "description": "Quiet study room with 4 seats",
            "capacity": 4,
            "floor": "2",
            "room_number": "201",
            "room_type": "study_room",
            "is_active": True,
        },
        {
            "name": "Study Room B",
            "description": "Quiet study room with 4 seats",
            "capacity": 4,
            "floor": "2",
            "room_number": "202",
            "room_type": "study_room",
            "is_active": True,
        },
        {
            "name": "Computer Lab",
            "description": "8-seat computer lab with public computers",
            "capacity": 8,
            "floor": "1",
            "room_number": "105",
            "room_type": "computer_lab",
            "is_active": True,
        },
        {
            "name": "Meeting Room 1",
            "description": "Large meeting room with AV equipment",
            "capacity": 12,
            "floor": "3",
            "room_number": "301",
            "room_type": "meeting_room",
            "is_active": True,
        },
        {
            "name": "Meeting Room 2",
            "description": "Small meeting room",
            "capacity": 6,
            "floor": "3",
            "room_number": "302",
            "room_type": "meeting_room",
            "is_active": True,
        },
        {
            "name": "Event Space",
            "description": "Large flexible event space",
            "capacity": 50,
            "floor": "1",
            "room_number": "110",
            "room_type": "event_space",
            "is_active": True,
        },
    ]

    for room_data in rooms_data:
        room = Room(**room_data)
        session.add(room)

    await session.commit()
    print(f"  Created {len(rooms_data)} rooms")


async def seed_checkouts(session: AsyncSession):
    """Seed sample checkouts"""
    print("Seeding checkouts...")

    # Check if checkouts already exist
    result = await session.execute(select(Checkout).limit(1))
    if result.scalar_one_or_none():
        print("  Checkouts already exist, skipping...")
        return

    # Get users and catalog items
    users_result = await session.execute(select(User).where(User.role.in_(["PATRON", "ADMIN"])).limit(3))
    users = users_result.scalars().all()

    items_result = await session.execute(select(CatalogItem).limit(10))
    items = items_result.scalars().all()

    if not users or not items:
        print("  Not enough users or catalog items, skipping...")
        return

    now = utc_now()
    checkouts_data = []

    for i, user in enumerate(users):
        for j, item in enumerate(items[:3]):  # 3 items per user
            checkout = Checkout(
                patron_id=user.id,
                catalog_item_id=item.id,
                checkout_date=now - timedelta(days=10 + i*5 + j),
                due_date=now + timedelta(days=11 - i*5 - j),
                status="ACTIVE",
            )
            checkouts_data.append(checkout)
            session.add(checkout)

    await session.commit()
    print(f"  Created {len(checkouts_data)} checkouts")


async def seed_holds(session: AsyncSession):
    """Seed sample holds"""
    print("Seeding holds...")

    # Check if holds already exist (more than the test one)
    result = await session.execute(select(Hold).limit(2))
    holds = result.scalars().all()
    if len(holds) > 1:
        print("  Holds already exist, skipping...")
        return

    # Get users and catalog items
    users_result = await session.execute(select(User).where(User.role.in_(["PATRON", "ADMIN"])).limit(3))
    users = users_result.scalars().all()

    items_result = await session.execute(select(CatalogItem).limit(10))
    items = items_result.scalars().all()

    if not users or not items:
        print("  Not enough users or catalog items, skipping...")
        return

    now = utc_now()
    holds_data = []

    for i, user in enumerate(users):
        item = items[(i + 3) % len(items)]  # Different items than checkouts
        hold = Hold(
            patron_id=user.id,
            catalog_item_id=item.id,
            hold_date=now - timedelta(days=5 + i*2),
            status="ACTIVE",
            queue_position=i + 1,
        )
        holds_data.append(hold)
        session.add(hold)

    await session.commit()
    print(f"  Created {len(holds_data)} holds")


async def seed_fines(session: AsyncSession):
    """Seed sample fines"""
    print("Seeding fines...")

    # Check if fines already exist
    result = await session.execute(select(Fine).limit(1))
    if result.scalar_one_or_none():
        print("  Fines already exist, skipping...")
        return

    # Get users
    users_result = await session.execute(select(User).where(User.role.in_(["PATRON", "ADMIN"])).limit(3))
    users = users_result.scalars().all()

    if not users:
        print("  Not enough users, skipping...")
        return

    now = utc_now()
    fines_data = []

    for i, user in enumerate(users):
        fine = Fine(
            patron_id=user.id,
            amount=15.75 + (i * 5),  # Varying amounts
            reason="OVERDUE_ITEM",
            status="OUTSTANDING" if i < 2 else "PAID",
            created_date=now - timedelta(days=20 + i*5),
            due_date=now + timedelta(days=10 - i*5) if i < 2 else None,
            paid_date=now - timedelta(days=5) if i >= 2 else None,
        )
        fines_data.append(fine)
        session.add(fine)

    await session.commit()
    print(f"  Created {len(fines_data)} fines")


async def seed_staff_picks(session: AsyncSession):
    """Seed staff picks lists"""
    print("Seeding staff picks...")

    # Check if staff picks already exist
    result = await session.execute(select(StaffPicksList).limit(1))
    if result.scalar_one_or_none():
        print("  Staff picks already exist, skipping...")
        return

    # Get a staff user
    users_result = await session.execute(select(User).where(User.role == "STAFF").limit(1))
    staff_user = users_result.scalar_one_or_none()

    if not staff_user:
        print("  No staff user found, skipping...")
        return

    # Get catalog items
    items_result = await session.execute(select(CatalogItem).limit(10))
    items = items_result.scalars().all()

    if not items:
        print("  Not enough catalog items, skipping...")
        return

    now = utc_now()

    # Create staff picks lists
    picks_lists = [
        {
            "title": "Staff Favorites - Fiction",
            "description": "Our staff's favorite fiction novels for all ages",
            "is_active": True,
            "display_order": 1,
            "created_by_id": staff_user.id,
        },
        {
            "title": "New & Notable",
            "description": "Recently acquired titles worth checking out",
            "is_active": True,
            "display_order": 2,
            "created_by_id": staff_user.id,
        },
        {
            "title": "Summer Reading Picks",
            "description": "Perfect books for summer reading",
            "is_active": True,
            "display_order": 3,
            "created_by_id": staff_user.id,
        },
    ]

    lists_created = []
    for list_data in picks_lists:
        picks_list = StaffPicksList(
            **list_data,
            created_at=now,
            updated_at=now,
        )
        session.add(picks_list)
        lists_created.append(picks_list)

    await session.flush()  # Flush to get IDs

    # Add items to lists
    items_added = 0
    for list_obj in lists_created:
        for idx, item in enumerate(items[:4]):  # 4 items per list
            picks_item = StaffPicksItem(
                list_id=list_obj.id,
                catalog_item_id=item.id,
                staff_notes="Great book! Recommended for all ages.",
                display_order=idx,
                added_by_id=staff_user.id,
                added_at=now,
            )
            session.add(picks_item)
            items_added += 1

    await session.commit()
    print(f"  Created {len(lists_created)} staff picks lists with {items_added} items")


async def seed_room_equipment(session: AsyncSession):
    """Seed room equipment"""
    print("Seeding room equipment...")

    # Check if equipment already exists
    result = await session.execute(select(RoomEquipment).limit(1))
    if result.scalar_one_or_none():
        print("  Room equipment already exists, skipping...")
        return

    # Get rooms
    rooms_result = await session.execute(select(Room).limit(10))
    rooms = rooms_result.scalars().all()

    if not rooms:
        print("  No rooms found, skipping...")
        return

    equipment_types = [
        ("Projector", "Display"),
        ("Whiteboard", "Display"),
        ("Audio System", "Audio"),
        ("TV Monitor", "Display"),
        ("Computer", "Technology"),
        ("Printer", "Technology"),
        ("Scanner", "Technology"),
        ("WiFi Access Point", "Connectivity"),
        ("Power Outlets", "Power"),
        ("HDMI Cable", "Connectivity"),
    ]

    equipment_added = 0
    for room in rooms:
        # Add 2-3 equipment items per room
        num_items = 2 + (hash(room.id) % 2)  # Pseudo-random: 2 or 3
        for i in range(num_items):
            equipment = equipment_types[equipment_added % len(equipment_types)]
            room_eq = RoomEquipment(
                room_id=room.id,
                equipment_name=equipment[0],
                equipment_type=equipment[1],
                quantity=1 if "Cable" not in equipment[0] else 3,
                is_available=True,
            )
            session.add(room_eq)
            equipment_added += 1

    await session.commit()
    print(f"  Created {equipment_added} room equipment entries")


async def main():
    """Run all seeding operations"""
    print("=" * 60)
    print("LSC Library System - Demo Data Seeding")
    print("=" * 60)

    async with AsyncSessionLocal() as session:
        try:
            await seed_rooms(session)
            await seed_checkouts(session)
            await seed_holds(session)
            await seed_fines(session)
            await seed_staff_picks(session)
            await seed_room_equipment(session)

            print("\n" + "=" * 60)
            print("Demo data seeding completed successfully!")
            print("=" * 60)

        except Exception as e:
            print(f"\nError during seeding: {e}")
            import traceback
            traceback.print_exc()
            raise


if __name__ == "__main__":
    asyncio.run(main())
