#!/usr/bin/env python3
"""
Seed indie author content for reading lists and local authors feature.
Creates:
- 15 indie authors with verified status
- 45 indie ebooks across various genres
- Personal reading lists for patrons
- Public reading lists showcasing indie authors
"""
import asyncio
from datetime import datetime, timezone, timedelta
import random
import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

from app.core.database import engine
from app.core.config import get_settings
from app.models.user import User
from app.models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookBorrow,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating, BorrowStatus
)
from app.models.indie_reading_list import IndieReadingList, IndieReadingListItem

# Indie author data
INDIE_AUTHORS = [
    {
        "pen_name": "Sarah Chen",
        "bio": "Debut science fiction author exploring AI ethics and consciousness. Based in Portland.",
        "website_url": "https://sarahchenauthor.com",
        "goodreads_url": "https://goodreads.com/sarahchen",
        "profile_image_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Marcus Webb",
        "bio": "Thriller writer specializing in psychological mysteries and crime fiction.",
        "website_url": "https://marcuswebb.net",
        "amazon_author_url": "https://amazon.com/author/marcuswebb",
        "profile_image_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Elena Rodriguez",
        "bio": "Romance author writing contemporary and paranormal romance. LGBTQ+ advocate.",
        "website_url": "https://elenaromance.com",
        "goodreads_url": "https://goodreads.com/elenarod",
        "profile_image_url": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "James Park",
        "bio": "Young adult author writing fantasy and adventure for teens.",
        "website_url": "https://jamespark-ya.com",
        "profile_image_url": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Livia Santos",
        "bio": "Literary fiction and memoirs exploring immigration and identity.",
        "goodreads_url": "https://goodreads.com/liviasantos",
        "profile_image_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "David O'Brien",
        "bio": "Historical fiction specialist. Irish-American stories and family sagas.",
        "website_url": "https://davidobrien-author.com",
        "profile_image_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Priya Kapoor",
        "bio": "Science fiction and cyberpunk author. Tech industry background.",
        "website_url": "https://priyakapoor.io",
        "amazon_author_url": "https://amazon.com/author/priyakapoor",
        "profile_image_url": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Nicole Matthews",
        "bio": "Mystery and cozy mystery author. Cat lover and tea enthusiast.",
        "goodreads_url": "https://goodreads.com/nicolematthews",
        "profile_image_url": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Alex Turner",
        "bio": "Indie publishing advocate. Urban fantasy and paranormal romance.",
        "website_url": "https://alexturnerauthor.com",
        "profile_image_url": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Samantha Lee",
        "bio": "Contemporary fiction and women's fiction author.",
        "website_url": "https://samanthalee-writes.com",
        "goodreads_url": "https://goodreads.com/samanthalee",
        "profile_image_url": "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Robert Graham",
        "bio": "Thriller and action author. Former military background.",
        "amazon_author_url": "https://amazon.com/author/robertgraham",
        "profile_image_url": "https://images.unsplash.com/photo-1463453091185-61582044d556?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Monica Delgado",
        "bio": "Fantasy world-builder. Creating epic series for all ages.",
        "website_url": "https://monicadelgado.fantasy",
        "profile_image_url": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Thomas Wright",
        "bio": "Science fiction exploring future societies and technology.",
        "goodreads_url": "https://goodreads.com/thomaswright",
        "profile_image_url": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Jessica Liu",
        "bio": "Romance author focusing on diverse representation.",
        "website_url": "https://jessicaliu-romance.com",
        "profile_image_url": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop",
    },
    {
        "pen_name": "Christopher Hall",
        "bio": "Mystery and detective fiction. Keeps readers guessing.",
        "website_url": "https://christopherhall-mysteries.com",
        "profile_image_url": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop",
    }
]

