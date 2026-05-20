# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Backfill UserStats rows for every existing user that doesn't have one.

Idempotent: skips users that already have a UserStats row.

Context:
    Until the companion PR landed, UserStats rows were created lazily by
    the gamification GET /stats endpoint. Users who enrolled in courses or
    completed lessons before ever hitting that endpoint have a NULL stats
    row, which means the level/XP/streaks surface is blank until they
    poke gamification by hand. The enrollment endpoint now lazy-creates
    on first enroll going forward; this script repairs the historical
    gap.

Usage:
    cd /opt/l30
    docker exec -it l30-backend python scripts/backfill_user_stats.py

    # Or, locally with the project venv active:
    cd backend && python scripts/backfill_user_stats.py

NOT run automatically. Operator-invoked, one-time.
"""
import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.gamification import UserStats
from app.models.user import User

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("backfill_user_stats")


async def backfill(session: AsyncSession) -> tuple[int, int]:
    """Create a UserStats row for every user that doesn't have one.

    Returns (users_scanned, rows_created).
    """
    users_result = await session.execute(select(User.id))
    user_ids = [row[0] for row in users_result.all()]

    existing_result = await session.execute(select(UserStats.user_id))
    existing = {row[0] for row in existing_result.all()}

    missing = [uid for uid in user_ids if uid not in existing]
    if not missing:
        logger.info("No backfill needed: %d users, all have UserStats.", len(user_ids))
        return len(user_ids), 0

    for uid in missing:
        session.add(
            UserStats(
                user_id=uid,
                total_xp=0,
                current_streak=0,
                longest_streak=0,
                lessons_completed=0,
                courses_completed=0,
                labs_completed=0,
            )
        )

    await session.commit()
    logger.info(
        "Backfilled UserStats for %d users (scanned %d total).",
        len(missing),
        len(user_ids),
    )
    return len(user_ids), len(missing)


async def main() -> None:
    async with AsyncSessionLocal() as session:
        await backfill(session)


if __name__ == "__main__":
    asyncio.run(main())
