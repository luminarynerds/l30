# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed realistic sample fines based on SLC fee schedule scenarios.

Run: docker compose exec backend python -m app.seeds.seed_sample_fines_slc
"""

import asyncio
import logging
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

utc = timezone.utc

FINE_SCENARIOS = [
    # Overdue books ($0.25/day)
    {"fine_type": "overdue", "amount": "2.50", "description": "Overdue fine: 10 days at $0.25/day", "status": "unpaid"},
    {"fine_type": "overdue", "amount": "5.00", "description": "Overdue fine: 20 days at $0.25/day", "status": "unpaid"},
    {"fine_type": "overdue", "amount": "10.00", "description": "Overdue fine: 40+ days at $0.25/day (capped at $10)", "status": "partial"},
    {"fine_type": "overdue", "amount": "1.25", "description": "Overdue fine: 5 days at $0.25/day", "status": "paid"},
    {"fine_type": "overdue", "amount": "0.75", "description": "Overdue fine: 3 days at $0.25/day", "status": "paid"},
    # Overdue DVDs ($0.25/day, 7-day loan)
    {"fine_type": "overdue", "amount": "3.50", "description": "Overdue DVD: 14 days at $0.25/day", "status": "unpaid"},
    {"fine_type": "overdue", "amount": "1.75", "description": "Overdue Blu-ray: 7 days at $0.25/day", "status": "paid"},
    # Equipment fines ($1.00/day)
    {"fine_type": "overdue", "amount": "7.00", "description": "Overdue equipment (telescope): 7 days at $1.00/day", "status": "unpaid"},
    {"fine_type": "overdue", "amount": "25.00", "description": "Overdue equipment (Chromebook kit): 25+ days at $1.00/day (capped)", "status": "unpaid"},
    {"fine_type": "overdue", "amount": "3.00", "description": "Overdue equipment (nature kit): 3 days at $1.00/day", "status": "paid"},
    # Lost items (price of item)
    {"fine_type": "lost_item", "amount": "28.99", "description": "Lost item: The Great Gatsby (hardcover)", "status": "unpaid"},
    {"fine_type": "lost_item", "amount": "263.00", "description": "Lost item: Chromebook kit (full replacement)", "status": "unpaid"},
    {"fine_type": "lost_item", "amount": "15.99", "description": "Lost item: DVD - Inception", "status": "paid"},
    {"fine_type": "lost_item", "amount": "340.00", "description": "Lost item: Telescope kit", "status": "unpaid"},
    # Damaged items
    {"fine_type": "damaged_item", "amount": "5.00", "description": "Minor damage, repairable (water stain on cover)", "status": "paid"},
    {"fine_type": "damaged_item", "amount": "22.50", "description": "Irreparable damage: spine broken, pages loose", "status": "unpaid"},
    {"fine_type": "damaged_item", "amount": "5.00", "description": "Minor damage: DVD case cracked", "status": "unpaid"},
]


async def seed():
    async with AsyncSessionLocal() as db:
        logger.info("Seeding sample fines (SLC scenarios)...")

        # Get patron users
        result = await db.execute(text(
            "SELECT id FROM users WHERE role IN ('patron', 'child', 'homebond', 'bookmobile') LIMIT 20"
        ))
        patrons = [row[0] for row in result.fetchall()]

        if not patrons:
            logger.error("No patron users found. Run user seeds first.")
            return

        logger.info(f"Found {len(patrons)} patrons to assign fines to")

        # Check existing fines
        result = await db.execute(text("SELECT COUNT(*) FROM fines"))
        existing_count = result.scalar()
        logger.info(f"Existing fines in DB: {existing_count}")

        created = 0
        for scenario in FINE_SCENARIOS:
            user_id = random.choice(patrons)
            days_ago = random.randint(5, 90)
            assessed_date = datetime.now(utc) - timedelta(days=days_ago)

            amount = scenario["amount"]
            amount_paid = "0.00"
            paid_at = None

            if scenario["status"] == "paid":
                amount_paid = amount
                paid_at = assessed_date + timedelta(days=random.randint(1, 14))
            elif scenario["status"] == "partial":
                amount_paid = str(round(float(amount) * random.uniform(0.2, 0.6), 2))

            await db.execute(text("""
                INSERT INTO fines (user_id, fine_type, status, amount, amount_paid,
                                   description, paid_at, created_at, updated_at)
                VALUES (:user_id, :fine_type, :status, :amount, :amount_paid,
                        :description, :paid_at, :created_at, :created_at)
            """), {
                "user_id": user_id,
                "fine_type": scenario["fine_type"],
                "status": scenario["status"],
                "amount": amount,
                "amount_paid": amount_paid,
                "description": scenario["description"],
                "paid_at": paid_at,
                "created_at": assessed_date,
            })
            created += 1

        await db.commit()

        # Summary
        result = await db.execute(text("""
            SELECT status, COUNT(*), SUM(amount), SUM(amount_paid)
            FROM fines GROUP BY status ORDER BY status
        """))
        logger.info(f"\nCreated {created} sample fines")
        logger.info("\nFine summary by status:")
        for row in result.fetchall():
            logger.info(f"  {row[0]}: {row[1]} fines, total=${row[2]}, paid=${row[3]}")

        logger.info("\nDone!")


if __name__ == "__main__":
    asyncio.run(seed())
