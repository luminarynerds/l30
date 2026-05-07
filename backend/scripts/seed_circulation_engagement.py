#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""User Engagement: Realistic Circulation Patterns"""
import asyncio, sys, random
from pathlib import Path
from datetime import datetime, timedelta, timezone
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5434/lsc_library"
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def seed():
    try:
        async with async_session() as session:
            # Get existing patrons and items
            patrons_result = await session.execute(
                text("SELECT id FROM users WHERE role = 'PATRON' ORDER BY RANDOM() LIMIT 40")
            )
            patron_ids = [r[0] for r in patrons_result.fetchall()]

            items_result = await session.execute(
                text("SELECT id, item_type, subjects FROM catalog_items LIMIT 658")
            )
            items = [(r[0], r[1], r[2]) for r in items_result.fetchall()]

            if not patron_ids or not items:
                print("❌ Not enough patrons or items")
                return

            checkouts_added = 0
            holds_added = 0
            fines_added = 0

            # Create 300-400 realistic checkouts over 6 months
            now = datetime.now(timezone.utc)
            for patron_id in patron_ids:
                # 6-10 checkouts per patron
                for _ in range(random.randint(6, 10)):
                    item_id, item_type, subjects = random.choice(items)
                    checkout_days_ago = random.randint(1, 180)
                    checkout_date = now - timedelta(days=checkout_days_ago)

                    # Vary checkout period by item type
                    if item_type == "book":
                        due_days = random.randint(14, 28)
                    elif item_type == "audiobook":
                        due_days = random.randint(21, 35)
                    else:
                        due_days = random.randint(7, 14)

                    due_date = checkout_date + timedelta(days=due_days)

                    # Determine status: 60% returned, 30% active, 10% overdue
                    status_roll = random.random()
                    if status_roll < 0.60:
                        status = "RETURNED"
                    elif status_roll < 0.90:
                        status = "ACTIVE"
                    else:
                        status = "OVERDUE"

                    await session.execute(
                        text("""INSERT INTO checkouts
                        (patron_id, catalog_item_id, checkout_date, due_date, status)
                        VALUES (:p, :c, :cd, :dd, :s)"""),
                        {"p": patron_id, "c": item_id, "cd": checkout_date, "dd": due_date, "s": status}
                    )
                    checkouts_added += 1

                    # Create hold on 20% of popular items
                    if random.random() < 0.20:
                        hold_date = checkout_date - timedelta(days=random.randint(1, 30))
                        await session.execute(
                            text("""INSERT INTO holds
                            (patron_id, catalog_item_id, hold_date, status, queue_position)
                            VALUES (:p, :c, :hd, 'ACTIVE', :qp)"""),
                            {"p": patron_id, "c": item_id, "hd": hold_date, "qp": random.randint(1, 5)}
                        )
                        holds_added += 1

                    # Create fines for overdue items (30% of overdue)
                    if status == "OVERDUE" and random.random() < 0.30:
                        days_overdue = (now - due_date).days
                        amount = min(days_overdue * 0.25, 50)
                        fine_status = random.choice(["OUTSTANDING", "PAID", "PARTIAL"])
                        await session.execute(
                            text("""INSERT INTO fines
                            (patron_id, amount, reason, status, created_date, due_date)
                            VALUES (:p, :a, 'OVERDUE_ITEM', :s, :cd, :dd)"""),
                            {"p": patron_id, "a": amount, "s": fine_status, "cd": checkout_date, "dd": due_date}
                        )
                        fines_added += 1

            await session.commit()
            print(f"✅ Circulation Engagement: {checkouts_added} checkouts, {holds_added} holds, {fines_added} fines")
    except Exception as e:
        print(f"❌ Error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(seed())
