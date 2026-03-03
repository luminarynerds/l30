#!/usr/bin/env python3
"""
Seed data for testing the full indie author onboarding workflow.

Creates authors at every verification stage and ebooks at every submission
status so staff can exercise the complete review pipeline end-to-end.

Authors created:
  - 2 PENDING   (awaiting staff verification)
  - 1 REJECTED  (denied by staff)
  - 1 SUSPENDED (temporarily blocked)
  - 3 VERIFIED  (approved, can submit) — varying trust levels

Ebooks created (for verified authors):
  - 2 DRAFT              (author still editing)
  - 1 SUBMITTED          (just submitted, awaiting AI)
  - 1 AI_REVIEW          (AI processing)
  - 2 STAFF_REVIEW       (awaiting staff decision)
  - 1 REVISION_REQUESTED (staff asked for changes)
  - 2 APPROVED           (live and lendable)
  - 1 REJECTED           (denied by staff)
  - 1 UNPUBLISHED        (was live, author pulled it)
"""
import asyncio
import sys
import os
import random
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.user import User
from app.models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating,
)

now = datetime.now(timezone.utc)

# ---------------------------------------------------------------------------
# Author test data — one entry per onboarding scenario
# ---------------------------------------------------------------------------
AUTHORS = [
    # --- PENDING authors (awaiting staff verification) ---
    {
        "pen_name": "Nora Huang",
        "email": "norahuang@example.com",
        "full_name": "Nora Huang",
        "bio": "Debut poet exploring identity and displacement. Just signed up — waiting for the green light.",
        "website_url": "https://norahuangwrites.com",
        "verification_status": AuthorVerificationStatus.PENDING,
        "verification_score": 0.0,
        "trust_level": 0,
    },
    {
        "pen_name": "Dante Reeves",
        "email": "dantereeves@example.com",
        "full_name": "Dante Reeves",
        "bio": "Horror and dark fantasy. Fresh application, no publications yet.",
        "goodreads_url": "https://goodreads.com/dantereeves",
        "verification_status": AuthorVerificationStatus.PENDING,
        "verification_score": 0.0,
        "trust_level": 0,
    },

    # --- REJECTED author ---
    {
        "pen_name": "Spam McSpamface",
        "email": "spamauthor@example.com",
        "full_name": "Spam Author",
        "bio": "BUY MY SUPPLEMENTS",
        "verification_status": AuthorVerificationStatus.REJECTED,
        "verification_score": 12.0,
        "verification_notes": "Profile is promotional spam, not a legitimate author.",
        "trust_level": 0,
    },

    # --- SUSPENDED author ---
    {
        "pen_name": "Leo Barnes",
        "email": "leobarnes@example.com",
        "full_name": "Leo Barnes",
        "bio": "Was a verified author, suspended after repeated copyright complaints.",
        "website_url": "https://leobarnes.net",
        "verification_status": AuthorVerificationStatus.SUSPENDED,
        "verification_score": 55.0,
        "verification_notes": "Suspended 2026-02-15 — two DMCA takedown requests confirmed.",
        "trust_level": 0,
    },

    # --- VERIFIED authors (these get ebooks in various states) ---
    {
        "pen_name": "Clara Whitfield",
        "email": "clarawhitfield@example.com",
        "full_name": "Clara Whitfield",
        "bio": "Romance and women's fiction. Three approved books — our established author.",
        "website_url": "https://clarawhitfield.com",
        "goodreads_url": "https://goodreads.com/clarawhitfield",
        "verification_status": AuthorVerificationStatus.VERIFIED,
        "verification_score": 92.0,
        "trust_level": 1,  # established
    },
    {
        "pen_name": "Yusuf Abdi",
        "email": "yusufabdi@example.com",
        "full_name": "Yusuf Abdi",
        "bio": "Literary fiction exploring the Somali diaspora. Trusted author with 10+ books.",
        "amazon_author_url": "https://amazon.com/author/yusufabdi",
        "verification_status": AuthorVerificationStatus.VERIFIED,
        "verification_score": 97.0,
        "trust_level": 2,  # trusted — qualifies for auto-approve
    },
    {
        "pen_name": "Mei-Lin Torres",
        "email": "meilintorres@example.com",
        "full_name": "Mei-Lin Torres",
        "bio": "Brand-new verified author. Just got approved, hasn't submitted anything yet.",
        "verification_status": AuthorVerificationStatus.VERIFIED,
        "verification_score": 78.0,
        "trust_level": 0,  # new
    },
]

