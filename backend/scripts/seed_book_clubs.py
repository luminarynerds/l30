# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed book clubs with members and upcoming meetings.
"""

import asyncio
import sys
import os
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models.book_club import (
    BookClub, BookClubMember, BookClubMeeting, BookClubRole, BookClubStatus,
    BookClubWaitlistEntry, DiscussionStatus,
)

CLUBS = [
    {
        "name": "Page Turners",
        "genre": "Fiction",
        "description": "A general fiction book club that explores contemporary novels, literary fiction, and the occasional classic. We meet the first Tuesday of every month at the Rose Apothecary Meeting Room.",
        "meeting_frequency": "Monthly",
        "max_members": 15,
        "meetings": [
            {"title": "Discussion: Tomorrow, and Tomorrow, and Tomorrow", "days_ahead": 12, "location": "Rose Apothecary Meeting Room"},
            {"title": "Discussion: Demon Copperhead", "days_ahead": 42, "location": "Rose Apothecary Meeting Room"},
        ],
    },
    {
        "name": "Mystery & Mayhem",
        "genre": "Mystery",
        "description": "Love a good whodunit? We read mysteries, thrillers, and suspense novels. From cozy mysteries to psychological thrillers, if it keeps you guessing, we're reading it.",
        "meeting_frequency": "Bi-weekly",
        "max_members": 12,
        "meetings": [
            {"title": "Discussion: The Housemaid", "days_ahead": 7, "location": "Study Room B"},
            {"title": "Discussion: The Maid", "days_ahead": 21, "location": "Study Room B"},
        ],
    },
    {
        "name": "Sci-Fi Explorers",
        "genre": "Sci-Fi",
        "description": "Boldly reading where no book club has read before. We cover science fiction, speculative fiction, and fantasy - from hard sci-fi to space opera to dystopian futures.",
        "meeting_frequency": "Monthly",
        "max_members": 20,
        "meetings": [
            {"title": "Discussion: The Age of AI", "days_ahead": 18, "location": "Conference Room"},
        ],
    },
    {
        "name": "Non-Fiction Now",
        "genre": "Non-Fiction",
        "description": "Real stories, real ideas. We read memoirs, biographies, science writing, history, and current affairs. Expand your understanding of the world one book at a time.",
        "meeting_frequency": "Monthly",
        "max_members": None,
        "meetings": [
            {"title": "Discussion: The Anxious Generation", "days_ahead": 25, "location": "Virtual (Zoom)"},
            {"title": "Discussion: Salt Fat Acid Heat", "days_ahead": 55, "location": "Virtual (Zoom)"},
        ],
    },
    {
        "name": "Cozy Classics (Limited Seats)",
        "genre": "Fiction",
        "description": "An intimate, capacity-limited circle re-reading the comfort classics. Seats are limited on purpose so discussion stays close — there is a waitlist when we're full, and you'll be promoted automatically as soon as a seat opens.",
        "meeting_frequency": "Monthly",
        "max_members": 4,
        "waitlist_demo": True,
        "meetings": [
            {"title": "Discussion: Anne of Green Gables", "days_ahead": 9, "location": "Reading Nook"},
        ],
    },
    {
        "name": "Youth Reads (Ages 12-17)",
        "genre": "Fiction",
        "description": "A book club just for teens! We read YA fiction, graphic novels, and manga. Snacks provided. Come hang out and talk books with other teens.",
        "meeting_frequency": "Bi-weekly",
        "max_members": 10,
        "meetings": [
            {"title": "Discussion: The Poet X", "days_ahead": 5, "location": "Youth Area"},
            {"title": "Discussion: Gender Queer", "days_ahead": 19, "location": "Youth Area"},
        ],
    },
]


DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")


async def seed():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as db:
        # Check if already seeded
        existing = await db.execute(select(BookClub).limit(1))
        if existing.scalars().first():
            print("Book clubs already seeded, skipping.")
            await engine.dispose()
            return

        # Get some user IDs for members
        user_rows = await db.execute(text("SELECT id FROM users ORDER BY id LIMIT 10"))
        user_ids = [r[0] for r in user_rows.all()]

        if not user_ids:
            print("No users found - seed users first.")
            await engine.dispose()
            return

        now = datetime.now(timezone.utc)
        creator_id = user_ids[0]  # admin user

        for club_data in CLUBS:
            club = BookClub(
                name=club_data["name"],
                description=club_data["description"],
                meeting_frequency=club_data["meeting_frequency"],
                max_members=club_data["max_members"],
                genre=club_data.get("genre"),
                is_public=True,
                status=BookClubStatus.active,
                created_by_id=creator_id,
            )
            db.add(club)
            await db.flush()

            # Add creator as admin
            db.add(BookClubMember(
                book_club_id=club.id,
                user_id=creator_id,
                role=BookClubRole.admin,
            ))

            import random
            if club_data.get("waitlist_demo"):
                # Deterministic membership for the waitlist demo: fill
                # the capped club to capacity, then seed a few patrons
                # onto the waitlist so the feature is visible right away.
                cap = club_data["max_members"] or 0
                fill_pool = [
                    uid for uid in user_ids[1:] if uid != creator_id
                ]
                # creator is already a member (admin); add cap-1 more.
                for uid in fill_pool[: max(0, cap - 1)]:
                    db.add(BookClubMember(
                        book_club_id=club.id,
                        user_id=uid,
                        role=BookClubRole.member,
                    ))
                # Anyone left over goes on the waitlist (up to 3).
                for uid in fill_pool[max(0, cap - 1):][:3]:
                    db.add(BookClubWaitlistEntry(
                        book_club_id=club.id,
                        user_id=uid,
                    ))
            else:
                # Add 2-4 random members
                member_pool = [uid for uid in user_ids[1:] if uid != creator_id]
                num_members = min(random.randint(2, 4), len(member_pool))
                for uid in random.sample(member_pool, num_members):
                    db.add(BookClubMember(
                        book_club_id=club.id,
                        user_id=uid,
                        role=BookClubRole.member,
                    ))

            # Add meetings
            for mtg_data in club_data.get("meetings", []):
                meeting_date = now + timedelta(days=mtg_data["days_ahead"])
                db.add(BookClubMeeting(
                    book_club_id=club.id,
                    title=mtg_data["title"],
                    meeting_date=meeting_date,
                    location=mtg_data["location"],
                    status=DiscussionStatus.planned,
                ))

        await db.commit()
        print(f"Seeded {len(CLUBS)} book clubs with members and meetings.")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
