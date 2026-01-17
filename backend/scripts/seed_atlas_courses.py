#!/usr/bin/env python3
"""
Import training courses from atlas_training_courses_export.json into the LSC learning system.
This seeds comprehensive staff training content from the Atlas LMS export.
"""

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, text
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:lsc_dev_pwd@database:5432/lsc_library")

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def import_atlas_courses():
    """Import courses from the Atlas export JSON file."""

    # Load the JSON export
    json_path = Path(__file__).parent.parent.parent / "atlas_training_courses_export.json"

    if not json_path.exists():
        print(f"❌ Export file not found: {json_path}")
        return

    with open(json_path, "r") as f:
        data = json.load(f)

    courses_data = data.get("courses", [])
    print(f"\n📖 Found {len(courses_data)} courses in Atlas export")

    courses_added = 0
    modules_added = 0
    lessons_added = 0

    async with async_session() as db:
        for course_data in courses_data:
            # Check if course already exists
            result = await db.execute(
                text("SELECT id FROM courses WHERE title = :title"),
                {"title": course_data["title"]}
            )
            existing = result.scalar_one_or_none()

            if existing:
                print(f"  ℹ️  Course '{course_data['title']}' already exists, skipping")
                continue

            # Create course
            await db.execute(text("""
                INSERT INTO courses (title, description, access_level, is_published, estimated_minutes, difficulty, sensory_warning, xp_reward)
                VALUES (:title, :description, :access_level, true, :estimated_minutes, :difficulty, :sensory_warning, :xp_reward)
            """), {
                "title": course_data["title"],
                "description": course_data.get("description", ""),
                "access_level": course_data.get("access_level", "staff"),
                "estimated_minutes": course_data.get("estimated_minutes", 60),
                "difficulty": course_data.get("difficulty", "beginner"),
                "sensory_warning": "This course contains text-based content. Self-paced - take breaks as needed.",
                "xp_reward": course_data.get("estimated_minutes", 60) * 2  # 2 XP per minute
            })

            # Get the course ID
            result = await db.execute(
                text("SELECT id FROM courses WHERE title = :title"),
                {"title": course_data["title"]}
            )
            course_id = result.scalar()
            courses_added += 1

            # Create modules
            for mod_idx, module_data in enumerate(course_data.get("modules", []), 1):
                await db.execute(text("""
                    INSERT INTO modules (course_id, title, description, sort_order)
                    VALUES (:course_id, :title, :description, :sort_order)
                """), {
                    "course_id": course_id,
                    "title": module_data["title"],
                    "description": module_data.get("description", ""),
                    "sort_order": mod_idx
                })

                # Get module ID
                result = await db.execute(
                    text("SELECT id FROM modules WHERE course_id = :cid AND sort_order = :so"),
                    {"cid": course_id, "so": mod_idx}
                )
                module_id = result.scalar()
                modules_added += 1

                # Create lessons
                for lesson_data in module_data.get("lessons", []):
                    content_json = json.dumps({"markdown": lesson_data.get("content", "")})

                    await db.execute(text("""
                        INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order)
                        VALUES (:module_id, :title, :lesson_type, :content::jsonb, :estimated_minutes, :sensory_notes, :xp_reward, :sort_order)
                    """), {
                        "module_id": module_id,
                        "title": lesson_data["title"],
                        "lesson_type": lesson_data.get("lesson_type", "article"),
                        "content": content_json,
                        "estimated_minutes": lesson_data.get("estimated_minutes", 10),
                        "sensory_notes": lesson_data.get("sensory_notes", ""),
                        "xp_reward": lesson_data.get("xp_reward", 10),
                        "sort_order": lesson_data.get("sort_order", 1)
                    })
                    lessons_added += 1

            print(f"  ✅ Added: {course_data['title']}")

        await db.commit()

    print(f"\n{'=' * 60}")
    print("✅ Atlas Import Complete!")
    print(f"{'=' * 60}")
    print(f"""
Summary:
  📚 {courses_added} courses added
  📁 {modules_added} modules added
  📝 {lessons_added} lessons added

Staff can now access these courses through /learn or /staff/training
    """)


async def main():
    print("=" * 60)
    print("🔄 Atlas Training Courses Import")
    print("=" * 60)

    try:
        await import_atlas_courses()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        raise


if __name__ == "__main__":
    asyncio.run(main())
