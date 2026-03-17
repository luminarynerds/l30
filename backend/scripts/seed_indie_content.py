#!/usr/bin/env python3
"""
Seed the database with sample indie authors and ebooks
"""
import asyncio
from datetime import datetime, timedelta, timezone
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

# Sample authors for the indie author program
AUTHORS = [
    {
        "pen_name": "Margaret Hayes",
        "email": "mhayes@example.com",
        "full_name": "Margaret Hayes",
        "bio": "Local historian and storyteller, born and raised in Schitt Creek. I write about the people and places that make our town special.",
        "verification_status": "verified",
        "profile_image_url": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&sig=201",
    },
    {
        "pen_name": "J.R. Thompson",
        "email": "jrthompson@example.com",
        "full_name": "James Robert Thompson",
        "bio": f"Mystery writer and retired librarian. Spent 30 years at {settings.library_full_name} before turning to full-time writing.",
        "verification_status": "verified",
        "profile_image_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&sig=202",
    },
    {
        "pen_name": "Sarah Chen",
        "email": "schen@example.com",
        "full_name": "Sarah Chen",
        "bio": "Science fiction enthusiast and software developer. Writing from my apartment above the hardware store.",
        "verification_status": "verified",
        "profile_image_url": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&sig=203",
    },
    {
        "pen_name": "Robert 'Bob' Martinez",
        "email": "bobm@example.com",
        "full_name": "Robert Martinez",
        "bio": "Local farmer and poet. My poems are inspired by the changing seasons and the land that feeds us.",
        "verification_status": "verified",
        "profile_image_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&sig=204",
    },
    {
        "pen_name": "Emily Rose",
        "email": "erose@example.com",
        "full_name": "Emily Rose Patterson",
        "bio": "Romance writer and owner of The Cozy Corner Café. My characters always find love over a good cup of coffee.",
        "verification_status": "verified",
        "profile_image_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&sig=205",
    },
]

# Sample ebooks
EBOOKS = [
    {
        "author_idx": 0,  # Margaret Hayes
        "title": "Echoes of Schitt Creek: A Local History",
        "description": "A comprehensive look at our town's fascinating past, from its founding in 1847 to the present day. Filled with stories from longtime residents and rare photographs from the town archives.",
        "genre": "Local History",
        "cover_url": "https://images.unsplash.com/photo-1461360228754-6e81c478b882?w=300&h=450&fit=crop&sig=101",
        "content_rating": "g",  # General Audiences
        "total_copies": 3,
        "borrow_duration_days": 14,
        "content_warnings": [],
        "total_borrows": 47,
    },
    {
        "author_idx": 1,  # J.R. Thompson
        "title": "Murder at the Maple Syrup Festival",
        "description": "When the town's annual festival turns deadly, retired librarian Detective Frank Walsh must navigate small-town secrets to find the killer. A cozy mystery set right here in Schitt Creek.",
        "genre": "Mystery",
        "cover_url": "https://images.unsplash.com/photo-1587876931567-564ce588bfbd?w=300&h=450&fit=crop&sig=102",
        "content_rating": "pg13",  # PG-13
        "total_copies": 5,
        "borrow_duration_days": 21,
        "content_warnings": ["Violence", "Death"],
        "total_borrows": 89,
    },
    {
        "author_idx": 1,  # J.R. Thompson
        "title": "The Case of the Missing Manuscripts",
        "description": "Detective Walsh returns! When rare books start disappearing from the library, he must solve the case before the collection is lost forever. Second in the Schitt Creek Mysteries series.",
        "genre": "Mystery",
        "cover_url": "https://images.unsplash.com/photo-1587876931567-564ce588bfbd?w=300&h=450&fit=crop&sig=103",
        "content_rating": "pg13",  # PG-13
        "total_copies": 4,
        "borrow_duration_days": 21,
        "content_warnings": ["Mild language"],
        "total_borrows": 34,
    },
    {
        "author_idx": 2,  # Sarah Chen
        "title": "Colony 7: First Winter",
        "description": "When humanity's first colony ship reaches a distant world, they discover they're not alone. A gripping sci-fi thriller about survival, first contact, and what it means to be human.",
        "genre": "Science Fiction",
        "cover_url": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=300&h=450&fit=crop&sig=104",
        "content_rating": "r",  # Restricted
        "total_copies": 3,
        "current_borrows": 3,
        "borrow_duration_days": 21,
        "content_warnings": ["Violence", "Strong language", "Adult themes"],
        "total_borrows": 62,
    },
    {
        "author_idx": 2,  # Sarah Chen
        "title": "The Quantum Garden",
        "description": "A botanist discovers that plants in her greenhouse are quantum-entangled with flora on other planets. A thoughtful exploration of connection and consciousness.",
        "genre": "Science Fiction",
        "cover_url": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=300&h=450&fit=crop&sig=105",
        "content_rating": "g",  # General Audiences
        "total_copies": 2,
        "current_borrows": 1,
        "borrow_duration_days": 14,
        "content_warnings": [],
        "total_borrows": 23,
    },
    {
        "author_idx": 3,  # Bob Martinez
        "title": "Harvest Moon: Poems from the Farm",
        "description": "A collection of poems celebrating rural life, the changing seasons, and the quiet wisdom found in working the land. Written from the heart of our farming community.",
        "genre": "Poetry",
        "cover_url": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop&sig=106",
        "content_rating": "g",  # General Audiences
        "total_copies": 2,
        "borrow_duration_days": 14,
        "content_warnings": [],
        "total_borrows": 18,
    },
    {
        "author_idx": 4,  # Emily Rose
        "title": "Love Brews at The Cozy Corner",
        "description": "When city lawyer Amanda returns to Schitt Creek to settle her grandmother's estate, she never expected to fall for Jake, the charming café owner next door. A sweet small-town romance.",
        "genre": "Romance",
        "cover_url": "https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=300&h=450&fit=crop&sig=107",
        "content_rating": "pg",  # PG
        "total_copies": 6,
        "current_borrows": 5,
        "borrow_duration_days": 14,
        "content_warnings": [],
        "total_borrows": 156,
    },
    {
        "author_idx": 4,  # Emily Rose
        "title": "Second Chances at Sunset Lodge",
        "description": "Two former high school sweethearts reunite at a friend's wedding and get a second chance at love. Book 2 in the Schitt Creek Romance series.",
        "genre": "Romance",
        "cover_url": "https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=300&h=450&fit=crop&sig=108",
        "content_rating": "pg13",  # PG-13
        "total_copies": 4,
        "current_borrows": 2,
        "borrow_duration_days": 14,
        "content_warnings": ["Mild sensuality"],
        "total_borrows": 94,
    },
    {
        "author_idx": 0,  # Margaret Hayes
        "title": "Tales from Main Street: Voices of Our Neighbors",
        "description": "Oral histories collected from 50 years of conversations with Schitt Creek residents. Their stories, struggles, triumphs, and the threads that bind our community together.",
        "genre": "Non-Fiction",
        "cover_url": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop&sig=109",
        "content_rating": "g",  # General Audiences
        "total_copies": 2,
        "current_borrows": 1,
        "borrow_duration_days": 21,
        "content_warnings": [],
        "total_borrows": 31,
    },
    {
        "author_idx": 3,  # Bob Martinez
        "title": "Growing Season: A Farmer's Memoir",
        "description": "Fifty years of farming in Schitt Creek. A memoir about family, land, loss, and the lessons learned from a lifetime of growing things.",
        "genre": "Biography",
        "cover_url": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop&sig=110",
        "content_rating": "pg",  # PG
        "total_copies": 3,
        "borrow_duration_days": 21,
        "content_warnings": [],
        "total_borrows": 27,
    },
]


