# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Demo data seeding using direct SQL for LSC library system.
"""
import asyncio
from datetime import datetime, timedelta
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.core.datetime_utils import utc_now

# Database connection
DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed_checkouts(session: AsyncSession):
    """Seed sample checkouts using SQL"""
    print("Seeding checkouts...")

    # Check if checkouts already exist
    result = await session.execute(text("SELECT COUNT(*) FROM checkouts"))
    count = result.scalar() or 0
    if count > 0:
        print(f"  Checkouts already exist ({count}), skipping...")
        return

    # Get user IDs and item IDs
    users_result = await session.execute(text("SELECT id FROM users LIMIT 3"))
    user_ids = [r[0] for r in users_result.fetchall()]

    items_result = await session.execute(text("SELECT id FROM catalog_items LIMIT 10"))
    item_ids = [r[0] for r in items_result.fetchall()]

    if not user_ids or not item_ids:
        print("  Not enough users or catalog items, skipping...")
        return

    now = utc_now()
    checkout_count = 0

    for i, user_id in enumerate(user_ids):
        for j, item_id in enumerate(item_ids[:3]):  # 3 items per user
            checked_out = now - timedelta(days=10 + i*5 + j)
            due = now + timedelta(days=11 - i*5 - j)

            await session.execute(
                text("""
                    INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
                    VALUES (:user_id, :item_id, :status, :checked_out_at, :due_date)
                """),
                {
                    "user_id": user_id,
                    "item_id": item_id,
                    "status": "active",
                    "checked_out_at": checked_out,
                    "due_date": due,
                },
            )
            checkout_count += 1

    await session.commit()
    print(f"  Created {checkout_count} checkouts")


async def seed_holds(session: AsyncSession):
    """Seed sample holds using SQL"""
    print("Seeding holds...")

    # Check if holds already exist
    result = await session.execute(text("SELECT COUNT(*) FROM holds"))
    count = result.scalar() or 0
    if count > 1:  # We already have 1 test hold
        print(f"  Holds already exist ({count}), skipping...")
        return

    # Get user IDs and item IDs
    users_result = await session.execute(text("SELECT id FROM users LIMIT 3"))
    user_ids = [r[0] for r in users_result.fetchall()]

    items_result = await session.execute(text("SELECT id FROM catalog_items LIMIT 10"))
    item_ids = [r[0] for r in items_result.fetchall()]

    if not user_ids or not item_ids:
        print("  Not enough users or catalog items, skipping...")
        return

    now = utc_now()
    holds_count = 0

    for i, user_id in enumerate(user_ids):
        item_id = item_ids[(i + 3) % len(item_ids)]  # Different items than checkouts
        hold_date = now - timedelta(days=5 + i*2)

        await session.execute(
            text("""
                INSERT INTO holds (user_id, item_id, status, position, created_at)
                VALUES (:user_id, :item_id, :status, :position, :created_at)
            """),
            {
                "user_id": user_id,
                "item_id": item_id,
                "status": "pending",
                "position": i + 1,
                "created_at": hold_date,
            },
        )
        holds_count += 1

    await session.commit()
    print(f"  Created {holds_count} holds")


async def seed_fines(session: AsyncSession):
    """Seed sample fines using SQL"""
    print("Seeding fines...")

    # Check if fines already exist
    result = await session.execute(text("SELECT COUNT(*) FROM fines"))
    count = result.scalar() or 0
    if count > 0:
        print(f"  Fines already exist ({count}), skipping...")
        return

    # Get user IDs
    users_result = await session.execute(text("SELECT id FROM users LIMIT 3"))
    user_ids = [r[0] for r in users_result.fetchall()]

    if not user_ids:
        print("  Not enough users, skipping...")
        return

    now = utc_now()
    fines_count = 0

    for i, user_id in enumerate(user_ids):
        amount = 15.75 + (i * 5)
        status = "unpaid" if i < 2 else "paid"
        created = now - timedelta(days=20 + i*5)
        paid_date = now - timedelta(days=5) if i >= 2 else None

        await session.execute(
            text("""
                INSERT INTO fines (user_id, fine_type, status, amount, created_at, paid_at)
                VALUES (:user_id, :fine_type, :status, :amount, :created_at, :paid_at)
            """),
            {
                "user_id": user_id,
                "fine_type": "overdue",
                "status": status,
                "amount": amount,
                "created_at": created,
                "paid_at": paid_date,
            },
        )
        fines_count += 1

    await session.commit()
    print(f"  Created {fines_count} fines")


async def seed_staff_picks(session: AsyncSession):
    """Seed staff picks lists using SQL"""
    print("Seeding staff picks...")

    # Check if staff picks already exist
    result = await session.execute(text("SELECT COUNT(*) FROM staff_picks_lists"))
    count = result.scalar() or 0
    if count > 0:
        print(f"  Staff picks already exist ({count}), skipping...")
        return

    # Get a staff user
    staff_result = await session.execute(text("SELECT id FROM users WHERE role = 'STAFF' LIMIT 1"))
    staff_user_id = staff_result.scalar()

    if not staff_user_id:
        print("  No staff user found, skipping...")
        return

    # Get catalog items
    items_result = await session.execute(text("SELECT id FROM catalog_items LIMIT 10"))
    item_ids = [r[0] for r in items_result.fetchall()]

    if not item_ids:
        print("  Not enough catalog items, skipping...")
        return

    now = utc_now()

    # Create staff picks lists
    picks_lists = [
        ("Staff Favorites - Fiction", "Our staff's favorite fiction novels for all ages", 1),
        ("New & Notable", "Recently acquired titles worth checking out", 2),
        ("Summer Reading Picks", "Perfect books for summer reading", 3),
    ]

    lists_created = 0
    items_added = 0

    for title, description, display_order in picks_lists:
        # Insert list
        list_result = await session.execute(
            text("""
                INSERT INTO staff_picks_lists
                (title, description, is_active, display_order, created_by_id, created_at, updated_at)
                VALUES (:title, :description, :is_active, :display_order, :created_by_id, :created_at, :updated_at)
                RETURNING id
            """),
            {
                "title": title,
                "description": description,
                "is_active": True,
                "display_order": display_order,
                "created_by_id": staff_user_id,
                "created_at": now,
                "updated_at": now,
            },
        )
        list_id = list_result.scalar()

        # Add items to list
        for idx, item_id in enumerate(item_ids[:4]):  # 4 items per list
            await session.execute(
                text("""
                    INSERT INTO staff_picks_items
                    (list_id, catalog_item_id, staff_notes, display_order, added_by_id, added_at)
                    VALUES (:list_id, :catalog_item_id, :staff_notes, :display_order, :added_by_id, :added_at)
                """),
                {
                    "list_id": list_id,
                    "catalog_item_id": item_id,
                    "staff_notes": "Great book! Recommended for all ages.",
                    "display_order": idx,
                    "added_by_id": staff_user_id,
                    "added_at": now,
                },
            )
            items_added += 1

        lists_created += 1

    await session.commit()
    print(f"  Created {lists_created} staff picks lists with {items_added} items")


async def seed_room_equipment(session: AsyncSession):
    """Seed room equipment using SQL"""
    print("Seeding room equipment...")

    # Check if equipment already exists
    result = await session.execute(text("SELECT COUNT(*) FROM room_equipment"))
    count = result.scalar() or 0
    if count > 0:
        print(f"  Room equipment already exists ({count}), skipping...")
        return

    # Get room IDs
    rooms_result = await session.execute(text("SELECT id FROM rooms LIMIT 10"))
    room_ids = [r[0] for r in rooms_result.fetchall()]

    if not room_ids:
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

    for room_id in room_ids:
        # Add 2-3 equipment items per room
        num_items = 2 + (hash(room_id) % 2)  # Pseudo-random: 2 or 3
        for i in range(num_items):
            equipment = equipment_types[equipment_added % len(equipment_types)]
            quantity = 1 if "Cable" not in equipment[0] else 3

            await session.execute(
                text("""
                    INSERT INTO room_equipment
                    (room_id, equipment_name, equipment_type, quantity, is_available)
                    VALUES (:room_id, :equipment_name, :equipment_type, :quantity, :is_available)
                """),
                {
                    "room_id": room_id,
                    "equipment_name": equipment[0],
                    "equipment_type": equipment[1],
                    "quantity": quantity,
                    "is_available": True,
                },
            )
            equipment_added += 1

    await session.commit()
    print(f"  Created {equipment_added} room equipment entries")


async def main():
    """Run all seeding operations"""
    print("=" * 60)
    print("LSC Library System - Demo Data Seeding (SQL)")
    print("=" * 60)

    async with AsyncSessionLocal() as session:
        try:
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
