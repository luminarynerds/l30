#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed digital access orders and cards for the Indie Vault system.
Must be run AFTER seed_indie_content.py (needs users and ebooks).

Creates 5 test orders in various states:
  - 2 completed with active cards
  - 2 pending
  - 1 failed
"""
import asyncio
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

try:
    import asyncpg
except ImportError:
    print("ERROR: asyncpg is required. Install with: pip install asyncpg")
    sys.exit(1)

from app.utils.order_number import generate_order_number


# Test orders to seed
ORDERS = [
    {
        "user_id": 2,
        "ebook_id": 1,
        "status": "completed",
        "completed": True,
    },
    {
        "user_id": 8,
        "ebook_id": 2,
        "status": "completed",
        "completed": True,
    },
    {
        "user_id": 9,
        "ebook_id": 3,
        "status": "pending",
        "completed": False,
    },
    {
        "user_id": 10,
        "ebook_id": 1,
        "status": "pending",
        "completed": False,
    },
    {
        "user_id": 8,
        "ebook_id": 5,
        "status": "failed",
        "completed": False,
    },
]


async def seed_digital_access():
    """Seed digital access orders and cards."""
    db_password = os.environ.get('DB_PASSWORD')
    if not db_password:
        print("ERROR: DB_PASSWORD environment variable is required")
        print("Usage: DB_PASSWORD=<password> python seed_digital_access.py")
        sys.exit(1)

    conn = await asyncpg.connect(
        host=os.environ.get('DB_HOST', 'database'),
        port=int(os.environ.get('DB_PORT', '5432')),
        user=os.environ.get('DB_USER', 'lsc'),
        password=db_password,
        database=os.environ.get('DB_NAME', 'lsc_library'),
    )

    try:
        print("Seeding digital access orders and cards...")

        # Check if orders already exist (idempotent)
        existing_count = await conn.fetchval(
            "SELECT COUNT(*) FROM digital_access_orders"
        )
        if existing_count and existing_count > 0:
            print(f"Already have {existing_count} digital access orders, skipping seed.")
            return

        now = datetime.now(timezone.utc)
        created_orders = 0
        created_cards = 0

        for order_data in ORDERS:
            order_number = generate_order_number()

            if order_data["completed"]:
                # Completed order with revenue split
                order_id = await conn.fetchval("""
                    INSERT INTO digital_access_orders (
                        order_number, user_id, ebook_id, amount, currency,
                        status, stripe_fee, author_share, library_share,
                        approved_by_id, approved_at, created_at, updated_at
                    ) VALUES (
                        $1, $2, $3, $4, $5,
                        $6, $7, $8, $9,
                        $10, $11, $12, $13
                    ) RETURNING id
                """,
                    order_number,
                    order_data["user_id"],
                    order_data["ebook_id"],
                    20.00,
                    "USD",
                    order_data["status"],
                    0.70,
                    9.65,
                    9.65,
                    2,  # approved_by_id (admin)
                    now,
                    now,
                    now,
                )

                # Create active digital access card
                card_number = order_number.replace("DAC-", "CARD-")
                await conn.execute("""
                    INSERT INTO digital_access_cards (
                        card_number, order_id, user_id, ebook_id,
                        status, issued_at, access_count, created_at
                    ) VALUES (
                        $1, $2, $3, $4,
                        $5, $6, $7, $8
                    )
                """,
                    card_number,
                    order_id,
                    order_data["user_id"],
                    order_data["ebook_id"],
                    "active",
                    now,
                    0,
                    now,
                )
                created_cards += 1
                print(f"  Created completed order {order_number} with card {card_number} "
                      f"(user_id={order_data['user_id']}, ebook_id={order_data['ebook_id']})")
            else:
                # Pending or failed order (no card)
                await conn.execute("""
                    INSERT INTO digital_access_orders (
                        order_number, user_id, ebook_id, amount, currency,
                        status, created_at, updated_at
                    ) VALUES (
                        $1, $2, $3, $4, $5,
                        $6, $7, $8
                    )
                """,
                    order_number,
                    order_data["user_id"],
                    order_data["ebook_id"],
                    20.00,
                    "USD",
                    order_data["status"],
                    now,
                    now,
                )
                print(f"  Created {order_data['status']} order {order_number} "
                      f"(user_id={order_data['user_id']}, ebook_id={order_data['ebook_id']})")

            created_orders += 1

        print(f"\nSuccessfully seeded {created_orders} orders and {created_cards} cards.")

    finally:
        await conn.close()


async def main():
    await seed_digital_access()


if __name__ == "__main__":
    asyncio.run(main())
