#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Minimal catalog seeding for v0.1 backend.
Seeds basic book data into the catalog_items table.
"""
import asyncio
from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

# Database connection - use localhost for testing
DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5432/lsc_library"

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed_catalog():
    """Seed catalog with sample books"""
    async with AsyncSessionLocal() as session:
        # Check if catalog already has items
        result = await session.execute(text("SELECT COUNT(*) FROM catalog_items"))
        count = result.scalar()

        if count > 0:
            print(f"✓ Catalog already has {count} items, skipping seed")
            return

        print("Seeding catalog with sample books...")

        sample_books = [
            {
                "title": "The Great Gatsby",
                "author": "F. Scott Fitzgerald",
                "isbn": "9780743273565",
                "publisher": "Scribner",
                "publication_year": 1925,
                "item_type": "book",
                "status": "available",
                "location": "Main Library",
                "description": "A classic novel set in the Jazz Age."
            },
            {
                "title": "To Kill a Mockingbird",
                "author": "Harper Lee",
                "isbn": "9780061120084",
                "publisher": "J.B. Lippincott",
                "publication_year": 1960,
                "item_type": "book",
                "status": "available",
                "location": "Main Library",
                "description": "A gripping tale of race and injustice in the American South."
            },
            {
                "title": "1984",
                "author": "George Orwell",
                "isbn": "9780451524935",
                "publisher": "Signet Classics",
                "publication_year": 1949,
                "item_type": "book",
                "status": "available",
                "location": "Main Library",
                "description": "A dystopian social science fiction novel."
            },
            {
                "title": "Pride and Prejudice",
                "author": "Jane Austen",
                "isbn": "9780141439518",
                "publisher": "Penguin Classics",
                "publication_year": 1813,
                "item_type": "book",
                "status": "available",
                "location": "Main Library",
                "description": "A romantic novel of manners and marriage."
            },
            {
                "title": "The Catcher in the Rye",
                "author": "J.D. Salinger",
                "isbn": "9780316769174",
                "publisher": "Little, Brown and Company",
                "publication_year": 1951,
                "item_type": "book",
                "status": "available",
                "location": "Young Adult Section",
                "description": "The story of Holden Caulfield's experiences in New York."
            },
            {
                "title": "Brave New World",
                "author": "Aldous Huxley",
                "isbn": "9780060085254",
                "publisher": "Harper Perennial",
                "publication_year": 1932,
                "item_type": "book",
                "status": "checked_out",
                "location": "Main Library",
                "description": "A futuristic novel exploring society and individuality."
            },
            {
                "title": "The Hobbit",
                "author": "J.R.R. Tolkien",
                "isbn": "9780547928227",
                "publisher": "Houghton Mifflin Harcourt",
                "publication_year": 1937,
                "item_type": "book",
                "status": "available",
                "location": "Fantasy Section",
                "description": "An adventure fantasy novel about a hobbit's quest."
            },
            {
                "title": "Jane Eyre",
                "author": "Charlotte Brontë",
                "isbn": "9780141441146",
                "publisher": "Penguin Classics",
                "publication_year": 1847,
                "item_type": "book",
                "status": "available",
                "location": "Main Library",
                "description": "A gothic romance novel about a woman's independence."
            },
        ]

        now = datetime.now(timezone.utc).isoformat()

        for book in sample_books:
            insert_query = text("""
                INSERT INTO catalog_items
                (title, author, isbn, publisher, publication_year, item_type, status,
                 location, description, cataloging_status, created_at, updated_at)
                VALUES
                (:title, :author, :isbn, :publisher, :publication_year, :item_type,
                 :status, :location, :description, 'cataloged', :now, :now)
            """)

            await session.execute(
                insert_query,
                {
                    **book,
                    "now": now
                }
            )
            print(f"  ✓ Added: {book['title']}")

        await session.commit()
        print(f"\n✓ Successfully seeded {len(sample_books)} books into catalog")


async def main():
    """Main entry point"""
    try:
        await seed_catalog()
    except Exception as e:
        print(f"✗ Error seeding catalog: {e}")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
