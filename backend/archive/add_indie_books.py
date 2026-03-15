#!/usr/bin/env python3
"""
Add indie author books to the LSC database.

This script provides an interactive CLI interface to add indie author ebooks
to the library system. It supports:
- Adding single books interactively
- Batch adding books from a JSON file
- Creating new authors or using existing ones
- Validation of all inputs
"""
import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from app.models.user import User
from app.core.config import get_settings
from app.core.security import hash_password

settings = get_settings()

# Valid content ratings
VALID_RATINGS = ["g", "pg", "pg13", "r", "nc17", "e", "e10", "t", "m", "ao", "explicit", "clean", "unrated", "not_rated"]
VALID_GENRES = ["Fiction", "Mystery", "Romance", "Science Fiction", "Fantasy", "Non-Fiction",
                "Poetry", "Biography", "Local History", "Self-Help", "Children's", "Young Adult",
                "Horror", "Thriller", "Historical Fiction", "Other"]

def print_header():
    """Print script header"""
    print("\n" + "="*60)
    print("LSC Indie Author Book Management")
    print("="*60 + "\n")

def print_menu():
    """Print main menu options"""
    print("\nOptions:")
    print("  1. Add a single book interactively")
    print("  2. Batch add books from JSON file")
    print("  3. List authors in the system")
    print("  4. Exit")
    print()

def prompt_for_choice(prompt, valid_choices=None, default=None):
    """Get user input with optional validation"""
    while True:
        user_input = input(prompt).strip()
        if not user_input and default is not None:
            return default
        if valid_choices is None or user_input in valid_choices:
            return user_input
        print(f"  Invalid input. Please choose from: {', '.join(valid_choices)}")

async def get_or_create_author(session, email, pen_name, full_name, bio):
    """Get existing author or create new one"""
    # Check if user exists
    result = await session.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        # Create new user account
        name_parts = full_name.rsplit(" ", 1)
        first_name = name_parts[0] if len(name_parts) > 0 else ""
        last_name = name_parts[1] if len(name_parts) > 1 else ""

        user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password_hash=hash_password("demo123"),  # Demo password
            is_active=True,
            email_verified=True
        )
        session.add(user)
        await session.flush()
        print(f"    ✓ Created user account: {email}")
    else:
        print(f"    ✓ Using existing user: {email}")

    # Check if author profile exists
    result = await session.execute(select(IndieAuthor).where(IndieAuthor.user_id == user.id))
    author = result.scalar_one_or_none()

    if not author:
        # Create author profile
        author = IndieAuthor(
            user_id=user.id,
            pen_name=pen_name,
            bio=bio,
            verification_status=AuthorVerificationStatus.VERIFIED,
            verified_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
            agreement_accepted=True,
            agreement_accepted_at=datetime.now(timezone.utc)
        )
        session.add(author)
        await session.flush()
        print(f"    ✓ Created author profile: {pen_name}")
    else:
        print(f"    ✓ Using existing author: {pen_name}")

    return author

async def add_single_book(session):
    """Add a single book interactively"""
    print("\n--- Add Single Book ---\n")

    # Get author information
    print("Author Information:")
    email = prompt_for_choice("  Author email: ").lower()
    if not email or "@" not in email:
        print("  Invalid email address")
        return False

    pen_name = prompt_for_choice("  Author pen name (or nickname): ")
    if not pen_name:
        print("  Pen name is required")
        return False

    full_name = prompt_for_choice("  Author full name: ")
    if not full_name:
        full_name = pen_name

    bio = input("  Author bio (optional): ").strip()

    # Get or create author
    try:
        author = await get_or_create_author(session, email, pen_name, full_name, bio)
    except Exception as e:
        print(f"  Error creating author: {e}")
        return False

    # Get book information
    print("\nBook Information:")
    title = prompt_for_choice("  Book title: ")
    if not title:
        print("  Title is required")
        return False

    description = input("  Description: ").strip()

    # Genre selection
    print("\n  Available genres:")
    for i, genre in enumerate(VALID_GENRES, 1):
        print(f"    {i}. {genre}")
    genre_choice = prompt_for_choice("  Select genre (1-15): ", [str(i) for i in range(1, 16)], "15")
    genre = VALID_GENRES[int(genre_choice) - 1]

    # Content rating
    print("\n  Available ratings: G, PG, PG13, R, NC17, E, E10, T, M, AO, Explicit, Clean, Unrated, Not_Rated")
    rating = prompt_for_choice("  Content rating (default: G): ",
                              [r for r in VALID_RATINGS], "g").lower()

    # Book details
    try:
        total_copies = int(prompt_for_choice("  Total copies available (default: 1): ", default="1"))
        borrow_duration = int(prompt_for_choice("  Borrow duration in days (default: 14): ", default="14"))
    except ValueError:
        print("  Invalid number")
        return False

    content_warnings = input("  Content warnings (comma-separated, optional): ").strip()
    warnings_list = [w.strip() for w in content_warnings.split(",")] if content_warnings else []

    isbn = input("  ISBN (optional): ").strip()
    subjects = input("  Subjects/tags (comma-separated, optional): ").strip()
    subjects_list = [s.strip() for s in subjects.split(",")] if subjects else []

    # Create the ebook
    try:
        ebook = IndieEbook(
            author_id=author.id,
            title=title,
            description=description,
            genre=genre,
            content_rating=ContentRating(rating),
            total_copies=total_copies,
            borrow_duration_days=borrow_duration,
            content_warnings=warnings_list,
            subjects=subjects_list,
            isbn=isbn if isbn else None,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            approved_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
            total_borrows=0
        )
        session.add(ebook)
        await session.flush()
        print(f"\n  ✓ Created book: {title}")
        return True
    except Exception as e:
        print(f"  Error creating book: {e}")
        return False

