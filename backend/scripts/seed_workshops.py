#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Quick script to seed makerspace workshops.
"""
import asyncio
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.makerspace import MakerspaceWorkshop, WorkshopStatus, WorkshopLevel


async def seed_workshops():
    """Create sample workshops."""
    async with AsyncSessionLocal() as db:
        # Check if workshops already exist
        result = await db.execute(select(MakerspaceWorkshop))
        existing = result.scalars().all()

        if existing:
            print(f"✓ {len(existing)} workshops already exist, skipping seed")
            return

        print("Seeding makerspace workshops...")

        now = datetime.now(timezone.utc)

        workshops = [
            {
                "title": "3D Printer Basics",
                "description": "Learn the fundamentals of 3D printing including model preparation, printer operation, and finishing techniques.",
                "short_description": "Introduction to 3D printing fundamentals",
                "start_time": now + timedelta(days=3, hours=10),
                "end_time": now + timedelta(days=3, hours=12),
                "duration_minutes": 120,
                "is_certification_training": True,
                "certification_type_id": 1,
                "max_participants": 8,
                "min_participants": 2,
                "skill_level": WorkshopLevel.beginner,
                "status": WorkshopStatus.published,
                "instructor_id": 8,
                "location": "Makerspace - Building A",
                "is_virtual": False,
            },
            {
                "title": "Laser Cutter Safety & Operation",
                "description": "Comprehensive training on laser cutter safety, material selection, and creating your first projects.",
                "short_description": "Laser cutter certification training",
                "start_time": now + timedelta(days=5, hours=14),
                "end_time": now + timedelta(days=5, hours=16),
                "duration_minutes": 120,
                "is_certification_training": True,
                "certification_type_id": 2,
                "max_participants": 6,
                "min_participants": 2,
                "skill_level": WorkshopLevel.beginner,
                "status": WorkshopStatus.published,
                "instructor_id": 9,
                "location": "Makerspace - Building A",
                "is_virtual": False,
            },
            {
                "title": "Advanced 3D Printing Projects",
                "description": "Build on your 3D printing skills with advanced techniques, multi-part assemblies, and professional finishing.",
                "short_description": "Advanced techniques for experienced makers",
                "start_time": now + timedelta(days=7, hours=11),
                "end_time": now + timedelta(days=7, hours=13),
                "duration_minutes": 120,
                "is_certification_training": False,
                "max_participants": 8,
                "min_participants": 3,
                "skill_level": WorkshopLevel.intermediate,
                "status": WorkshopStatus.published,
                "instructor_id": 8,
                "location": "Makerspace - Building A",
                "is_virtual": False,
            },
            {
                "title": "Electronics & Soldering",
                "description": "Learn to solder and work with basic electronics. We'll build simple circuits and LED projects.",
                "short_description": "Introduction to electronics and soldering",
                "start_time": now + timedelta(days=10, hours=15),
                "end_time": now + timedelta(days=10, hours=16, minutes=30),
                "duration_minutes": 90,
                "is_certification_training": False,
                "max_participants": 10,
                "min_participants": 3,
                "skill_level": WorkshopLevel.beginner,
                "status": WorkshopStatus.published,
                "instructor_id": 9,
                "location": "Makerspace - Electronics Lab",
                "is_virtual": False,
            },
            {
                "title": "CNC Basics Workshop",
                "description": "Introduction to CNC routers and computer-controlled machining. Learn design principles and operations.",
                "short_description": "Beginner-friendly CNC router training",
                "start_time": now + timedelta(days=12, hours=13),
                "end_time": now + timedelta(days=12, hours=15),
                "duration_minutes": 120,
                "is_certification_training": True,
                "certification_type_id": 3,
                "max_participants": 5,
                "min_participants": 2,
                "skill_level": WorkshopLevel.intermediate,
                "status": WorkshopStatus.published,
                "instructor_id": 8,
                "location": "Makerspace - Building B",
                "is_virtual": False,
            },
            {
                "title": "Virtual Workshop: Design Thinking for Makers",
                "description": "Online workshop exploring design thinking principles for your makerspace projects.",
                "short_description": "Design thinking for DIY projects",
                "start_time": now + timedelta(days=14, hours=18),
                "end_time": now + timedelta(days=14, hours=19, minutes=30),
                "duration_minutes": 90,
                "is_certification_training": False,
                "max_participants": 30,
                "min_participants": 5,
                "skill_level": WorkshopLevel.beginner,
                "status": WorkshopStatus.published,
                "instructor_id": 9,
                "is_virtual": True,
                "virtual_meeting_url": "https://meet.library.local/design-thinking",
            },
        ]

        created = 0
        for workshop_data in workshops:
            try:
                workshop = MakerspaceWorkshop(**workshop_data)
                db.add(workshop)
                await db.flush()
                print(f"✓ Created: {workshop_data['title']}")
                created += 1
            except Exception as e:
                print(f"✗ Failed to create {workshop_data['title']}: {e}")

        await db.commit()
        print(f"\n✓ Successfully created {created} workshops")


if __name__ == "__main__":
    asyncio.run(seed_workshops())
