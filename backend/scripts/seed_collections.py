#!/usr/bin/env python3
"""
Seed script to create sample curated collections for indie ebooks.

Creates collections like:
- BookTok Favorites
- New Indie Releases
- Hidden Gems
- Summer Reading 2026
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
    IndieEbook, IndieAuthor, Collection, CollectionItem,
    EbookSubmissionStatus
)
from app.models.user import User, UserRole


async def get_staff_user(db: AsyncSession) -> User:
    """Get or create a staff user for collection creation."""
    result = await db.execute(
        select(User).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN]))
    )
    staff_user = result.scalars().first()

    if not staff_user:
        # Create a system admin user for seeding
        staff_user = User(
            email="system@librarysmartcircle.org",
            name="System Admin",
            role=UserRole.ADMIN,
            hashed_password="seeded_user_no_login",
            is_active=True
        )
        db.add(staff_user)
        await db.commit()
        await db.refresh(staff_user)

    return staff_user


async def get_approved_ebooks(db: AsyncSession):
    """Get all approved ebooks with their authors."""
    result = await db.execute(
        select(IndieEbook)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.approved,
            IndieEbook.lending_enabled == True
        )
        .order_by(IndieEbook.approved_at.desc())
    )
    return result.scalars().all()


async def create_booktok_favorites(db: AsyncSession, staff_user: User, ebooks: list):
    """Create BookTok Favorites collection - highly rated books."""
    print("Creating 'BookTok Favorites' collection...")

    # Get books with high ratings
    highly_rated = [e for e in ebooks if e.average_rating and e.average_rating >= 4.0][:4]

    if not highly_rated:
        print("  Not enough highly rated books, using first 4 approved books")
        highly_rated = ebooks[:4]

    if not highly_rated:
        print("  No approved books found, skipping collection")
        return None

    collection = Collection(
        name="BookTok Favorites",
        description="Trending books loved by the BookTok community! These indie gems have captured the hearts of readers across social media with their compelling stories and unforgettable characters.",
        slug="booktok-favorites",
        collection_type="curated",
        is_public=True,
        created_by_id=staff_user.id,
        display_order=1
    )

    db.add(collection)
    await db.commit()
    await db.refresh(collection)

    # Add books to collection
    for idx, ebook in enumerate(highly_rated):
        item = CollectionItem(
            collection_id=collection.id,
            ebook_id=ebook.id,
            display_order=idx,
            curator_note="Reader favorite with exceptional ratings!"
        )
        db.add(item)

    await db.commit()
    print(f"  Added {len(highly_rated)} books to BookTok Favorites")
    return collection


async def create_new_releases(db: AsyncSession, staff_user: User, ebooks: list):
    """Create New Indie Releases collection - recently approved books."""
    print("Creating 'New Indie Releases' collection...")

    # Get most recently approved books
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    recent_books = [
        e for e in ebooks
        if e.approved_at and e.approved_at >= thirty_days_ago
    ][:5]

    if not recent_books:
        print("  No recent books, using 5 most recent approved books")
        recent_books = ebooks[:5]

    if not recent_books:
        print("  No approved books found, skipping collection")
        return None

    collection = Collection(
        name="New Indie Releases",
        description="Fresh voices and new stories! Discover the latest approved indie titles that have just joined our collection. Be among the first to explore these exciting new reads.",
        slug="new-indie-releases",
        collection_type="auto",
        is_public=True,
        created_by_id=staff_user.id,
        display_order=2
    )

    db.add(collection)
    await db.commit()
    await db.refresh(collection)

    # Add books to collection
    for idx, ebook in enumerate(recent_books):
        item = CollectionItem(
            collection_id=collection.id,
            ebook_id=ebook.id,
            display_order=idx,
            curator_note=f"Added {ebook.approved_at.strftime('%B %Y')}"
        )
        db.add(item)

    await db.commit()
    print(f"  Added {len(recent_books)} books to New Indie Releases")
    return collection


async def create_hidden_gems(db: AsyncSession, staff_user: User, ebooks: list):
    """Create Hidden Gems collection - lower borrow count but high ratings."""
    print("Creating 'Hidden Gems' collection...")

    # Get books with low borrows but good ratings
    hidden_gems = [
        e for e in ebooks
        if e.total_borrows < 50 and e.average_rating and e.average_rating >= 3.8
    ][:4]

    if not hidden_gems:
        print("  Not enough books matching criteria, using books with lowest borrow counts")
        hidden_gems = sorted(ebooks, key=lambda x: x.total_borrows)[:4]

    if not hidden_gems:
        print("  No approved books found, skipping collection")
        return None

    collection = Collection(
        name="Hidden Gems",
        description="Underrated treasures waiting to be discovered! These indie books may have flown under the radar, but they're packed with quality storytelling and deserve your attention.",
        slug="hidden-gems",
        collection_type="curated",
        is_public=True,
        created_by_id=staff_user.id,
        display_order=3
    )

    db.add(collection)
    await db.commit()
    await db.refresh(collection)

    # Add books to collection
    for idx, ebook in enumerate(hidden_gems):
        item = CollectionItem(
            collection_id=collection.id,
            ebook_id=ebook.id,
            display_order=idx,
            curator_note="Don't let this gem pass you by!"
        )
        db.add(item)

    await db.commit()
    print(f"  Added {len(hidden_gems)} books to Hidden Gems")
    return collection


async def create_summer_reading(db: AsyncSession, staff_user: User, ebooks: list):
    """Create Summer Reading 2026 collection - diverse mix of genres."""
    print("Creating 'Summer Reading 2026' collection...")

    # Get a diverse mix of genres
    genres = {}
    for ebook in ebooks:
        genre = ebook.genre or "General"
        if genre not in genres:
            genres[genre] = []
        genres[genre].append(ebook)

    # Pick one from each genre, up to 6 books
    summer_books = []
    for genre_list in genres.values():
        if len(summer_books) >= 6:
            break
        summer_books.append(genre_list[0])

    if not summer_books:
        print("  No approved books found, skipping collection")
        return None

    collection = Collection(
        name="Summer Reading 2026",
        description="Your perfect summer reading list! A handpicked selection of indie books across multiple genres to keep you entertained all season long. From beach reads to thought-provoking novels, we've got something for everyone.",
        slug="summer-reading-2026",
        collection_type="seasonal",
        is_public=True,
        created_by_id=staff_user.id,
        display_order=4
    )

    db.add(collection)
    await db.commit()
    await db.refresh(collection)

    # Add books to collection
    for idx, ebook in enumerate(summer_books):
        genre_note = f"Perfect {ebook.genre or 'summer'} read!"
        item = CollectionItem(
            collection_id=collection.id,
            ebook_id=ebook.id,
            display_order=idx,
            curator_note=genre_note
        )
        db.add(item)

    await db.commit()
    print(f"  Added {len(summer_books)} books to Summer Reading 2026")
    return collection


async def seed_collections():
    """Main function to seed all collections."""
    print("Starting collection seeding...")

    async with AsyncSessionLocal() as db:
        # Get staff user
        staff_user = await get_staff_user(db)
        print(f"Using staff user: {staff_user.name} ({staff_user.email})")

        # Get approved ebooks
        ebooks = await get_approved_ebooks(db)
        print(f"Found {len(ebooks)} approved ebooks")

        if not ebooks:
            print("No approved ebooks found. Please ensure you have approved ebooks before seeding collections.")
            return

        # Check if collections already exist
        result = await db.execute(select(func.count(Collection.id)))
        existing_count = result.scalar()

        if existing_count > 0:
            print(f"\nFound {existing_count} existing collections.")
            response = input("Do you want to skip seeding? (y/n): ")
            if response.lower() == 'y':
                print("Skipping collection seeding.")
                return

        # Create collections
        print("\nCreating collections...\n")

        collections_created = []

        collection = await create_booktok_favorites(db, staff_user, ebooks)
        if collection:
            collections_created.append(collection)

        collection = await create_new_releases(db, staff_user, ebooks)
        if collection:
            collections_created.append(collection)

        collection = await create_hidden_gems(db, staff_user, ebooks)
        if collection:
            collections_created.append(collection)

        collection = await create_summer_reading(db, staff_user, ebooks)
        if collection:
            collections_created.append(collection)

        print(f"\n✓ Successfully created {len(collections_created)} collections!")
        print("\nCollections created:")
        for coll in collections_created:
            print(f"  - {coll.name} ({coll.slug})")


if __name__ == "__main__":
    asyncio.run(seed_collections())
