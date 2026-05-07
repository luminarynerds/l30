#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Add sample book cover URLs to indie ebooks.
Uses picsum.photos and covers.openlibrary.org for realistic cover images.
"""
import asyncio
import sys
from pathlib import Path

# Add the parent directory to the path so we can import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, update
from app.core.database import AsyncSessionLocal
from app.models.indie_author import IndieEbook


# Genre-specific cover mappings using picsum.photos with seeds for consistency
# and covers.openlibrary.org for variety
GENRE_COVERS = {
    "mystery": [
        "https://picsum.photos/seed/mystery1/400/600",  # Darker, mysterious
        "https://covers.openlibrary.org/b/id/8735166-L.jpg",  # Mystery cover
        "https://picsum.photos/seed/mystery2/400/600",
        "https://covers.openlibrary.org/b/id/8234166-L.jpg",
    ],
    "science-fiction": [
        "https://picsum.photos/seed/scifi1/400/600",  # Futuristic
        "https://covers.openlibrary.org/b/id/8451891-L.jpg",  # Sci-fi cover
        "https://picsum.photos/seed/scifi2/400/600",
        "https://covers.openlibrary.org/b/id/8235729-L.jpg",
    ],
    "romance": [
        "https://picsum.photos/seed/romance1/400/600",  # Warm, inviting
        "https://covers.openlibrary.org/b/id/8452861-L.jpg",  # Romance cover
        "https://picsum.photos/seed/romance2/400/600",
        "https://covers.openlibrary.org/b/id/8235862-L.jpg",
    ],
    "historical-fiction": [
        "https://picsum.photos/seed/historical1/400/600",  # Period-appropriate
        "https://covers.openlibrary.org/b/id/8451890-L.jpg",  # Historical cover
        "https://picsum.photos/seed/historical2/400/600",
        "https://covers.openlibrary.org/b/id/8234879-L.jpg",
    ],
}


async def add_cover_urls():
    """Add cover URLs to indie ebooks based on their genre."""
    async with AsyncSessionLocal() as session:
        try:
            # Fetch all indie ebooks
            result = await session.execute(
                select(IndieEbook).order_by(IndieEbook.id)
            )
            ebooks = result.scalars().all()

            if not ebooks:
                print("No indie ebooks found in database.")
                return

            print(f"Found {len(ebooks)} indie ebooks to update...")
            print()

            # Update each ebook with a genre-appropriate cover
            genre_counters = {}
            updated_count = 0

            for ebook in ebooks:
                genre = ebook.genre or "mystery"  # Default to mystery if no genre

                # Get the cover list for this genre
                covers = GENRE_COVERS.get(genre, GENRE_COVERS["mystery"])

                # Track which cover index to use for this genre
                if genre not in genre_counters:
                    genre_counters[genre] = 0

                # Get the cover URL (cycle through available covers)
                cover_url = covers[genre_counters[genre] % len(covers)]
                genre_counters[genre] += 1

                # Update the ebook
                ebook.cover_url = cover_url
                updated_count += 1

                print(f"✓ Updated '{ebook.title}' ({genre})")
                print(f"  Cover: {cover_url}")
                print()

            # Commit all changes
            await session.commit()

            print(f"\n{'='*60}")
            print(f"Successfully updated {updated_count} ebooks with cover URLs!")
            print(f"{'='*60}\n")

            # Verify by querying a couple of ebooks
            print("Verification - Sample ebooks:")
            print("-" * 60)

            # Get first 2 ebooks to verify
            verify_result = await session.execute(
                select(IndieEbook).order_by(IndieEbook.id).limit(2)
            )
            verify_ebooks = verify_result.scalars().all()

            for ebook in verify_ebooks:
                print(f"\nTitle: {ebook.title}")
                print(f"Genre: {ebook.genre}")
                print(f"Cover URL: {ebook.cover_url}")
                print(f"Status: {ebook.submission_status}")

            print("\n" + "="*60)

        except Exception as e:
            await session.rollback()
            print(f"Error: {e}")
            raise


if __name__ == "__main__":
    asyncio.run(add_cover_urls())
