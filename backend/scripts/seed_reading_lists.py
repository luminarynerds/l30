#!/usr/bin/env python3
"""
Seed Script: Patron Reading Lists for Indie Ebooks

Creates sample reading lists with different themes for testing.
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.models.indie_author import IndieEbook, EbookSubmissionStatus
from app.models.indie_reading_list import IndieReadingList, IndieReadingListItem


async def seed_reading_lists():
    """Create sample reading lists for patrons."""
    async with AsyncSessionLocal() as db:
        print("=== Seeding Patron Reading Lists ===\n")

        # Find a patron user
        patron_result = await db.execute(
            select(User).where(User.role == UserRole.PATRON).limit(1)
        )
        patron = patron_result.scalar_one_or_none()

        if not patron:
            print("❌ No patron user found. Creating a test patron...")
            patron = User(
                email="patron_reader@example.com",
                hashed_password="$2b$12$fake.hashed.password.for.testing",
                first_name="Jane",
                last_name="Reader",
                role=UserRole.PATRON,
                is_active=True,
                library_card="READER001"
            )
            db.add(patron)
            await db.commit()
            await db.refresh(patron)
            print(f"✅ Created patron: {patron.full_name} (ID: {patron.id})\n")
        else:
            print(f"✅ Found patron: {patron.full_name} (ID: {patron.id})\n")

        # Get approved ebooks
        ebooks_result = await db.execute(
            select(IndieEbook).where(
                IndieEbook.submission_status == EbookSubmissionStatus.approved
            ).limit(20)
        )
        ebooks = list(ebooks_result.scalars().all())

        if len(ebooks) < 5:
            print(f"⚠️  Only {len(ebooks)} approved ebooks found. Need at least 5 for meaningful lists.")
            print("   Run seed_indie_ebooks.py or add_sample_reviews.py first.\n")
            return

        print(f"✅ Found {len(ebooks)} approved ebooks\n")

        # Check if lists already exist
        existing_lists = await db.execute(
            select(IndieReadingList).where(
                IndieReadingList.user_id == patron.id
            )
        )
        if existing_lists.scalar_one_or_none():
            print("⚠️  Reading lists already exist for this patron. Skipping...\n")
            return

        # Reading List 1: "My TBR - Winter 2026"
        tbr_list = IndieReadingList(
            user_id=patron.id,
            name="My TBR - Winter 2026",
            description="Books I'm planning to read this winter. A mix of cozy mysteries and sci-fi adventures!",
            is_public=True
        )
        db.add(tbr_list)
        await db.flush()

        # Add 5-7 books to TBR
        for i, ebook in enumerate(ebooks[:7]):
            item = IndieReadingListItem(
                list_id=tbr_list.id,
                ebook_id=ebook.id,
                personal_note=f"Looks interesting! {['Can\'t wait to read this.', 'Heard great things about this.', 'Friend recommended this.', 'Love the cover art!', 'Perfect for a cozy evening.', 'Intrigued by the synopsis.', 'This author is fantastic!'][i % 7]}",
                display_order=i
            )
            db.add(item)

        print(f"✅ Created reading list: '{tbr_list.name}' (7 books, public)")

        # Reading List 2: "Favorites - 5 Stars"
        favorites_list = IndieReadingList(
            user_id=patron.id,
            name="Favorites - 5 Stars",
            description="The best indie books I've read. Absolute must-reads!",
            is_public=True
        )
        db.add(favorites_list)
        await db.flush()

        # Add 3-4 books to favorites
        for i, ebook in enumerate(ebooks[7:11]):
            notes = [
                "Absolutely loved this! One of my all-time favorites.",
                "Perfect pacing, great characters. Couldn't put it down!",
                "This book changed my perspective. Amazing read.",
                "Re-read this twice already. Brilliant!"
            ]
            item = IndieReadingListItem(
                list_id=favorites_list.id,
                ebook_id=ebook.id,
                personal_note=notes[i] if i < len(notes) else "Loved it!",
                display_order=i
            )
            db.add(item)

        print(f"✅ Created reading list: '{favorites_list.name}' (4 books, public)")

        # Reading List 3: "Private Collection" (private list)
        private_list = IndieReadingList(
            user_id=patron.id,
            name="Gift Ideas for Mom",
            description="Books to recommend to my mom based on her interests.",
            is_public=False
        )
        db.add(private_list)
        await db.flush()

        # Add 3 books to private list
        for i, ebook in enumerate(ebooks[11:14]):
            item = IndieReadingListItem(
                list_id=private_list.id,
                ebook_id=ebook.id,
                personal_note=f"Mom would love this because it's {['cozy', 'heartwarming', 'her favorite genre'][i]}.",
                display_order=i
            )
            db.add(item)

        print(f"✅ Created reading list: '{private_list.name}' (3 books, private)")

        await db.commit()

        print("\n=== Summary ===")
        print(f"Created 3 reading lists for patron '{patron.full_name}':")
        print(f"  1. '{tbr_list.name}' - 7 books (public)")
        print(f"  2. '{favorites_list.name}' - 4 books (public)")
        print(f"  3. '{private_list.name}' - 3 books (private)")
        print(f"\nTotal: 14 books added across all lists")
        print("\n✅ Reading lists seeded successfully!")


async def show_reading_lists():
    """Display created reading lists."""
    async with AsyncSessionLocal() as db:
        print("\n=== Current Reading Lists ===\n")

        result = await db.execute(
            select(IndieReadingList, User)
            .join(User, IndieReadingList.user_id == User.id)
            .order_by(IndieReadingList.created_at.desc())
        )
        rows = result.all()

        if not rows:
            print("No reading lists found.")
            return

        for reading_list, user in rows:
            visibility = "🌎 PUBLIC" if reading_list.is_public else "🔒 PRIVATE"
            print(f"{visibility} | {reading_list.name}")
            print(f"  Created by: {user.full_name}")
            print(f"  Description: {reading_list.description}")

            # Get items count
            items_result = await db.execute(
                select(IndieReadingListItem).where(
                    IndieReadingListItem.list_id == reading_list.id
                )
            )
            items = items_result.scalars().all()
            print(f"  Books: {len(items)}")
            print()


if __name__ == "__main__":
    print("Indie Ebook Reading Lists Seeder\n")

    # Run seeder
    asyncio.run(seed_reading_lists())

    # Show results
    asyncio.run(show_reading_lists())
