#!/usr/bin/env python3
"""
Seed script to mark sample indie ebooks as featured and staff picks.

Creates:
- 2-3 featured books with different display orders
- 3-4 staff pick books with realistic timestamps
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.indie_author import (
    IndieEbook, IndieAuthor,
    EbookSubmissionStatus
)
from app.models.user import User, UserRole


async def get_approved_ebooks(db: AsyncSession, limit: int = 10):
    """Get approved ebooks for featuring."""
    result = await db.execute(
        select(IndieEbook)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.approved,
            IndieEbook.lending_enabled == True
        )
        .order_by(IndieEbook.total_borrows.desc())
        .limit(limit)
    )
    return result.scalars().all()


async def seed_featured_books(db: AsyncSession):
    """Mark 2-3 books as featured with display orders."""
    print("\n=== Seeding Featured Books ===")

    ebooks = await get_approved_ebooks(db, limit=10)

    if len(ebooks) < 3:
        print(f"Warning: Only {len(ebooks)} approved books found. Need at least 3 for optimal seeding.")
        if not ebooks:
            print("No approved books found. Skipping featured books seeding.")
            return

    # Feature first 3 books (or fewer if not enough available)
    featured_count = min(3, len(ebooks))
    now = datetime.now(timezone.utc)

    for i in range(featured_count):
        ebook = ebooks[i]

        # Check if already featured
        if ebook.is_featured:
            print(f"  Book '{ebook.title}' is already featured. Skipping.")
            continue

        # Set featured status
        ebook.is_featured = True
        ebook.featured_at = now - timedelta(days=i * 2)  # Stagger featured dates
        ebook.featured_order = i  # 0, 1, 2 - lower numbers appear first

        # First book gets a time-limited feature (30 days from now)
        # Others are indefinite
        if i == 0:
            ebook.featured_until = now + timedelta(days=30)
            print(f"  ✓ Featured: '{ebook.title}' (order: {i}, expires in 30 days)")
        else:
            ebook.featured_until = None
            print(f"  ✓ Featured: '{ebook.title}' (order: {i}, indefinite)")

    await db.commit()
    print(f"\n{featured_count} books marked as featured.")


async def seed_staff_picks(db: AsyncSession):
    """Mark 3-4 books as staff picks."""
    print("\n=== Seeding Staff Picks ===")

    ebooks = await get_approved_ebooks(db, limit=10)

    if len(ebooks) < 4:
        print(f"Warning: Only {len(ebooks)} approved books found. Need at least 4 for optimal seeding.")
        if not ebooks:
            print("No approved books found. Skipping staff picks seeding.")
            return

    # Pick different books for staff picks (books 3-6, to avoid overlap with featured)
    staff_pick_indices = range(3, min(7, len(ebooks)))
    staff_pick_count = len(list(staff_pick_indices))
    now = datetime.now(timezone.utc)

    for idx, i in enumerate(staff_pick_indices):
        ebook = ebooks[i]

        # Check if already a staff pick
        if ebook.is_staff_pick:
            print(f"  Book '{ebook.title}' is already a staff pick. Skipping.")
            continue

        # Set staff pick status
        ebook.is_staff_pick = True
        # Stagger pick dates - most recent first in listing
        ebook.staff_pick_at = now - timedelta(days=idx * 7)  # 0, 7, 14, 21 days ago

        days_ago = idx * 7
        print(f"  ✓ Staff Pick: '{ebook.title}' (picked {days_ago} days ago)")

    await db.commit()
    print(f"\n{staff_pick_count} books marked as staff picks.")


async def show_summary(db: AsyncSession):
    """Show summary of featured books and staff picks."""
    print("\n=== Summary ===")

    # Count featured books
    featured_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(
            IndieEbook.is_featured == True,
            IndieEbook.submission_status == EbookSubmissionStatus.approved
        )
    )
    featured_count = featured_result.scalar() or 0

    # Count staff picks
    staff_pick_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(
            IndieEbook.is_staff_pick == True,
            IndieEbook.submission_status == EbookSubmissionStatus.approved
        )
    )
    staff_pick_count = staff_pick_result.scalar() or 0

    print(f"Total Featured Books: {featured_count}")
    print(f"Total Staff Picks: {staff_pick_count}")

    # Show featured books details
    if featured_count > 0:
        print("\nFeatured Books (ordered by display order):")
        featured_result = await db.execute(
            select(IndieEbook)
            .where(
                IndieEbook.is_featured == True,
                IndieEbook.submission_status == EbookSubmissionStatus.approved
            )
            .order_by(IndieEbook.featured_order.asc().nullslast())
        )
        featured_books = featured_result.scalars().all()

        for book in featured_books:
            expiry = f"expires {book.featured_until.date()}" if book.featured_until else "indefinite"
            print(f"  [{book.featured_order}] {book.title} ({expiry})")

    # Show staff picks details
    if staff_pick_count > 0:
        print("\nStaff Picks (most recent first):")
        staff_pick_result = await db.execute(
            select(IndieEbook)
            .where(
                IndieEbook.is_staff_pick == True,
                IndieEbook.submission_status == EbookSubmissionStatus.approved
            )
            .order_by(IndieEbook.staff_pick_at.desc())
        )
        staff_picks = staff_pick_result.scalars().all()

        for book in staff_picks:
            picked_date = book.staff_pick_at.date() if book.staff_pick_at else "unknown"
            print(f"  {book.title} (picked: {picked_date})")


async def main():
    """Main seeding function."""
    print("Starting featured books and staff picks seeding...")

    async with AsyncSessionLocal() as db:
        try:
            # Check if there are any approved books
            result = await db.execute(
                select(func.count(IndieEbook.id))
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.approved,
                    IndieEbook.lending_enabled == True
                )
            )
            total_approved = result.scalar() or 0

            if total_approved == 0:
                print("\nNo approved books found in database.")
                print("Please run a comprehensive seed script first (e.g., seed_comprehensive.py)")
                print("to create sample books before running this script.")
                return

            print(f"\nFound {total_approved} approved books in database.")

            # Seed featured books
            await seed_featured_books(db)

            # Seed staff picks
            await seed_staff_picks(db)

            # Show summary
            await show_summary(db)

            print("\n✓ Featured books and staff picks seeding completed successfully!")

        except Exception as e:
            print(f"\n✗ Error during seeding: {e}")
            import traceback
            traceback.print_exc()
            await db.rollback()
            sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
