# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed fine policies based on Salt Lake County Library fee schedule.

Run: docker compose exec backend python -m app.seeds.seed_fine_policies_slc
"""

import asyncio
import logging
from decimal import Decimal

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


POLICIES = [
    {
        "name": "Standard Overdue - Books & Print",
        "description": "Books, audiobooks, magazines, CDs, vinyl. 21-day loan, $0.25/day, $10 cap.",
        "policy_type": "daily_rate",
        "applies_to_item_types": "book,audiobook,magazine,cd,vinyl",
        "applies_to_user_roles": "patron,homebond,bookmobile",
        "fine_per_day": Decimal("0.25"),
        "maximum_cap": Decimal("10.00"),
        "grace_period_hours": 24,
        "maximum_daily_fine": Decimal("0.25"),
    },
    {
        "name": "Standard Overdue - DVDs & Blu-ray",
        "description": "DVDs and Blu-ray. 7-day loan, $0.25/day, $10 cap.",
        "policy_type": "daily_rate",
        "applies_to_item_types": "dvd,bluray",
        "applies_to_user_roles": "patron,homebond,bookmobile",
        "fine_per_day": Decimal("0.25"),
        "maximum_cap": Decimal("10.00"),
        "grace_period_hours": 24,
        "maximum_daily_fine": Decimal("0.25"),
    },
    {
        "name": "Equipment Overdue - Library of Things",
        "description": "Equipment, kits, tools, games. $1.00/day, $25 cap.",
        "policy_type": "daily_rate",
        "applies_to_item_types": "equipment,kit,tool,game",
        "applies_to_user_roles": "patron,homebond,bookmobile",
        "fine_per_day": Decimal("1.00"),
        "maximum_cap": Decimal("25.00"),
        "grace_period_hours": 0,
        "maximum_daily_fine": Decimal("1.00"),
    },
    {
        "name": "Child Overdue - All Items",
        "description": "Reduced rate for child accounts. $0.10/day, $3 cap, 48hr grace.",
        "policy_type": "daily_rate",
        "applies_to_item_types": "all",
        "applies_to_user_roles": "child",
        "fine_per_day": Decimal("0.10"),
        "maximum_cap": Decimal("3.00"),
        "grace_period_hours": 48,
        "maximum_daily_fine": Decimal("0.10"),
    },
    {
        "name": "Lost Item - Replacement Cost",
        "description": "Lost items charged at replacement cost. Assessed after 21 days delinquent.",
        "policy_type": "maximum_cap",
        "applies_to_item_types": "all",
        "applies_to_user_roles": "all",
        "fine_per_day": Decimal("0.00"),
        "maximum_cap": Decimal("200.00"),
        "grace_period_hours": 0,
        "maximum_daily_fine": Decimal("0.00"),
    },
    {
        "name": "Damaged Item - Minor Repair",
        "description": "Minor repairable damage fee: $5.00. Irreparable: price of item.",
        "policy_type": "maximum_cap",
        "applies_to_item_types": "all",
        "applies_to_user_roles": "all",
        "fine_per_day": Decimal("0.00"),
        "maximum_cap": Decimal("5.00"),
        "grace_period_hours": 0,
        "maximum_daily_fine": Decimal("0.00"),
    },
]


async def seed():
    async with AsyncSessionLocal() as db:
        logger.info("Seeding fine policies (SLC fee schedule)...")

        # Delete all existing policies and start fresh
        await db.execute(text("DELETE FROM fine_policies"))
        logger.info("Cleared existing policies")

        for policy in POLICIES:
            await db.execute(text("""
                INSERT INTO fine_policies
                    (name, description, policy_type, applies_to_item_types,
                     applies_to_user_roles, fine_per_day, maximum_cap,
                     grace_period_hours, maximum_daily_fine, minimum_fine_amount,
                     progressive_increase_percent, is_active,
                     applies_on_weekends, applies_on_holidays)
                VALUES
                    (:name, :description, :policy_type, :applies_to_item_types,
                     :applies_to_user_roles, :fine_per_day, :maximum_cap,
                     :grace_period_hours, :maximum_daily_fine, 0.00,
                     0.00, true, true, false)
            """), policy)
            logger.info(f"  Created: {policy['name']}")

        await db.commit()

        # Verify
        result = await db.execute(text(
            "SELECT name, fine_per_day, maximum_cap, applies_to_item_types, grace_period_hours "
            "FROM fine_policies WHERE is_active = true ORDER BY name"
        ))
        rows = result.fetchall()
        logger.info(f"\nActive policies: {len(rows)}")
        for row in rows:
            logger.info(f"  {row[0]}: ${row[1]}/day, cap ${row[2]}, items={row[3]}, grace={row[4]}h")

        logger.info("\nDone!")


if __name__ == "__main__":
    asyncio.run(seed())
