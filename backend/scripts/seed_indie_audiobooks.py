#!/usr/bin/env python3
"""
Seed indie audiobooks with sample data.
Must be run AFTER seed_indie_content.py to use existing authors.
"""
import asyncio
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

try:
    from app.models.indie_audiobooks import (
        IndieAudiobook, IndieAudiobookBorrow,
        AudiobookFormat, AudiobookSubmissionStatus, AudiobookBorrowStatus
    )
except ImportError:
    print("⏭️  Indie audiobooks module not available, skipping")
    sys.exit(0)
from app.models.indie_author import IndieAuthor
from app.models.user import User
from app.core.config import get_settings

settings = get_settings()

# Sample audiobooks matching existing authors from seed_indie_content.py
AUDIOBOOKS = [
    {
        "author_pen_name": "Margaret Hayes",
        "title": "Voices of Schitt Creek: An Oral History",
        "narrator": "Margaret Hayes (self-narrated)",
        "description": "Listen to the stories that shaped our town, narrated by the author herself. Features interviews with longtime residents and archival recordings from the town's 175th anniversary celebration.",
        "genre": "Local History",
        "duration_seconds": 18000,  # 5 hours
        "bitrate": 128,
        "sample_rate": 44100,
        "channels": 2,
        "file_format": "mp3",
        "content_rating": "g",
        "total_copies": 3,
        "borrow_duration_days": 21,
        "total_borrows": 52,
        "average_rating": 4.8,
        "rating_count": 18,
    },
    {
        "author_pen_name": "J.R. Thompson",
        "title": "Murder at the Maple Syrup Festival (Audiobook)",
        "narrator": "David Chen",
        "description": "When the town's annual festival turns deadly, retired librarian Detective Frank Walsh must navigate small-town secrets to find the killer. Narrated with suspenseful pacing by award-winning voice actor David Chen.",
        "genre": "Mystery",
        "duration_seconds": 32400,  # 9 hours
        "bitrate": 64,
        "sample_rate": 44100,
        "channels": 1,
        "file_format": "m4b",
        "content_rating": "pg13",
        "content_warnings": ["Violence", "Death"],
        "total_copies": 5,
        "borrow_duration_days": 21,
        "total_borrows": 127,
        "average_rating": 4.6,
        "rating_count": 43,
    },
    {
        "author_pen_name": "J.R. Thompson",
        "title": "The Case of the Missing Manuscripts (Unabridged)",
        "narrator": "David Chen",
        "description": "Detective Walsh returns in this thrilling sequel! When rare books start disappearing from the library, he must solve the case before the collection is lost forever. The second book in the Schitt Creek Mysteries series.",
        "genre": "Mystery",
        "duration_seconds": 28800,  # 8 hours
        "bitrate": 64,
        "sample_rate": 44100,
        "channels": 1,
        "file_format": "m4b",
        "content_rating": "pg13",
        "content_warnings": ["Mild language"],
        "total_copies": 4,
        "borrow_duration_days": 21,
        "total_borrows": 68,
        "average_rating": 4.5,
        "rating_count": 22,
    },
    {
        "author_pen_name": "Sarah Chen",
        "title": "Colony 7: First Winter (Dramatized Audio)",
        "narrator": "Full Cast Production",
        "description": "A full-cast dramatization of the hit sci-fi thriller. When humanity's first colony ship reaches a distant world, they discover they're not alone. Features sound effects and original music.",
        "genre": "Science Fiction",
        "duration_seconds": 25200,  # 7 hours
        "bitrate": 128,
        "sample_rate": 48000,
        "channels": 2,
        "file_format": "mp3",
        "content_rating": "r",
        "content_warnings": ["Violence", "Strong language", "Disturbing imagery"],
        "total_copies": 3,
        "borrow_duration_days": 21,
        "total_borrows": 89,
        "average_rating": 4.9,
        "rating_count": 37,
    },
    {
        "author_pen_name": "Robert 'Bob' Martinez",
        "title": "Seasons of the Soil: Poems from the Farm",
        "narrator": "Robert Martinez (self-narrated)",
        "description": "The poet reads his own work, capturing the rhythms of farm life and the changing seasons. Simple, honest, and deeply moving.",
        "genre": "Poetry",
        "duration_seconds": 3600,  # 1 hour
        "bitrate": 128,
        "sample_rate": 44100,
        "channels": 2,
        "file_format": "aac",
        "content_rating": "g",
        "total_copies": 2,
        "borrow_duration_days": 14,
        "total_borrows": 34,
        "average_rating": 4.3,
        "rating_count": 12,
    },
    {
        "author_pen_name": "Emily Rose",
        "title": "Love at the Cozy Corner",
        "narrator": "Jennifer Martinez",
        "description": "A heartwarming romance set in a small-town café. When Emma's first love walks back into her life after ten years, can they find their way back to each other? Narrated with warmth and charm by Jennifer Martinez.",
        "genre": "Romance",
        "duration_seconds": 21600,  # 6 hours
        "bitrate": 96,
        "sample_rate": 44100,
        "channels": 2,
        "file_format": "mp3",
        "content_rating": "pg",
        "total_copies": 4,
        "borrow_duration_days": 21,
        "total_borrows": 156,
        "average_rating": 4.7,
        "rating_count": 64,
    },
]