async def add_books_from_json(session, file_path):
    """Add books from a JSON file"""
    print(f"\nLoading books from {file_path}...\n")

    try:
        with open(file_path, 'r') as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"  Error: File '{file_path}' not found")
        return 0
    except json.JSONDecodeError:
        print(f"  Error: Invalid JSON in file")
        return 0

    if not isinstance(data, list):
        print("  Error: JSON should contain an array of book objects")
        return 0

    added_count = 0
    for idx, book_data in enumerate(data, 1):
        try:
            # Validate required fields
            required_fields = ["title", "author_email", "author_pen_name", "description", "genre"]
            missing = [f for f in required_fields if not book_data.get(f)]
            if missing:
                print(f"  ⚠ Book {idx}: Missing required fields: {', '.join(missing)}")
                continue

            # Get or create author
            author = await get_or_create_author(
                session,
                book_data["author_email"].lower(),
                book_data["author_pen_name"],
                book_data.get("author_full_name", book_data["author_pen_name"]),
                book_data.get("author_bio", "")
            )

            # Check if book already exists
            result = await session.execute(
                select(IndieEbook).where(
                    IndieEbook.author_id == author.id,
                    IndieEbook.title == book_data["title"]
                )
            )
            if result.scalar_one_or_none():
                print(f"  ⚠ Book {idx}: '{book_data['title']}' already exists for this author")
                continue

            # Validate and normalize rating
            rating = book_data.get("content_rating", "g").lower()
            if rating not in VALID_RATINGS:
                print(f"  ⚠ Book {idx}: Invalid rating '{rating}', using 'g'")
                rating = "g"

            # Create ebook
            ebook = IndieEbook(
                author_id=author.id,
                title=book_data["title"],
                description=book_data.get("description", ""),
                genre=book_data.get("genre", "Other"),
                content_rating=ContentRating(rating),
                total_copies=book_data.get("total_copies", 1),
                borrow_duration_days=book_data.get("borrow_duration_days", 14),
                content_warnings=book_data.get("content_warnings", []),
                subjects=book_data.get("subjects", []),
                isbn=book_data.get("isbn", None),
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                approved_at=datetime.now(timezone.utc),
                created_at=datetime.now(timezone.utc),
                total_borrows=book_data.get("total_borrows", 0)
            )
            session.add(ebook)
            await session.flush()
            print(f"  ✓ Book {idx}: {book_data['title']}")
            added_count += 1

        except Exception as e:
            print(f"  ✗ Book {idx}: Error - {e}")
            continue

    return added_count

async def list_authors(session):
    """List all authors in the system"""
    result = await session.execute(select(IndieAuthor).order_by(IndieAuthor.pen_name))
    authors = result.scalars().all()

    if not authors:
        print("\n  No authors found in the system.")
        return

    print(f"\n--- Authors in System ({len(authors)} total) ---\n")
    for author in authors:
        print(f"  • {author.pen_name}")
        if author.bio:
            print(f"    Bio: {author.bio[:80]}...")
        # Get book count
        result = await session.execute(
            select(IndieEbook).where(IndieEbook.author_id == author.id)
        )
        books = result.scalars().all()
        print(f"    Books: {len(books)}")
        for book in books:
            print(f"      - {book.title}")
        print()

async def main():
    """Main application loop"""
    engine = create_async_engine(settings.database_url)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    print_header()

    try:
        while True:
            print_menu()
            choice = prompt_for_choice("Select option (1-4): ", ["1", "2", "3", "4"])

            async with async_session() as session:
                if choice == "1":
                    # Add single book
                    success = await add_single_book(session)
                    if success:
                        await session.commit()
                        print("\n  ✓ Book saved to database")
                    else:
                        await session.rollback()
                        print("\n  ✗ Book not saved")

                elif choice == "2":
                    # Batch add from JSON
                    file_path = prompt_for_choice("JSON file path: ")
                    if file_path:
                        added = await add_books_from_json(session, file_path)
                        if added > 0:
                            await session.commit()
                            print(f"\n  ✓ Successfully added {added} book(s) to database")
                        else:
                            await session.rollback()
                            print("\n  ✗ No books were added")

                elif choice == "3":
                    # List authors
                    await list_authors(session)

                elif choice == "4":
                    # Exit
                    print("\nGoodbye!")
                    break

    except KeyboardInterrupt:
        print("\n\nExiting...")
    except Exception as e:
        print(f"\nError: {e}")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
