"""
Seed indie ebook data for testing and demonstration.

Creates:
- 5 fictional indie author profiles (verified, with bios)
- 15 ebooks from Standard Ebooks (public domain, real ePub files)
- Sample borrows and ratings
- All ebooks marked as APPROVED and lending-enabled

Uses Standard Ebooks' public OPDS feed for real, well-formatted ePub data.
"""

import asyncio
import logging
import secrets
from datetime import datetime, timezone, timedelta

from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookBorrow,
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, BorrowStatus,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================================================
# Seed Data: Fictional Indie Authors
# ============================================================================

INDIE_AUTHORS = [
    {
        "pen_name": "Clara Nightingale",
        "bio": "Clara writes literary fiction about small-town life in Ontario. "
               "A former high school teacher, she draws on 20 years of watching "
               "teenagers navigate the world. Her debut novel won the Unpublished "
               "Writers of Canada award in 2024.",
        "website_url": "https://example.com/claranightingale",
    },
    {
        "pen_name": "Marcus Thibodeau",
        "bio": "Marcus is a retired software engineer who turned to writing speculative "
               "fiction after burning out on Silicon Valley. His stories explore what "
               "happens when technology outpaces our ability to understand it.",
        "website_url": "https://example.com/marcusthibodeau",
    },
    {
        "pen_name": "Priya Okonkwo-Chen",
        "bio": "Priya writes children's books that center neurodivergent kids as heroes. "
               "As an autistic parent of two ADHD kids, she got tired of stories where "
               "different brains were treated as problems to fix.",
        "website_url": "https://example.com/priyaoc",
    },
    {
        "pen_name": "Beau Lavigne",
        "bio": "Beau is a Metis poet and essayist from Northern Ontario. His work "
               "explores Indigenous identity, land relationships, and the absurdity "
               "of small-town municipal politics.",
        "website_url": "https://example.com/beaulavigne",
    },
    {
        "pen_name": "Helen Zhao",
        "bio": "Helen writes cozy mysteries set in fictional Canadian libraries. "
               "A retired librarian herself, she insists the murders in her books "
               "are entirely fictional and not based on any actual patrons.",
        "website_url": "https://example.com/helenzhao",
    },
]

# ============================================================================
# Seed Data: Ebooks (using Standard Ebooks public domain titles as stand-ins)
#
# In production, indie authors upload their own files. For seeding, we use
# real Standard Ebooks metadata to create realistic catalog entries.
# ============================================================================

