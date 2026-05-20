#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed Achievement rows for the four AI literacy labs.

Idempotent: re-running upserts on slug (no duplicates, no overwrites of
hand-edited descriptions). Run once per environment after deploying the
badge-awarding endpoint:

    python -m scripts.seed_lab_achievements

Slugs use underscores (ai_lab_real_or_fake, ...) so they match the lookup
in POST /api/v1/learning/labs/{slug}/complete, which transforms the URL
slug "real-or-fake" -> "ai_lab_real_or_fake".
"""

import asyncio
import os
import sys
from pathlib import Path

# Setup path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.models.gamification import Achievement, AchievementCategory


DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library",
)


LAB_ACHIEVEMENTS = [
    {
        "slug": "ai_lab_real_or_fake",
        "name": "Deepfake Detective",
        "description": "Completed the Real or Fake? AI literacy lab.",
        "icon": "camera",
        "xp_value": 50,
        "category": AchievementCategory.LAB.value,
    },
    {
        "slug": "ai_lab_ai_said_what",
        "name": "Hallucination Spotter",
        "description": "Completed the AI Said What? AI literacy lab.",
        "icon": "alert-triangle",
        "xp_value": 50,
        "category": AchievementCategory.LAB.value,
    },
    {
        "slug": "ai_lab_fix_this_prompt",
        "name": "Prompt Stylist",
        "description": "Completed the Fix This Prompt AI literacy lab.",
        "icon": "wand-2",
        "xp_value": 50,
        "category": AchievementCategory.LAB.value,
    },
    {
        "slug": "ai_lab_who_wrote_this",
        "name": "Authorship Auditor",
        "description": "Completed the Who Wrote This? AI literacy lab.",
        "icon": "pen-tool",
        "xp_value": 50,
        "category": AchievementCategory.LAB.value,
    },
]


async def seed(session: AsyncSession) -> tuple[int, int]:
    """Insert any missing lab Achievement rows. Returns (created, existing)."""
    created = 0
    existing = 0
    for row in LAB_ACHIEVEMENTS:
        result = await session.execute(
            select(Achievement).where(Achievement.slug == row["slug"])
        )
        if result.scalar_one_or_none() is not None:
            existing += 1
            continue
        session.add(Achievement(**row))
        created += 1
    await session.commit()
    return created, existing


async def main() -> None:
    engine = create_async_engine(DATABASE_URL, echo=False)
    session_factory = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with session_factory() as session:
        created, existing = await seed(session)
    await engine.dispose()
    print(f"Lab achievements seeded: {created} created, {existing} already present.")


if __name__ == "__main__":
    asyncio.run(main())