async def seed_audiobooks():
    """Seed indie audiobooks."""
    import os
    import asyncpg

    # Use environment variables like migrate script does
    db_password = os.environ.get('DB_PASSWORD')
    if not db_password:
        print("ERROR: DB_PASSWORD environment variable is required")
        print("Usage: DB_PASSWORD=<password> python seed_indie_audiobooks.py")
        sys.exit(1)

    conn = await asyncpg.connect(
        host=os.environ.get('DB_HOST', 'localhost'),
        port=int(os.environ.get('DB_PORT', '5432')),
        user=os.environ.get('DB_USER', 'lsc'),
        password=db_password,
        database=os.environ.get('DB_NAME', 'lsc_library')
    )

    try:
        print("🌱 Seeding indie audiobooks...")

        # Get all authors
        authors_rows = await conn.fetch("SELECT id, pen_name FROM indie_authors")
        authors = {row['pen_name']: row['id'] for row in authors_rows}

        if not authors:
            print("❌ ERROR: No indie authors found. Run seed_indie_content.py first!")
            return

        created_count = 0

        for ab_data in AUDIOBOOKS:
            author_id = authors.get(ab_data["author_pen_name"])
            if not author_id:
                print(f"⚠️  Warning: Author '{ab_data['author_pen_name']}' not found, skipping...")
                continue

            # Check if audiobook already exists
            existing = await conn.fetchval(
                "SELECT id FROM indie_audiobooks WHERE title = $1 AND author_id = $2",
                ab_data["title"], author_id
            )

            if existing:
                print(f"✓ Audiobook '{ab_data['title']}' already exists, skipping...")
                continue

            # Prepare content warnings
            import json
            content_warnings_json = json.dumps(ab_data.get("content_warnings", []))

            # Calculate approved_at (30 days ago)
            approved_at = datetime.now(timezone.utc) - timedelta(days=30)

            # Create audiobook using raw SQL
            await conn.execute("""
                INSERT INTO indie_audiobooks (
                    author_id, title, narrator, description, genre,
                    duration_seconds, bitrate, sample_rate, file_format,
                    content_rating, content_warnings, submission_status,
                    approved_at, total_copies, borrow_duration_days,
                    total_borrows, current_borrows, average_rating,
                    rating_count, language, lending_enabled
                ) VALUES (
                    $1, $2, $3, $4, $5,
                    $6, $7, $8, $9,
                    $10, $11, $12,
                    $13, $14, $15,
                    $16, $17, $18,
                    $19, $20, $21
                )
            """,
                author_id, ab_data["title"], ab_data["narrator"],
                ab_data["description"], ab_data["genre"],
                ab_data["duration_seconds"], ab_data["bitrate"],
                ab_data["sample_rate"], ab_data["file_format"],
                ab_data["content_rating"], content_warnings_json,
                "approved",
                approved_at, ab_data["total_copies"],
                ab_data["borrow_duration_days"],
                ab_data["total_borrows"], 0,
                ab_data.get("average_rating"),
                ab_data.get("rating_count", 0), "en", True
            )

            created_count += 1
            print(f"✓ Created audiobook: {ab_data['title']} by {ab_data['author_pen_name']}")

        print(f"\n✅ Successfully seeded {created_count} audiobooks!\n")

    finally:
        await conn.close()


async def main():
    await seed_audiobooks()


if __name__ == "__main__":
    asyncio.run(main())