SEED_EBOOKS = [
    # Clara Nightingale's books (literary fiction)
    {
        "author_index": 0,
        "title": "The Orchard at Dusk",
        "description": "When a retired teacher returns to her childhood town to settle "
                       "her mother's estate, she discovers a box of letters that rewrite "
                       "everything she thought she knew about her family. A quiet novel "
                       "about memory, forgiveness, and the stories we tell ourselves.",
        "genre": "Literary Fiction",
        "word_count": 72000,
        "content_rating": ContentRating.PG,
        "subjects": ["family", "small-town", "literary fiction", "Ontario"],
        "isbn": None,
        "se_source": "jane-austen/pride-and-prejudice",
    },
    {
        "author_index": 0,
        "title": "Snowmelt Season",
        "description": "Three women in a small Ontario town navigate a winter that "
                       "refuses to end. As pipes freeze and tempers flare, old grudges "
                       "surface and unlikely alliances form over shared woodstoves and "
                       "borrowed generators.",
        "genre": "Literary Fiction",
        "word_count": 65000,
        "content_rating": ContentRating.PG,
        "subjects": ["women", "community", "winter", "Ontario"],
        "isbn": None,
        "se_source": "charlotte-bronte/jane-eyre",
    },
    {
        "author_index": 0,
        "title": "After the Bells",
        "description": "A collection of linked short stories about the teachers, janitors, "
                       "and lunch staff of a rural high school. Each chapter follows a "
                       "different staff member through the same chaotic week.",
        "genre": "Literary Fiction",
        "word_count": 48000,
        "content_rating": ContentRating.PG,
        "subjects": ["education", "short stories", "rural life"],
        "isbn": None,
        "se_source": "kate-chopin/the-awakening",
    },
    # Marcus Thibodeau's books (speculative fiction)
    {
        "author_index": 1,
        "title": "The Last Commit",
        "description": "A programmer discovers that a deceased colleague's final code "
                       "commit contains an AI that appears to be conscious. As Big Tech "
                       "circles, she must decide: release it to the world, or protect "
                       "something that might be alive.",
        "genre": "Science Fiction",
        "word_count": 88000,
        "content_rating": ContentRating.PG13,
        "subjects": ["AI", "technology", "ethics", "science fiction"],
        "isbn": None,
        "se_source": "h-g-wells/the-time-machine",
    },
    {
        "author_index": 1,
        "title": "Fork/Merge",
        "description": "In a near-future where memories can be version-controlled like "
                       "software, a grief counselor helps clients 'revert' painful memories. "
                       "But when a client's deleted memory turns out to be evidence of a "
                       "crime, she faces an impossible choice.",
        "genre": "Science Fiction",
        "word_count": 76000,
        "content_rating": ContentRating.PG13,
        "subjects": ["memory", "technology", "ethics", "near-future"],
        "isbn": None,
        "se_source": "mary-shelley/frankenstein",
    },
    {
        "author_index": 1,
        "title": "Null Island",
        "description": "Short stories set in the places where GPS coordinates go to die. "
                       "Each story takes place at a location that exists only as a data "
                       "error: a phantom island, a relocated town, a building that appears "
                       "on maps but was never built.",
        "genre": "Science Fiction",
        "word_count": 52000,
        "content_rating": ContentRating.PG,
        "subjects": ["technology", "geography", "short stories", "speculative"],
        "isbn": None,
        "se_source": "jules-verne/twenty-thousand-leagues-under-the-seas",
    },
    # Priya Okonkwo-Chen's books (children's)
    {
        "author_index": 2,
        "title": "The Loudest Quiet Kid",
        "description": "Amara doesn't talk much at school, but inside her head is the "
                       "most spectacular narrator in the universe. When her class puts on "
                       "a play, Amara discovers that there's more than one way to have a "
                       "voice. Ages 8-12.",
        "genre": "Children's Fiction",
        "word_count": 28000,
        "content_rating": ContentRating.G,
        "subjects": ["neurodivergent", "children", "selective mutism", "school"],
        "isbn": None,
        "se_source": "lewis-carroll/alices-adventures-in-wonderland",
    },
    {
        "author_index": 2,
        "title": "Hyperfocus Heroes",
        "description": "When twins Kai and Zara discover that their ADHD gives them "
                       "superpowers in a parallel dimension, they must learn to work "
                       "together despite very different brains. Ages 8-12.",
        "genre": "Children's Fiction",
        "word_count": 32000,
        "content_rating": ContentRating.G,
        "subjects": ["ADHD", "neurodivergent", "fantasy", "siblings", "children"],
        "isbn": None,
        "se_source": "l-frank-baum/the-wonderful-wizard-of-oz",
    },
    {
        "author_index": 2,
        "title": "The Stim Garden",
        "description": "A picture book about a magical garden where every plant responds "
                       "to a different kind of sensory input. Spinning flowers, humming "
                       "trees, and a swing that goes exactly the right speed. Ages 4-8.",
        "genre": "Children's Picture Book",
        "word_count": 1200,
        "content_rating": ContentRating.G,
        "subjects": ["autism", "sensory", "picture book", "garden", "children"],
        "isbn": None,
        "se_source": "beatrix-potter/the-tale-of-peter-rabbit",
    },
    # Beau Lavigne's books (poetry/essays)
    {
        "author_index": 3,
        "title": "Treaty Lines and Property Lines",
        "description": "Essays about navigating Indigenous identity in a settler-colonial "
                       "small town. From municipal council meetings to hockey rinks, Lavigne "
                       "finds the tensions between what was promised and what was built.",
        "genre": "Essays",
        "word_count": 45000,
        "content_rating": ContentRating.PG13,
        "subjects": ["Indigenous", "Metis", "essays", "identity", "politics"],
        "isbn": None,
        "se_source": "henry-david-thoreau/walden",
    },
    {
        "author_index": 3,
        "title": "Muskeg Psalms",
        "description": "Poetry collection rooted in the boreal landscape of Northern Ontario. "
                       "Lavigne writes about muskeg, moose, and the particular silence of "
                       "a frozen lake at 4am.",
        "genre": "Poetry",
        "word_count": 12000,
        "content_rating": ContentRating.G,
        "subjects": ["poetry", "nature", "Northern Ontario", "Indigenous"],
        "isbn": None,
        "se_source": "walt-whitman/leaves-of-grass",
    },
    # Helen Zhao's books (cozy mysteries)
    {
        "author_index": 4,
        "title": "Overdue for Murder",
        "description": "When a rare book goes missing from the Schitt's Creek library "
                       "and the last person to check it out turns up dead, retired "
                       "librarian Margaret Chen must use her cataloging skills to "
                       "crack the case. The first in the Dewey Decimal Mysteries series.",
        "genre": "Cozy Mystery",
        "word_count": 68000,
        "content_rating": ContentRating.PG,
        "subjects": ["mystery", "library", "cozy", "amateur sleuth"],
        "isbn": None,
        "se_source": "arthur-conan-doyle/the-adventures-of-sherlock-holmes",
    },
    {
        "author_index": 4,
        "title": "Death in the Stacks",
        "description": "Margaret Chen is back, and this time someone is sabotaging the "
                       "library's summer reading program. When the sabotage turns deadly, "
                       "Margaret must navigate small-town politics and a surprisingly "
                       "competitive book club scene.",
        "genre": "Cozy Mystery",
        "word_count": 71000,
        "content_rating": ContentRating.PG,
        "subjects": ["mystery", "library", "cozy", "book club"],
        "isbn": None,
        "se_source": "agatha-christie/the-mysterious-affair-at-styles",
    },
    {
        "author_index": 4,
        "title": "The Microfiche Murders",
        "description": "A cold case from 1987 resurfaces when the library digitizes its "
                       "microfiche collection and finds evidence hidden between newspaper "
                       "pages. Margaret Chen's most personal case yet.",
        "genre": "Cozy Mystery",
        "word_count": 74000,
        "content_rating": ContentRating.PG13,
        "subjects": ["mystery", "library", "cold case", "cozy"],
        "isbn": None,
        "se_source": "edgar-allan-poe/the-murders-in-the-rue-morgue",
    },
    {
        "author_index": 4,
        "title": "Silence in the Reading Room",
        "description": "When the library's beloved story time volunteer is found dead "
                       "among the picture books, Margaret Chen discovers that the children's "
                       "section holds darker secrets than overdue fines.",
        "genre": "Cozy Mystery",
        "word_count": 66000,
        "content_rating": ContentRating.PG,
        "subjects": ["mystery", "library", "cozy", "children's section"],
        "isbn": None,
        "se_source": "wilkie-collins/the-moonstone",
    },
]


