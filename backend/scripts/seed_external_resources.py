#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed baseline external learning resources (idempotent)."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.learning import ExternalResource

RESOURCES = [
    {
        "title": "Data Governance Starter Kit",
        "description": "Practical checklist for setting up responsible data governance in public institutions.",
        "source_url": "https://www.data.org/resources/data-governance-starter-kit/",
        "provider": "data.org",
        "resource_type": "toolkit",
        "difficulty": "beginner",
        "topics": ["Data", "Governance", "Policy"],
        "access_level": "patron",
        "estimated_minutes": 30,
        "is_featured": True,
        "source_organization": "data.org",
    },
    {
        "title": "AI Literacy for Public Service",
        "description": "Intro resource for understanding AI concepts and practical civic use cases.",
        "source_url": "https://www.data.org/resources/ai-literacy-for-public-service/",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI", "Literacy", "Public Service"],
        "access_level": "patron",
        "estimated_minutes": 45,
        "is_featured": True,
        "source_organization": "data.org",
    },
    {
        "title": "Community Impact Measurement Playbook",
        "description": "Framework for planning and measuring community outcomes for programs.",
        "source_url": "https://www.data.org/resources/community-impact-measurement-playbook/",
        "provider": "data.org",
        "resource_type": "playbook",
        "difficulty": "intermediate",
        "topics": ["Impact", "Evaluation", "Programs"],
        "access_level": "staff",
        "estimated_minutes": 60,
        "is_featured": False,
        "source_organization": "data.org",
    },
    {
        "title": "Digital Inclusion Fundamentals",
        "description": "Guide for designing equitable digital access programs in local communities.",
        "source_url": "https://www.data.org/resources/digital-inclusion-fundamentals/",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "beginner",
        "topics": ["Digital Inclusion", "Equity", "Access"],
        "access_level": "patron",
        "estimated_minutes": 20,
        "is_featured": False,
        "source_organization": "data.org",
    },
    {
        "title": "Program Evaluation Basics",
        "description": "How to define metrics, baselines, and outcomes for library initiatives.",
        "source_url": "https://www.data.org/resources/program-evaluation-basics/",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "intermediate",
        "topics": ["Evaluation", "Metrics", "Planning"],
        "access_level": "staff",
        "estimated_minutes": 50,
        "is_featured": False,
        "source_organization": "data.org",
    },
]


async def seed_external_resources() -> None:
    created = 0
    skipped = 0

    async with AsyncSessionLocal() as db:
        for resource_data in RESOURCES:
            existing = await db.execute(
                select(ExternalResource).where(
                    ExternalResource.source_url == resource_data["source_url"]
                )
            )
            if existing.scalar_one_or_none() is not None:
                skipped += 1
                continue

            db.add(ExternalResource(**resource_data))
            created += 1

        await db.commit()

    print(f"created={created} skipped={skipped} total={len(RESOURCES)}")


if __name__ == "__main__":
    asyncio.run(seed_external_resources())