# ---------------------------------------------------------------------------
# Ebook test data — each item specifies which author (by index into the
# verified-authors-only sublist) and which submission status to land on.
# ---------------------------------------------------------------------------
EBOOKS = [
    # === Clara Whitfield (verified, trust_level=1) ===
    {
        "author_key": "clarawhitfield@example.com",
        "title": "Love in the Lavender Fields",
        "description": "When a burned-out accountant inherits a lavender farm in Provence, she discovers that healing comes in the most unexpected forms. A sun-drenched romance about second chances.",
        "genre": "Romance",
        "content_rating": ContentRating.PG,
        "status": EbookSubmissionStatus.APPROVED,
        "publication_year": 2025,
    },
    {
        "author_key": "clarawhitfield@example.com",
        "title": "The Baker's Daughter",
        "description": "A multigenerational saga of a family bakery, the women who run it, and the secrets rising like bread dough in a small Oregon town.",
        "genre": "Women's Fiction",
        "content_rating": ContentRating.PG13,
        "status": EbookSubmissionStatus.APPROVED,
    },
    {
        "author_key": "clarawhitfield@example.com",
        "title": "Moonrise Over Montauk",
        "description": "Two estranged sisters reconnect during a summer on Long Island. Work in progress — author still polishing the ending.",
        "genre": "Romance",
        "content_rating": ContentRating.PG,
        "status": EbookSubmissionStatus.DRAFT,
    },
    {
        "author_key": "clarawhitfield@example.com",
        "title": "Little Earthquakes",
        "description": "Three friends navigate motherhood, marriage, and midlife in this warm, witty novel. Just submitted, awaiting AI review.",
        "genre": "Women's Fiction",
        "content_rating": ContentRating.PG13,
        "status": EbookSubmissionStatus.SUBMITTED,
    },

    # === Yusuf Abdi (verified, trust_level=2 — trusted) ===
    {
        "author_key": "yusufabdi@example.com",
        "title": "The Map of Salt and Stars",
        "description": "A young Somali refugee traces her grandmother's journey across continents. Literary fiction that won't leave you the same.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.PG13,
        "status": EbookSubmissionStatus.APPROVED,
    },
    {
        "author_key": "yusufabdi@example.com",
        "title": "Mogadishu Mornings",
        "description": "Short stories set in Mogadishu, from the golden 1960s to the present. Vivid, tender, unflinching.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.R,
        "content_warnings": ["Violence", "War themes"],
        "status": EbookSubmissionStatus.STAFF_REVIEW,
        "ai_quality_score": 88.0,
        "ai_flagged_issues": ["Content warnings recommended for war depictions"],
    },
    {
        "author_key": "yusufabdi@example.com",
        "title": "Crossing the Gulf",
        "description": "A novel about migration, identity, and belonging. Currently in AI review.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.PG13,
        "status": EbookSubmissionStatus.AI_REVIEW,
    },
    {
        "author_key": "yusufabdi@example.com",
        "title": "Dust and Jasmine",
        "description": "Initially rejected — AI detected high similarity to a public domain work. Author claims it's a retelling and wants to appeal.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.PG,
        "status": EbookSubmissionStatus.REJECTED,
        "ai_quality_score": 42.0,
        "ai_flagged_issues": ["Public domain similarity: 82%", "Potential plagiarism flag"],
        "rejection_reason": "AI detected 82% similarity to a public-domain Somali folk tale collection. If this is an intentional retelling, please resubmit with attribution.",
    },
    {
        "author_key": "yusufabdi@example.com",
        "title": "A House in Hargeisa",
        "description": "A memoir-novel hybrid about returning to a homeland you've never seen. Staff requested revisions to the content warnings section.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.PG13,
        "status": EbookSubmissionStatus.REVISION_REQUESTED,
        "ai_quality_score": 74.0,
        "ai_flagged_issues": ["Content warnings may be insufficient for depictions of displacement"],
        "staff_review_notes": "Excellent writing. Please add content warnings for scenes of forced displacement and family separation, then resubmit.",
    },
    {
        "author_key": "yusufabdi@example.com",
        "title": "The Translator's Wife",
        "description": "Was approved and lending well, but author chose to unpublish while preparing a revised second edition.",
        "genre": "Literary Fiction",
        "content_rating": ContentRating.PG,
        "status": EbookSubmissionStatus.UNPUBLISHED,
    },

    # === Mei-Lin Torres (verified, trust_level=0 — brand new) ===
    {
        "author_key": "meilintorres@example.com",
        "title": "Abuela's Kitchen",
        "description": "A cookbook-memoir hybrid tracing three generations of Taiwanese-Guatemalan fusion recipes. In staff review after AI flagged nothing.",
        "genre": "Non-Fiction",
        "content_rating": ContentRating.G,
        "status": EbookSubmissionStatus.STAFF_REVIEW,
        "ai_quality_score": 91.0,
        "ai_flagged_issues": [],
    },
    {
        "author_key": "meilintorres@example.com",
        "title": "Night Market",
        "description": "Early draft of a food-culture travelogue. Not submitted yet.",
        "genre": "Non-Fiction",
        "content_rating": ContentRating.G,
        "status": EbookSubmissionStatus.DRAFT,
    },
]