# Genre-to-cover-image mapping (Unsplash)
GENRE_COVER_URLS = {
    "Science Fiction": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=300&h=450&fit=crop",
    "Cyberpunk": "https://images.unsplash.com/photo-1515378960530-7c0da6231fb1?w=300&h=450&fit=crop",
    "Thriller": "https://images.unsplash.com/photo-1509248961620-e50236a570a4?w=300&h=450&fit=crop",
    "Action": "https://images.unsplash.com/photo-1509248961620-e50236a570a4?w=300&h=450&fit=crop",
    "Romance": "https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=300&h=450&fit=crop",
    "Contemporary Romance": "https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=300&h=450&fit=crop",
    "Paranormal Romance": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&h=450&fit=crop",
    "Fantasy": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&h=450&fit=crop",
    "Urban Fantasy": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&h=450&fit=crop",
    "Historical Fiction": "https://images.unsplash.com/photo-1461360228754-6e81c478b882?w=300&h=450&fit=crop",
    "Literary Fiction": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop",
    "Mystery": "https://images.unsplash.com/photo-1587876931567-564ce588bfbd?w=300&h=450&fit=crop",
    "Cozy Mystery": "https://images.unsplash.com/photo-1587876931567-564ce588bfbd?w=300&h=450&fit=crop",
    "Women's Fiction": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop",
    "Contemporary Fiction": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop",
}
DEFAULT_COVER_URL = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop"

# Ebook titles by genre
EBOOK_TITLES = [
    # Sarah Chen (Sci-Fi)
    {"title": "The Consciousness Protocol", "genre": "Science Fiction", "author_idx": 0, "rating": 4.5},
    {"title": "Digital Ghosts", "genre": "Science Fiction", "author_idx": 0, "rating": 4.2},
    {"title": "Quantum Entanglement", "genre": "Science Fiction", "author_idx": 0, "rating": 4.7},

    # Marcus Webb (Thriller)
    {"title": "The Silent Patient", "genre": "Thriller", "author_idx": 1, "rating": 4.6},
    {"title": "Broken Mirrors", "genre": "Thriller", "author_idx": 1, "rating": 4.3},
    {"title": "The Perfect Alibi", "genre": "Thriller", "author_idx": 1, "rating": 4.4},

    # Elena Rodriguez (Romance)
    {"title": "Hearts Collide", "genre": "Romance", "author_idx": 2, "rating": 4.8},
    {"title": "Moonlit Promises", "genre": "Paranormal Romance", "author_idx": 2, "rating": 4.5},
    {"title": "Love in the City", "genre": "Contemporary Romance", "author_idx": 2, "rating": 4.3},

    # James Park (YA Fantasy)
    {"title": "The Last Guardian", "genre": "Fantasy", "author_idx": 3, "rating": 4.4},
    {"title": "Prophecy of Fire", "genre": "Fantasy", "author_idx": 3, "rating": 4.6},
    {"title": "Quest for Eldoria", "genre": "Fantasy", "author_idx": 3, "rating": 4.2},

    # Livia Santos (Literary Fiction)
    {"title": "The Bridge Between Worlds", "genre": "Literary Fiction", "author_idx": 4, "rating": 4.5},
    {"title": "Echoes of Home", "genre": "Literary Fiction", "author_idx": 4, "rating": 4.7},
    {"title": "Crossing Boundaries", "genre": "Literary Fiction", "author_idx": 4, "rating": 4.3},

    # David O'Brien (Historical)
    {"title": "Dublin Nights", "genre": "Historical Fiction", "author_idx": 5, "rating": 4.4},
    {"title": "The Emigrant's Tale", "genre": "Historical Fiction", "author_idx": 5, "rating": 4.5},
    {"title": "Rebellion and Romance", "genre": "Historical Fiction", "author_idx": 5, "rating": 4.2},

    # Priya Kapoor (Cyberpunk)
    {"title": "Neon City Rising", "genre": "Cyberpunk", "author_idx": 6, "rating": 4.6},
    {"title": "Digital Underground", "genre": "Science Fiction", "author_idx": 6, "rating": 4.4},
    {"title": "The Neural Network", "genre": "Science Fiction", "author_idx": 6, "rating": 4.5},

    # Nicole Matthews (Cozy Mystery)
    {"title": "Murder at the Tea House", "genre": "Mystery", "author_idx": 7, "rating": 4.3},
    {"title": "The Chocolate Conspiracy", "genre": "Cozy Mystery", "author_idx": 7, "rating": 4.5},
    {"title": "Cat Burglar's Secret", "genre": "Cozy Mystery", "author_idx": 7, "rating": 4.2},

    # Alex Turner (Urban Fantasy)
    {"title": "City of Shadows", "genre": "Urban Fantasy", "author_idx": 8, "rating": 4.4},
    {"title": "Supernatural Bonds", "genre": "Paranormal Romance", "author_idx": 8, "rating": 4.6},
    {"title": "Magic Unleashed", "genre": "Urban Fantasy", "author_idx": 8, "rating": 4.3},

    # Samantha Lee (Women's Fiction)
    {"title": "Second Chances", "genre": "Women's Fiction", "author_idx": 9, "rating": 4.5},
    {"title": "Finding Myself", "genre": "Contemporary Fiction", "author_idx": 9, "rating": 4.4},
    {"title": "The Fresh Start", "genre": "Women's Fiction", "author_idx": 9, "rating": 4.3},

    # Robert Graham (Action Thriller)
    {"title": "Operation Midnight", "genre": "Thriller", "author_idx": 10, "rating": 4.5},
    {"title": "The Last Mission", "genre": "Action", "author_idx": 10, "rating": 4.4},
    {"title": "Tactical Advantage", "genre": "Thriller", "author_idx": 10, "rating": 4.6},

    # Monica Delgado (Epic Fantasy)
    {"title": "The Realm of Dragons", "genre": "Fantasy", "author_idx": 11, "rating": 4.7},
    {"title": "Kingdoms at War", "genre": "Fantasy", "author_idx": 11, "rating": 4.5},
    {"title": "The Chosen One", "genre": "Fantasy", "author_idx": 11, "rating": 4.4},

    # Thomas Wright (Hard Sci-Fi)
    {"title": "Mars Rising", "genre": "Science Fiction", "author_idx": 12, "rating": 4.5},
    {"title": "The Future We Build", "genre": "Science Fiction", "author_idx": 12, "rating": 4.3},
    {"title": "Space Odyssey 2087", "genre": "Science Fiction", "author_idx": 12, "rating": 4.4},

    # Jessica Liu (Diverse Romance)
    {"title": "Love Against the Odds", "genre": "Romance", "author_idx": 13, "rating": 4.6},
    {"title": "Soulmate Search", "genre": "Contemporary Romance", "author_idx": 13, "rating": 4.4},
    {"title": "Rainbow's End", "genre": "Romance", "author_idx": 13, "rating": 4.5},

    # Christopher Hall (Detective)
    {"title": "The Missing Clue", "genre": "Mystery", "author_idx": 14, "rating": 4.5},
    {"title": "Detective's Dilemma", "genre": "Mystery", "author_idx": 14, "rating": 4.3},
    {"title": "Case Closed?", "genre": "Mystery", "author_idx": 14, "rating": 4.4},
]