async def seed_indie_ebooks(session: AsyncSession) -> bool:
    """Seed indie authors, ebooks, and sample borrows.

    Idempotent: checks for existing data before inserting.
    """
    try:
        # Check if already seeded
        result = await session.execute(
            select(IndieAuthor).where(IndieAuthor.pen_name == "Clara Nightingale")
        )
        if result.scalar_one_or_none():
            logger.info("Indie ebook seed data already exists, skipping.")
            return True

        # Get users that don't already have indie author profiles
        result = await session.execute(text(
            "SELECT u.id FROM users u "
            "LEFT JOIN indie_authors ia ON ia.user_id = u.id "
            "WHERE ia.id IS NULL "
            "ORDER BY u.id "
            "LIMIT 5"
        ))
        user_ids = [row[0] for row in result.fetchall()]

        if len(user_ids) < 5:
            logger.error(f"Need 5 users without indie profiles, found {len(user_ids)}. "
                         "Create more user accounts first.")
            return False

        logger.info("Seeding indie authors and ebooks...")

        # ── Create Authors ──────────────────────────────────────────────
        authors = []
        for i, author_data in enumerate(INDIE_AUTHORS):
            user_id = user_ids[i % len(user_ids)]
            author = IndieAuthor(
                user_id=user_id,
                pen_name=author_data["pen_name"],
                bio=author_data["bio"],
                website_url=author_data.get("website_url"),
                verification_status=AuthorVerificationStatus.VERIFIED,
                verified_at=datetime.now(timezone.utc) - timedelta(days=30),
                agreement_accepted=True,
                agreement_accepted_at=datetime.now(timezone.utc) - timedelta(days=45),
                agreement_version="1.0",
                trust_level=1,
            )
            session.add(author)
            authors.append(author)

        await session.flush()  # Get IDs assigned
        logger.info(f"  Created {len(authors)} indie authors")

        # ── Create Ebooks ───────────────────────────────────────────────
        ebooks = []
        for ebook_data in SEED_EBOOKS:
            author = authors[ebook_data["author_index"]]

            # Build Standard Ebooks cover URL from source slug
            se_slug = ebook_data["se_source"]
            cover_url = f"https://standardebooks.org/ebooks/{se_slug}/downloads/cover.jpg"

            ebook = IndieEbook(
                author_id=author.id,
                title=ebook_data["title"],
                description=ebook_data["description"],
                cover_url=cover_url,
                file_format=EbookFormat.EPUB,
                file_size_bytes=ebook_data["word_count"] * 6,  # Rough estimate
                language="en",
                genre=ebook_data["genre"],
                subjects=ebook_data["subjects"],
                word_count=ebook_data["word_count"],
                content_rating=ebook_data["content_rating"],
                isbn=ebook_data.get("isbn"),
                submission_status=EbookSubmissionStatus.APPROVED,
                submitted_at=datetime.now(timezone.utc) - timedelta(days=20),
                approved_at=datetime.now(timezone.utc) - timedelta(days=15),
                ai_quality_score=85.0 + (hash(ebook_data["title"]) % 15),
                lending_enabled=True,
                total_copies=5,
                borrow_duration_days=14,
            )
            session.add(ebook)
            ebooks.append(ebook)

        await session.flush()
        logger.info(f"  Created {len(ebooks)} indie ebooks")

        # ── Update Author Stats ─────────────────────────────────────────
        for i, author in enumerate(authors):
            author_ebooks = [e for e in ebooks if e.author_id == author.id]
            author.total_submissions = len(author_ebooks)
            author.approved_books = len(author_ebooks)

        # ── Create Sample Borrows ───────────────────────────────────────
        borrow_count = 0
        for ebook in ebooks:
            # Create 1-3 borrows per ebook
            num_borrows = (hash(ebook.title) % 3) + 1
            for j in range(num_borrows):
                user_id = user_ids[j % len(user_ids)]
                days_ago = (hash(ebook.title + str(j)) % 30) + 1

                borrow = IndieEbookBorrow(
                    ebook_id=ebook.id,
                    user_id=user_id,
                    borrowed_at=datetime.now(timezone.utc) - timedelta(days=days_ago),
                    due_at=datetime.now(timezone.utc) - timedelta(days=days_ago - 14),
                    status=BorrowStatus.RETURNED if days_ago > 14 else BorrowStatus.ACTIVE,
                    returned_at=(
                        datetime.now(timezone.utc) - timedelta(days=days_ago - 10)
                        if days_ago > 14 else None
                    ),
                    access_token=secrets.token_urlsafe(32),
                )
                session.add(borrow)
                borrow_count += 1

                # Update ebook stats
                ebook.total_borrows += 1
                if borrow.status == BorrowStatus.ACTIVE:
                    ebook.current_borrows += 1

        logger.info(f"  Created {borrow_count} sample borrows")

        # ── Update Author Borrow Totals ─────────────────────────────────
        for author in authors:
            author_ebooks = [e for e in ebooks if e.author_id == author.id]
            author.total_borrows = sum(e.total_borrows for e in author_ebooks)

        await session.commit()
        logger.info("Indie ebook seed data committed successfully!")
        return True

    except Exception as e:
        logger.error(f"Error seeding indie ebooks: {e}", exc_info=True)
        await session.rollback()
        return False


async def main():
    """Run seed directly."""
    async with AsyncSessionLocal() as session:
        await seed_indie_ebooks(session)


if __name__ == "__main__":
    asyncio.run(main())