async def seed_indie_onboarding():
    """Seed authors at every verification stage and ebooks at every review stage."""

    settings = get_settings()
    engine = create_async_engine(settings.database_url, echo=False)
    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    try:
        async with async_session() as db:
            print("=" * 60)
            print("  INDIE AUTHOR ONBOARDING — TEST DATA SEEDER")
            print("=" * 60)

            # ------------------------------------------------------------------
            # 1. Create user accounts + author profiles
            # ------------------------------------------------------------------
            author_map = {}  # email -> IndieAuthor

            for author_data in AUTHORS:
                email = author_data["email"]

                # Upsert user
                result = await db.execute(select(User).where(User.email == email))
                user = result.scalar_one_or_none()

                if not user:
                    name_parts = author_data["full_name"].rsplit(" ", 1)
                    user = User(
                        email=email,
                        first_name=name_parts[0],
                        last_name=name_parts[1] if len(name_parts) > 1 else "",
                        password_hash=hash_password("testpass123"),
                        is_active=True,
                        email_verified=True,
                    )
                    db.add(user)
                    await db.flush()
                    print(f"  + User created: {email}")
                else:
                    print(f"  . User exists:  {email}")

                # Upsert indie author
                result = await db.execute(
                    select(IndieAuthor).where(IndieAuthor.user_id == user.id)
                )
                author = result.scalar_one_or_none()

                if not author:
                    vs = author_data["verification_status"]

                    author = IndieAuthor(
                        user_id=user.id,
                        pen_name=author_data["pen_name"],
                        bio=author_data.get("bio"),
                        website_url=author_data.get("website_url"),
                        goodreads_url=author_data.get("goodreads_url"),
                        amazon_author_url=author_data.get("amazon_author_url"),
                        verification_status=vs,
                        verification_score=author_data.get("verification_score", 0.0),
                        verification_notes=author_data.get("verification_notes"),
                        trust_level=author_data.get("trust_level", 0),
                        agreement_accepted=True,
                        agreement_accepted_at=now - timedelta(days=random.randint(30, 90)),
                        agreement_version="1.0",
                    )

                    # Set verified_at for authors that passed verification
                    if vs in (
                        AuthorVerificationStatus.VERIFIED,
                        AuthorVerificationStatus.SUSPENDED,
                    ):
                        author.verified_at = now - timedelta(days=random.randint(15, 60))

                    db.add(author)
                    await db.flush()
                    status_label = vs.value.upper()
                    print(f"  + Author created: {author_data['pen_name']:20s} [{status_label}]")
                else:
                    print(f"  . Author exists:  {author_data['pen_name']}")

                author_map[email] = author

            # ------------------------------------------------------------------
            # 2. Create ebooks at various pipeline stages
            # ------------------------------------------------------------------
            print()
            ebook_count = 0

            for ebook_data in EBOOKS:
                author = author_map[ebook_data["author_key"]]
                status = ebook_data["status"]

                # Skip if already exists
                result = await db.execute(
                    select(IndieEbook).where(
                        IndieEbook.author_id == author.id,
                        IndieEbook.title == ebook_data["title"],
                    )
                )
                if result.scalar_one_or_none():
                    print(f"  . Ebook exists:  {ebook_data['title']}")
                    continue

                ebook = IndieEbook(
                    author_id=author.id,
                    title=ebook_data["title"],
                    description=ebook_data["description"],
                    genre=ebook_data.get("genre"),
                    content_rating=ebook_data.get("content_rating", ContentRating.G),
                    content_warnings=ebook_data.get("content_warnings", []),
                    submission_status=status,
                    language="en",
                    publication_year=ebook_data.get("publication_year", 2026),
                    total_copies=5,
                    borrow_duration_days=14,
                    lending_enabled=(status == EbookSubmissionStatus.APPROVED),
                )

                # Populate timestamps/fields appropriate to the status
                if status != EbookSubmissionStatus.DRAFT:
                    ebook.submitted_at = now - timedelta(days=random.randint(1, 14))

                if status in (
                    EbookSubmissionStatus.AI_REVIEW,
                    EbookSubmissionStatus.STAFF_REVIEW,
                    EbookSubmissionStatus.REVISION_REQUESTED,
                    EbookSubmissionStatus.APPROVED,
                    EbookSubmissionStatus.REJECTED,
                    EbookSubmissionStatus.UNPUBLISHED,
                ):
                    ebook.ai_quality_score = ebook_data.get("ai_quality_score", random.uniform(60, 95))
                    ebook.ai_reviewed_at = now - timedelta(days=random.randint(1, 10))
                    ebook.ai_flagged_issues = ebook_data.get("ai_flagged_issues", [])

                if status in (
                    EbookSubmissionStatus.REVISION_REQUESTED,
                    EbookSubmissionStatus.APPROVED,
                    EbookSubmissionStatus.REJECTED,
                    EbookSubmissionStatus.UNPUBLISHED,
                ):
                    ebook.staff_reviewed_at = now - timedelta(days=random.randint(1, 7))
                    ebook.staff_review_notes = ebook_data.get("staff_review_notes")

                if status == EbookSubmissionStatus.APPROVED:
                    ebook.approved_at = now - timedelta(days=random.randint(1, 30))
                    ebook.total_borrows = random.randint(5, 80)
                    ebook.current_borrows = random.randint(0, 3)
                    ebook.average_rating = round(random.uniform(3.5, 4.9), 1)
                    ebook.rating_count = random.randint(3, 40)

                if status == EbookSubmissionStatus.REJECTED:
                    ebook.rejected_at = now - timedelta(days=random.randint(1, 7))
                    ebook.rejection_reason = ebook_data.get("rejection_reason")

                if status == EbookSubmissionStatus.UNPUBLISHED:
                    ebook.approved_at = now - timedelta(days=60)
                    ebook.total_borrows = random.randint(20, 100)

                db.add(ebook)
                ebook_count += 1
                status_label = status.value.upper()
                print(f"  + Ebook created:  {ebook_data['title'][:40]:40s} [{status_label}]")

            await db.commit()

            # ------------------------------------------------------------------
            # Summary
            # ------------------------------------------------------------------
            print()
            print("=" * 60)
            print("  SEEDING COMPLETE")
            print("=" * 60)
            print()
            print("  Authors by verification status:")
            for vs in AuthorVerificationStatus:
                count = sum(
                    1 for a in AUTHORS if a["verification_status"] == vs
                )
                if count:
                    print(f"    {vs.value:12s}  {count}")
            print()
            print(f"  Ebooks created: {ebook_count}")
            print("  Ebooks by submission status:")
            for ss in EbookSubmissionStatus:
                count = sum(
                    1 for e in EBOOKS if e["status"] == ss
                )
                if count:
                    print(f"    {ss.value:20s}  {count}")
            print()
            print("  Test accounts (password: testpass123):")
            for a in AUTHORS:
                print(f"    {a['email']:35s}  {a['verification_status'].value}")
            print()
            print("=" * 60)

    except Exception as e:
        print(f"\nError during seeding: {e}")
        import traceback
        traceback.print_exc()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_indie_onboarding())
