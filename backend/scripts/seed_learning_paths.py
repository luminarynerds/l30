#!/usr/bin/env python3
"""
Seed script for learning paths.
Creates curated learning paths that combine existing courses.
"""

import asyncio
import os
import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.models.learning import Course
from app.models.learning_path import LearningPath, PathCourse

DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql+asyncpg://lsc:lsc_dev_pwd@database:5432/lsc_library"
)

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


# Learning paths to seed
LEARNING_PATHS = [
    {
        "title": "New Patron Orientation",
        "description": "Get started with the Little Schitt Creek Library! This learning path introduces you to our services, teaches you how to navigate the library, and builds your digital literacy skills. Perfect for new library members or anyone wanting to make the most of their library experience.",
        "difficulty": "beginner",
        "estimated_hours": 2,
        "status": "published",
        "is_public": True,
        "tags": ["patron", "orientation", "beginner-friendly"],
        "enforce_prerequisites": False,
        "courses": [
            {
                "title": "Library Tour: Getting Started",
                "sort_order": 0,
                "is_required": True,
                "description": "Start here! Learn about library services, get your library card, and discover how to find and borrow materials.",
            },
            {
                "title": "Digital Literacy Basics",
                "sort_order": 1,
                "is_required": False,
                "description": "Build your computer and internet skills. Optional but recommended for those new to technology.",
            },
        ],
    },
    {
        "title": "Digital Skills Starter",
        "description": "Build foundational digital literacy skills. This self-paced learning path covers essential computer and internet skills, from understanding your computer to searching effectively online. Designed with neurodivergent-friendly pacing and clear instructions.",
        "difficulty": "beginner",
        "estimated_hours": 1,
        "status": "published",
        "is_public": True,
        "tags": ["digital-literacy", "technology", "beginner-friendly", "self-paced"],
        "enforce_prerequisites": False,
        "courses": [
            {
                "title": "Digital Literacy Basics",
                "sort_order": 0,
                "is_required": True,
                "description": "Learn essential computer and internet skills at your own pace.",
            },
        ],
    },
    {
        "title": "Staff Onboarding",
        "description": "Welcome to the Little Schitt Creek Library team! This learning path covers our library values, neurodivergent-friendly service practices, and essential skills for working at LSC. Complete all required courses within your first two weeks.",
        "difficulty": "beginner",
        "estimated_hours": 2,
        "status": "published",
        "is_public": False,
        "tags": ["staff", "onboarding", "training", "required"],
        "enforce_prerequisites": True,
        "courses": [
            {
                "title": "Library Essentials",
                "sort_order": 0,
                "is_required": True,
                "description": "Core training covering our values, neurodivergent-friendly service, and daily operations.",
            },
        ],
    },
]


async def seed_learning_paths():
    """Seed learning paths with associated courses."""
    print("=" * 70)
    print("Learning Paths Seeder")
    print("=" * 70)

    async with async_session() as db:
        # Get all existing courses
        result = await db.execute(select(Course))
        courses = {c.title: c for c in result.scalars().all()}

        if not courses:
            print("\nNo courses found in database.")
            print("Please run seed_comprehensive.py or seed_patron_courses.py first.")
            return

        print(f"\nFound {len(courses)} existing courses:")
        for title in courses:
            print(f"  - {title}")

        print("\nSeeding learning paths...\n")

        paths_created = 0
        paths_skipped = 0
        courses_linked = 0

        for path_data in LEARNING_PATHS:
            # Check if path already exists
            result = await db.execute(
                select(LearningPath).where(LearningPath.title == path_data["title"])
            )
            existing = result.scalar_one_or_none()

            if existing:
                print(f"Path '{path_data['title']}' already exists (id={existing.id}). Skipping.")
                paths_skipped += 1
                continue

            # Verify all required courses exist
            courses_for_path = path_data.pop("courses", [])
            missing_courses = [
                c["title"] for c in courses_for_path if c["title"] not in courses
            ]

            if missing_courses:
                print(f"Path '{path_data['title']}' requires missing courses: {missing_courses}")
                print("  Skipping this path.")
                paths_skipped += 1
                continue

            # Create the learning path
            learning_path = LearningPath(**path_data)
            db.add(learning_path)
            await db.flush()

            # Add courses to the path
            for course_data in courses_for_path:
                course_title = course_data.pop("title")
                course = courses[course_title]

                path_course = PathCourse(
                    learning_path_id=learning_path.id,
                    course_id=course.id,
                    **course_data,
                )
                db.add(path_course)
                courses_linked += 1

            await db.flush()
            paths_created += 1

            visibility = "public" if learning_path.is_public else "staff-only"
            print(f"Created: '{learning_path.title}' (id={learning_path.id})")
            print(f"  - Difficulty: {learning_path.difficulty}")
            print(f"  - Visibility: {visibility}")
            print(f"  - Courses: {len(courses_for_path)}")
            print()

        await db.commit()

        print("=" * 70)
        print("Summary:")
        print(f"  - Learning paths created: {paths_created}")
        print(f"  - Learning paths skipped: {paths_skipped}")
        print(f"  - Course links created: {courses_linked}")
        print("=" * 70)


async def main():
    try:
        await seed_learning_paths()
    except Exception as e:
        print(f"\nError: {e}")
        import traceback

        traceback.print_exc()
        raise


if __name__ == "__main__":
    asyncio.run(main())