# Reading list templates
PUBLIC_READING_LISTS = [
    {
        "title": "Indie Sci-Fi Masterpieces",
        "description": "Essential science fiction works from independent authors exploring future worlds and AI ethics.",
        "genres": ["Science Fiction", "Cyberpunk"]
    },
    {
        "title": "Mystery & Thriller Picks",
        "description": "Page-turning mysteries and thrillers that rival traditional publishing.",
        "genres": ["Thriller", "Mystery", "Action"]
    },
    {
        "title": "Indie Romance Collection",
        "description": "Diverse romance stories from indie authors featuring LGBTQ+ representation and unique love stories.",
        "genres": ["Romance", "Contemporary Romance", "Paranormal Romance"]
    },
    {
        "title": "Fantasy Worlds Worth Exploring",
        "description": "Epic fantasy series with rich world-building from indie fantasy authors.",
        "genres": ["Fantasy", "Urban Fantasy"]
    },
    {
        "title": "Literary Fiction from Indies",
        "description": "Thought-provoking literary fiction exploring identity, culture, and human connection.",
        "genres": ["Literary Fiction", "Historical Fiction"]
    },
]


async def seed_indie_content():
    """Seed indie authors, ebooks, and reading lists."""

    settings = get_settings()
    local_engine = create_async_engine(settings.database_url, echo=False)
    async_session = async_sessionmaker(local_engine, class_=AsyncSession, expire_on_commit=False)

    try:
        async with async_session() as db:
            print("🌱 Starting indie content seeding...")

            # Get available users (split between authors and patrons)
            result = await db.execute(select(User).limit(100))
            users = result.scalars().all()

            if len(users) < 20:
                print(f"❌ Need at least 20 users, found {len(users)}")
                return

            # Use 13 authors, remaining users are patrons
            num_authors = min(15, len(users) // 2)
            author_users = users[:num_authors]
            patron_users = users[num_authors:num_authors + max(5, len(users) - num_authors - 5)]

            # Create indie authors
            authors_to_create = INDIE_AUTHORS[:len(author_users)]
            print(f"👤 Creating {len(authors_to_create)} indie authors...")
            created_authors = []

            for i, author_data in enumerate(authors_to_create):
                author = IndieAuthor(
                    user_id=author_users[i].id,
                    pen_name=author_data["pen_name"],
                    bio=author_data.get("bio", ""),
                    website_url=author_data.get("website_url"),
                    goodreads_url=author_data.get("goodreads_url"),
                    amazon_author_url=author_data.get("amazon_author_url"),
                    profile_image_url=author_data.get("profile_image_url"),
                    verification_status=AuthorVerificationStatus.VERIFIED,
                    verification_score=random.uniform(85, 100),
                    verified_at=datetime.now(timezone.utc) - timedelta(days=random.randint(30, 180)),
                    agreement_accepted=True,
                    agreement_accepted_at=datetime.now(timezone.utc) - timedelta(days=random.randint(60, 365)),
                    trust_level=random.choice([0, 1, 2]),
                )
                db.add(author)
                created_authors.append(author)

            await db.flush()
            print(f"✅ Created {len(created_authors)} indie authors")

            # Create ebooks (adjust references to available authors)
            adjusted_ebook_titles = []
            for book_data in EBOOK_TITLES:
                adjusted = book_data.copy()
                # Map author indices to available authors (round-robin if needed)
                adjusted["author_idx"] = adjusted["author_idx"] % len(created_authors)
                adjusted_ebook_titles.append(adjusted)

            print(f"📚 Creating {len(adjusted_ebook_titles)} indie ebooks...")
            created_ebooks = []

            for ebook_idx, book_data in enumerate(adjusted_ebook_titles):
                author = created_authors[book_data["author_idx"]]
                genre = book_data["genre"]
                cover_base = GENRE_COVER_URLS.get(genre, DEFAULT_COVER_URL)
                cover_url = f"{cover_base}&sig={ebook_idx}"

                ebook = IndieEbook(
                    author_id=author.id,
                    title=book_data["title"],
                    description=f"A captivating {book_data['genre'].lower()} novel by {author.pen_name}. {random.choice(['Perfect for fans of epic adventures.', 'Immerse yourself in this gripping tale.', 'A must-read for the genre.', 'Highly recommended by readers.'])}",
                    genre=book_data["genre"],
                    cover_url=cover_url,
                    submission_status=EbookSubmissionStatus.APPROVED,
                    submitted_at=datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365)),
                    approved_at=datetime.now(timezone.utc) - timedelta(days=random.randint(10, 300)),
                    content_rating=random.choice([ContentRating.G, ContentRating.PG, ContentRating.PG13, ContentRating.T]),
                    language="en",
                    publication_year=random.randint(2020, 2026),
                    total_copies=random.randint(3, 10),
                    borrow_duration_days=14,
                    total_borrows=random.randint(5, 150),
                    current_borrows=random.randint(0, 5),
                    average_rating=book_data.get("rating", random.uniform(3.8, 4.8)),
                    rating_count=random.randint(10, 200),
                    lending_enabled=True,
                )
                db.add(ebook)
                created_ebooks.append(ebook)

            await db.flush()
            print(f"✅ Created {len(created_ebooks)} indie ebooks")

            # Add some borrows/ratings to ebooks
            print("📊 Adding borrow history and ratings...")
            for ebook in random.sample(created_ebooks, k=min(20, len(created_ebooks))):
                num_borrows = random.randint(2, 5)
                for _ in range(num_borrows):
                    patron = random.choice(patron_users)
                    borrow = IndieEbookBorrow(
                        ebook_id=ebook.id,
                        user_id=patron.id,
                        borrowed_at=datetime.now(timezone.utc) - timedelta(days=random.randint(10, 60)),
                        due_at=datetime.now(timezone.utc) + timedelta(days=random.randint(1, 14)),
                        status=random.choice([BorrowStatus.ACTIVE, BorrowStatus.RETURNED]),
                        access_token=f"token_{ebook.id}_{patron.id}_{random.randint(1000, 9999)}",
                        rating=random.choice([None, 4, 5, 3, 4, 5]) if random.random() > 0.4 else None,
                        review_text=random.choice([
                            None,
                            "Absolutely loved this book! Highly recommended.",
                            "Great story, couldn't put it down.",
                            "Amazing writing and characters.",
                            "A perfect read!",
                        ]) if random.random() > 0.6 else None,
                    )
                    db.add(borrow)

            await db.flush()
            print("✅ Added borrow history")

            # Create indie reading lists for patrons
            print("📖 Creating indie reading lists for patrons...")
            reading_lists_created = 0

            for patron in patron_users:
                # Create 1-2 personal reading lists
                for _ in range(random.randint(1, 2)):
                    list_title = random.choice([
                        "My Indie Favorites",
                        "Must-Read Indie Books",
                        "Authors to Follow",
                        "Current TBR Pile",
                        "Found Gems",
                        "Indie Discoveries",
                        "Support Indies",
                    ])

                    reading_list = IndieReadingList(
                        user_id=patron.id,
                        title=list_title,
                        description=f"A collection of independent authors and ebooks I love.",
                        is_public=random.choice([True, False]),  # Some public, some private
                    )
                    db.add(reading_list)
                    await db.flush()

                    # Add 3-8 ebooks to list
                    selected_ebooks = random.sample(created_ebooks, k=random.randint(3, 8))
                    for order, ebook in enumerate(selected_ebooks):
                        list_item = IndieReadingListItem(
                            list_id=reading_list.id,
                            ebook_id=ebook.id,
                            display_order=order,
                            notes=random.choice([
                                None,
                                "Loved this!",
                                "Highly recommend",
                                "Great series",
                                "Amazing characters",
                            ]) if random.random() > 0.5 else None,
                        )
                        db.add(list_item)

                    reading_lists_created += 1

            await db.flush()
            print(f"✅ Created {reading_lists_created} indie reading lists")

            # Create public reading lists (curated by first patron)
            print("🌐 Creating public reading lists...")
            if patron_users:
                curator = patron_users[0]
                for list_data in PUBLIC_READING_LISTS:
                    public_list = IndieReadingList(
                        user_id=curator.id,
                        title=list_data["title"],
                        description=list_data["description"],
                        is_public=True,
                    )
                    db.add(public_list)
                    await db.flush()

                    # Add 4-6 relevant ebooks to each list
                    selected_ebooks = random.sample(created_ebooks, k=random.randint(4, 6))
                    for order, ebook in enumerate(selected_ebooks):
                        list_item = IndieReadingListItem(
                            list_id=public_list.id,
                            ebook_id=ebook.id,
                            display_order=order,
                        )
                        db.add(list_item)

                print(f"✅ Created {len(PUBLIC_READING_LISTS)} public reading lists")

            # Commit all changes
            await db.commit()

            # Print summary
            print("\n" + "="*60)
            print("✅ INDIE CONTENT SEEDING COMPLETE")
            print("="*60)
            print(f"👤 Indie Authors: {len(created_authors)}")
            print(f"📚 Ebooks: {len(created_ebooks)}")
            print(f"📖 Personal Reading Lists: {reading_lists_created}")
            print(f"🌐 Public Reading Lists: {len(PUBLIC_READING_LISTS)}")
            print(f"Total Ebook Borrows: ~{sum(1 for _ in range(min(20, len(created_ebooks))) for _ in range(random.randint(2, 5)))}")
            print("="*60 + "\n")

    except Exception as e:
        print(f"❌ Error during seeding: {e}")
        import traceback
        traceback.print_exc()
    finally:
        await local_engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_indie_content())