async def seed_indie_content():
    """Seed indie authors and ebooks"""
    engine = create_async_engine(settings.database_url)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        print("Creating sample indie authors...")

        # Create user accounts first
        author_objs = []
        for author_data in AUTHORS:
            email = author_data["email"]

            # Check if user already exists
            result = await session.execute(select(User).where(User.email == email))
            user = result.scalar_one_or_none()

            if not user:
                # Create new user account
                # Split full_name into first and last
                name_parts = author_data["full_name"].rsplit(" ", 1)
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
                print(f"  Created user: {email}")
            else:
                print(f"  User already exists: {email}")

            # Check if author profile already exists
            result = await session.execute(select(IndieAuthor).where(IndieAuthor.user_id == user.id))
            author = result.scalar_one_or_none()

            if not author:
                # Create author profile
                # Just use the string value directly - SQLAlchemy will handle conversion
                author = IndieAuthor(
                    user_id=user.id,
                    pen_name=author_data["pen_name"],
                    bio=author_data["bio"],
                    verification_status=author_data["verification_status"],  # Raw string "verified"
                    profile_image_url=author_data.get("profile_image_url"),
                    verified_at=datetime.now(timezone.utc) - timedelta(days=30),
                    agreement_accepted=True,
                    agreement_accepted_at=datetime.now(timezone.utc) - timedelta(days=60)
                )
                session.add(author)
                await session.flush()
                print(f"  Created author profile: {author_data['pen_name']}")
            else:
                print(f"  Author profile already exists: {author_data['pen_name']}")

            author_objs.append(author)

        print(f"✓ Created {len(author_objs)} authors")

        # Create ebooks
        print("Creating sample indie ebooks...")
        ebook_count = 0
        for ebook_data in EBOOKS:
            author_idx = ebook_data.pop("author_idx")
            author = author_objs[author_idx]

            # Check if ebook already exists (by title and author)
            result = await session.execute(
                select(IndieEbook).where(
                    IndieEbook.author_id == author.id,
                    IndieEbook.title == ebook_data["title"]
                )
            )
            existing = result.scalar_one_or_none()

            if not existing:
                # Convert string values to enums
                content_rating_str = ebook_data.pop("content_rating")
                content_rating = ContentRating(content_rating_str)
                submission_status = EbookSubmissionStatus.APPROVED

                ebook = IndieEbook(
                    author_id=author.id,
                    submission_status=submission_status,
                    content_rating=content_rating,
                    lending_enabled=True,
                    approved_at=datetime.now(timezone.utc) - timedelta(days=20),
                    created_at=datetime.now(timezone.utc) - timedelta(days=45),
                    **ebook_data
                )
                session.add(ebook)
                ebook_count += 1
                print(f"  Created: {ebook_data['title']}")
            else:
                print(f"  Ebook already exists: {ebook_data['title']}")

        await session.commit()
        print(f"✓ Created {ebook_count} ebooks")
        print("✓ Indie catalog seeded successfully!")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_indie_content())
