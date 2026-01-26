"""
Seed Indie Reading Lists

Creates sample reading lists with books for testing the patron-created reading lists system.
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path to import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.core.database import async_session_maker
from app.models.user import User
from app.models.indie_author import IndieAuthor, IndieEbook, EbookSubmissionStatus
from app.models.indie_reading_list import IndieReadingList, IndieReadingListItem


async def seed_reading_lists():
    """Create sample reading lists with books"""

    async with async_session_maker() as db:
        print("Starting to seed indie reading lists...")

        # Get some patrons (non-author users)
        result = await db.execute(
            select(User)
            .where(User.email.like('%patron%'))
            .limit(4)
        )
        patrons = result.scalars().all()

        if not patrons:
            print("No patron users found. Creating test patrons...")
            # Create some test patrons
            for i in range(1, 5):
                patron = User(
                    email=f"patron{i}@library.test",
                    first_name=f"Reader",
                    last_name=f"#{i}",
                    role="patron",
                    is_active=True
                )
                db.add(patron)
            await db.commit()

            # Re-fetch patrons
            result = await db.execute(
                select(User)
                .where(User.email.like('%patron%'))
                .limit(4)
            )
            patrons = result.scalars().all()

        print(f"Found {len(patrons)} patrons")

        # Get approved ebooks
        result = await db.execute(
            select(IndieEbook)
            .where(IndieEbook.submission_status == EbookSubmissionStatus.approved)
            .limit(20)
        )
        ebooks = result.scalars().all()

        if len(ebooks) < 5:
            print(f"Warning: Only {len(ebooks)} approved ebooks found. Need at least 5 for good test data.")
            if len(ebooks) == 0:
                print("No approved ebooks found. Please seed ebooks first.")
                return

        print(f"Found {len(ebooks)} approved ebooks")

        # Reading List 1: "My TBR Pile" by Patron 1
        if len(patrons) > 0:
            tbr_list = IndieReadingList(
                user_id=patrons[0].id,
                title="My TBR Pile",
                description="All the indie books I'm planning to read this year. So many good finds!",
                is_public=True,
                created_at=datetime.now(timezone.utc)
            )
            db.add(tbr_list)
            await db.flush()

            # Add 5 books to TBR
            for idx, ebook in enumerate(ebooks[:5]):
                notes_list = [
                    "Can't wait to dive into this one!",
                    "Recommended by a friend",
                    "The cover art is gorgeous",
                    "Author's other work was amazing",
                    "Perfect for my commute"
                ]
                item = IndieReadingListItem(
                    list_id=tbr_list.id,
                    ebook_id=ebook.id,
                    notes=notes_list[idx] if idx < len(notes_list) else None,
                    display_order=idx,
                    added_at=datetime.now(timezone.utc)
                )
                db.add(item)

            print(f"Created 'My TBR Pile' list with 5 books")

        # Reading List 2: "Comfort Reads" by Patron 2
        if len(patrons) > 1 and len(ebooks) >= 8:
            comfort_list = IndieReadingList(
                user_id=patrons[1].id,
                title="Comfort Reads",
                description="Books I return to again and again when I need a pick-me-up.",
                is_public=True,
                created_at=datetime.now(timezone.utc)
            )
            db.add(comfort_list)
            await db.flush()

            # Add 4 books
            for idx, ebook in enumerate(ebooks[3:7]):
                notes_list = [
                    "Always makes me smile",
                    "Read this 3 times already",
                    "Perfect rainy day book",
                    "The characters feel like old friends"
                ]
                item = IndieReadingListItem(
                    list_id=comfort_list.id,
                    ebook_id=ebook.id,
                    notes=notes_list[idx] if idx < len(notes_list) else None,
                    display_order=idx,
                    added_at=datetime.now(timezone.utc)
                )
                db.add(item)

            print(f"Created 'Comfort Reads' list with 4 books")

        # Reading List 3: "Mystery Marathon 2026" by Patron 3
        if len(patrons) > 2 and len(ebooks) >= 13:
            mystery_list = IndieReadingList(
                user_id=patrons[2].id,
                title="Mystery Marathon 2026",
                description="My reading challenge - solve 20 mysteries this year!",
                is_public=True,
                created_at=datetime.now(timezone.utc)
            )
            db.add(mystery_list)
            await db.flush()

            # Add 5 books
            for idx, ebook in enumerate(ebooks[8:13]):
                notes_list = [
                    "Book #1 - COMPLETED! ⭐⭐⭐⭐⭐",
                    "Book #2 - Currently reading",
                    "Book #3 - Up next",
                    "Heard great things about this one",
                    "Classic whodunit style"
                ]
                item = IndieReadingListItem(
                    list_id=mystery_list.id,
                    ebook_id=ebook.id,
                    notes=notes_list[idx] if idx < len(notes_list) else None,
                    display_order=idx,
                    added_at=datetime.now(timezone.utc)
                )
                db.add(item)

            print(f"Created 'Mystery Marathon 2026' list with 5 books")

        # Reading List 4: "Books That Made Me Cry" by Patron 4 (Private)
        if len(patrons) > 3 and len(ebooks) >= 17:
            cry_list = IndieReadingList(
                user_id=patrons[3].id,
                title="Books That Made Me Cry",
                description="Emotional powerhouses. Keep tissues nearby.",
                is_public=False,  # Private list
                created_at=datetime.now(timezone.utc)
            )
            db.add(cry_list)
            await db.flush()

            # Add 3 books
            for idx, ebook in enumerate(ebooks[14:17]):
                notes_list = [
                    "Sobbed through the last chapter",
                    "Beautiful and heartbreaking",
                    "Couldn't stop thinking about this for weeks"
                ]
                item = IndieReadingListItem(
                    list_id=cry_list.id,
                    ebook_id=ebook.id,
                    notes=notes_list[idx] if idx < len(notes_list) else None,
                    display_order=idx,
                    added_at=datetime.now(timezone.utc)
                )
                db.add(item)

            print(f"Created 'Books That Made Me Cry' list with 3 books (PRIVATE)")

        # Additional public list: "Hidden Gems"
        if len(patrons) > 0 and len(ebooks) >= 20:
            gems_list = IndieReadingList(
                user_id=patrons[0].id,
                title="Hidden Gems",
                description="Underrated indie books that deserve more attention!",
                is_public=True,
                created_at=datetime.now(timezone.utc)
            )
            db.add(gems_list)
            await db.flush()

            # Add 4 books
            for idx, ebook in enumerate(ebooks[16:20]):
                notes_list = [
                    "Only 50 borrows but it's fantastic!",
                    "Such an original premise",
                    "Why isn't everyone reading this?",
                    "Better than many bestsellers"
                ]
                item = IndieReadingListItem(
                    list_id=gems_list.id,
                    ebook_id=ebook.id,
                    notes=notes_list[idx] if idx < len(notes_list) else None,
                    display_order=idx,
                    added_at=datetime.now(timezone.utc)
                )
                db.add(item)

            print(f"Created 'Hidden Gems' list with 4 books")

        # Commit all changes
        await db.commit()

        print("\n✅ Successfully seeded indie reading lists!")
        print(f"   - Created up to 5 reading lists")
        print(f"   - 4 public lists, 1 private list")
        print(f"   - Added 3-5 books to each list with notes")


if __name__ == "__main__":
    print("=" * 70)
    print("Indie Reading Lists Seed Script")
    print("=" * 70)
    asyncio.run(seed_reading_lists())
