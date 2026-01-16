#!/usr/bin/env python3
"""
Import training courses from JSON export into the LSC Library database.

Usage:
    python import_training_courses.py [--file path/to/courses.json] [--dry-run]
"""

import asyncio
import json
import sys
from pathlib import Path
from typing import Dict, List, Any

# Add parent directory to path to import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings
from app.models.learning import Course, Module, Lesson, QuizQuestion
from app.schemas.learning import AccessLevel, LessonType

settings = get_settings()


class CourseImporter:
    """Import courses from JSON into the database."""

    def __init__(self, session: AsyncSession, dry_run: bool = False):
        self.session = session
        self.dry_run = dry_run
        self.stats = {
            "courses": 0,
            "modules": 0,
            "lessons": 0,
            "quiz_questions": 0,
            "errors": []
        }

    async def import_courses(self, courses_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Import all courses from the JSON data."""
        print(f"{'[DRY RUN] ' if self.dry_run else ''}Starting import of {len(courses_data)} courses...")

        for course_data in courses_data:
            try:
                await self._import_course(course_data)
            except Exception as e:
                error_msg = f"Failed to import course '{course_data.get('title', 'Unknown')}': {str(e)}"
                print(f"ERROR: {error_msg}")
                self.stats["errors"].append(error_msg)

        if not self.dry_run:
            await self.session.commit()
            print("\nCommitted all changes to database.")
        else:
            print("\n[DRY RUN] No changes committed to database.")

        return self.stats

    async def _import_course(self, course_data: Dict[str, Any]) -> None:
        """Import a single course with its modules and lessons."""
        print(f"\n{'  ' if self.dry_run else ''}Importing course: {course_data['title']}")

        # Create course
        course = Course(
            title=course_data["title"],
            description=course_data["description"],
            estimated_minutes=course_data["estimated_minutes"],
            difficulty=course_data["difficulty"],
            access_level=AccessLevel(course_data["access_level"]),
            is_published=True,  # Publish immediately
            xp_reward=course_data.get("xp_reward", 0)
        )

        self.session.add(course)
        await self.session.flush()  # Get the course ID
        self.stats["courses"] += 1
        print(f"  ✓ Created course (ID: {course.id})")

        # Import modules
        for module_idx, module_data in enumerate(course_data.get("modules", []), 1):
            await self._import_module(course, module_data, module_idx)

    async def _import_module(self, course: Course, module_data: Dict[str, Any], sort_order: int) -> None:
        """Import a module with its lessons."""
        print(f"    Importing module: {module_data['title']}")

        module = Module(
            course_id=course.id,
            title=module_data["title"],
            description=module_data["description"],
            sort_order=sort_order
        )

        self.session.add(module)
        await self.session.flush()  # Get the module ID
        self.stats["modules"] += 1
        print(f"      ✓ Created module (ID: {module.id})")

        # Import lessons
        for lesson_data in module_data.get("lessons", []):
            await self._import_lesson(module, lesson_data)

    async def _import_lesson(self, module: Module, lesson_data: Dict[str, Any]) -> None:
        """Import a lesson with its content and optional quiz questions."""
        lesson_title = lesson_data["title"]
        print(f"      Importing lesson: {lesson_title}")

        # Map lesson_type string to enum
        lesson_type_str = lesson_data.get("lesson_type", "article")
        try:
            lesson_type = LessonType(lesson_type_str)
        except ValueError:
            print(f"        WARNING: Unknown lesson type '{lesson_type_str}', defaulting to 'article'")
            lesson_type = LessonType.article

        # Create lesson content JSONB structure
        content = {
            "text": lesson_data.get("content", ""),
            "format": "markdown"
        }

        lesson = Lesson(
            module_id=module.id,
            title=lesson_title,
            lesson_type=lesson_type,
            content=content,
            estimated_minutes=lesson_data.get("estimated_minutes", 10),
            xp_reward=lesson_data.get("xp_reward", 10),
            sensory_notes=lesson_data.get("sensory_notes"),
            sort_order=lesson_data.get("sort_order", 1)
        )

        self.session.add(lesson)
        await self.session.flush()  # Get the lesson ID
        self.stats["lessons"] += 1
        print(f"        ✓ Created lesson (ID: {lesson.id}, {lesson.estimated_minutes}min, {lesson.xp_reward}xp)")

        # Import quiz questions if present
        quiz_questions = lesson_data.get("quiz_questions", [])
        if quiz_questions:
            await self._import_quiz_questions(lesson, quiz_questions)

    async def _import_quiz_questions(self, lesson: Lesson, questions_data: List[Dict[str, Any]]) -> None:
        """Import quiz questions for a lesson."""
        for question_data in questions_data:
            question = QuizQuestion(
                lesson_id=lesson.id,
                question_text=question_data["question_text"],
                question_type=question_data.get("question_type", "multiple_choice"),
                options=question_data["options"],  # JSONB field
                explanation=question_data.get("explanation"),
                sort_order=question_data.get("sort_order", 1)
            )

            self.session.add(question)
            self.stats["quiz_questions"] += 1

        if questions_data:
            print(f"          ✓ Created {len(questions_data)} quiz questions")


async def main():
    """Main entry point for the import script."""
    import argparse

    parser = argparse.ArgumentParser(description="Import training courses from JSON")
    parser.add_argument(
        "--file",
        type=str,
        default="/opt/lsc-library/atlas_training_courses_export.json",
        help="Path to the JSON file containing courses"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview import without making changes to database"
    )

    args = parser.parse_args()

    # Load JSON data
    json_path = Path(args.file)
    if not json_path.exists():
        print(f"ERROR: File not found: {json_path}")
        sys.exit(1)

    print(f"Loading courses from: {json_path}")
    with open(json_path, "r") as f:
        data = json.load(f)

    courses_data = data.get("courses", [])
    if not courses_data:
        print("ERROR: No courses found in JSON file")
        sys.exit(1)

    print(f"Found {len(courses_data)} courses in JSON file")

    # Create database session
    engine = create_async_engine(
        settings.database_url,
        echo=False,  # Set to True for SQL debugging
        future=True
    )

    async_session = sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False
    )

    # Import courses
    async with async_session() as session:
        importer = CourseImporter(session, dry_run=args.dry_run)
        stats = await importer.import_courses(courses_data)

    await engine.dispose()

    # Print summary
    print("\n" + "="*60)
    print("IMPORT SUMMARY")
    print("="*60)
    print(f"Courses imported:       {stats['courses']}")
    print(f"Modules imported:       {stats['modules']}")
    print(f"Lessons imported:       {stats['lessons']}")
    print(f"Quiz questions imported: {stats['quiz_questions']}")

    if stats["errors"]:
        print(f"\nErrors encountered:     {len(stats['errors'])}")
        for error in stats["errors"]:
            print(f"  - {error}")
        sys.exit(1)
    else:
        print("\n✓ Import completed successfully!")
        if args.dry_run:
            print("\n  This was a DRY RUN. No changes were made to the database.")
            print("  Run without --dry-run to actually import the data.")


if __name__ == "__main__":
    asyncio.run(main())
