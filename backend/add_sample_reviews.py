"""
Add sample reader reviews to approved indie ebooks
"""
import asyncio
import random
from datetime import datetime, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus
from app.models.user import User, UserRole

settings = get_settings()

# Create async engine
engine = create_async_engine(settings.database_url, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Sample review templates for BookTok/BookTube audience
REVIEW_TEMPLATES = [
    {
        "rating": 5,
        "templates": [
            "OMG I couldn't put this down! {title} absolutely consumed me. The plot twists were chef's kiss and I stayed up until 3am to finish it. Highly recommend!",
            "This book has me in a CHOKEHOLD! The characters felt so real and their chemistry was everything. Already recommending to everyone I know!",
            "Obsessed. Absolutely obsessed. {title} hit all the right notes for me. The pacing was perfect and that ending?? I need the sequel NOW.",
            "Just finished and I'm still crying. This is going straight to my favorites shelf. The emotional depth was incredible.",
            "5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.",
            "THIS is what I've been looking for! Perfect for fans of {genre}. The writing was beautiful and the story stayed with me long after I finished.",
            "Wow. Just wow. I devoured this in one sitting. The character development was *chef's kiss* and I'm emotional.",
            "No notes. Perfection. Everything I wanted and more. Adding this author to my auto-buy list!",
        ]
    },
    {
        "rating": 4,
        "templates": [
            "Really enjoyed this one! {title} kept me hooked throughout. A few minor pacing issues but overall a solid read. Would definitely recommend.",
            "4.5 stars! Loved the premise and execution. The characters were well-developed and I cared about what happened to them. Looking forward to more from this author.",
            "Great read! The plot was engaging and I enjoyed the unique take on {genre}. A couple of plot points felt rushed but still really good.",
            "This was so good! Lost a half star for a slightly predictable twist, but the journey was worth it. The writing style really worked for me.",
            "Thoroughly enjoyed this! The atmosphere was incredible and kept me turning pages. Would love to see this as a series.",
            "Really solid addition to the {genre} genre. Had me invested from start to finish with just minor quibbles.",
            "4 stars! Engaging story with compelling characters. Enjoyed it more than I expected. Definitely worth checking out.",
        ]
    },
    {
        "rating": 3,
        "templates": [
            "Decent read overall. {title} had some great moments but also some slower parts. The concept was interesting even if the execution was mixed.",
            "3.5 stars - enjoyed it but didn't love it. The premise pulled me in but the middle dragged a bit. Still glad I read it though.",
            "Mixed feelings on this one. Some aspects were really strong (loved the characters!) but the plot felt uneven. Still worth a try if the description interests you.",
            "Okay read. Had potential but didn't quite reach it for me. The world-building was good but pacing issues held it back.",
            "Average but not bad. Some really good scenes balanced by some that fell flat. Might appeal more to die-hard {genre} fans.",
        ]
    }
]

# Sample patron names (realistic first names)
PATRON_FIRST_NAMES = [
    "Emma", "Olivia", "Sophia", "Isabella", "Mia", "Charlotte", "Amelia", "Harper", "Evelyn",
    "Liam", "Noah", "Oliver", "William", "James", "Benjamin", "Lucas", "Henry", "Alexander",
    "Ava", "Emily", "Madison", "Ella", "Abigail", "Sofia", "Camila", "Aria", "Scarlett",
    "Ethan", "Mason", "Logan", "Jacob", "Jackson", "Sebastian", "Jack", "Aiden", "Samuel"
]

PATRON_LAST_NAMES = [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez",
    "Martinez", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "Thompson",
    "White", "Harris", "Clark", "Lewis", "Walker", "Hall", "Allen", "Young", "King", "Wright"
]


async def get_or_create_patron_users(session: AsyncSession, count: int = 20):
    """Get or create patron users for reviews"""
    # Check if we already have patron users
    result = await session.execute(
        select(User).where(User.role == UserRole.PATRON).limit(count)
    )
    existing_users = result.scalars().all()

    if len(existing_users) >= count:
        return existing_users[:count]

    # Create additional patron users if needed
    users = list(existing_users)
    needed = count - len(existing_users)

    for i in range(needed):
        first_name = random.choice(PATRON_FIRST_NAMES)
        last_name = random.choice(PATRON_LAST_NAMES)
        username = f"{first_name.lower()}.{last_name.lower()}{random.randint(1, 999)}"
        email = f"{username}@example.com"

        # Check if user already exists
        result = await session.execute(
            select(User).where(User.email == email)
        )
        existing = result.scalar_one_or_none()

        if not existing:
            user = User(
                email=email,
                first_name=first_name,
                last_name=last_name,
                role=UserRole.PATRON,
                is_active=True,
                hashed_password="$2b$12$dummy_hash"  # Dummy hash for sample data
            )
            session.add(user)
            users.append(user)

    await session.commit()
    return users


async def add_reviews_to_ebooks():
    """Add 2-3 realistic reviews to each approved ebook"""
    async with async_session() as session:
        # Get all approved ebooks
        result = await session.execute(
            select(IndieEbook).where(
                IndieEbook.submission_status == EbookSubmissionStatus.approved
            )
        )
        ebooks = result.scalars().all()

        if not ebooks:
            print("No approved ebooks found. Exiting.")
            return

        print(f"Found {len(ebooks)} approved ebooks")

        # Get or create patron users for reviews
        patron_users = await get_or_create_patron_users(session, count=30)
        print(f"Using {len(patron_users)} patron users for reviews")

        total_reviews_added = 0

        for ebook in ebooks:
            # Check if ebook already has reviews
            result = await session.execute(
                select(IndieEbookReview).where(IndieEbookReview.ebook_id == ebook.id)
            )
            existing_reviews = result.scalars().all()

            if existing_reviews:
                print(f"Ebook '{ebook.title}' already has {len(existing_reviews)} reviews, skipping...")
                continue

            # Add 2-3 reviews per book
            num_reviews = random.randint(2, 3)
            selected_users = random.sample(patron_users, min(num_reviews, len(patron_users)))

            print(f"\nAdding {num_reviews} reviews to '{ebook.title}'...")

            # Weight towards positive reviews (realistic for approved books)
            rating_weights = [
                (5, 0.50),  # 50% chance of 5 stars
                (4, 0.35),  # 35% chance of 4 stars
                (3, 0.15),  # 15% chance of 3 stars
            ]

            for i, user in enumerate(selected_users):
                # Select rating based on weights
                ratings = [r[0] for r in rating_weights]
                weights = [r[1] for r in rating_weights]
                rating = random.choices(ratings, weights=weights)[0]

                # Get templates for this rating
                template_group = next(t for t in REVIEW_TEMPLATES if t["rating"] == rating)
                template = random.choice(template_group["templates"])

                # Fill in template with book details
                review_text = template.format(
                    title=ebook.title,
                    genre=ebook.genre or "indie fiction"
                )

                # Create review with slightly randomized dates (within last 30 days)
                days_ago = random.randint(1, 30)
                created_at = datetime.utcnow() - timedelta(days=days_ago)

                # Add some helpful votes to make reviews feel authentic
                helpful_count = random.randint(0, 15) if rating >= 4 else random.randint(0, 5)
                unhelpful_count = random.randint(0, 2)

                review = IndieEbookReview(
                    ebook_id=ebook.id,
                    user_id=user.id,
                    rating=rating,
                    review_text=review_text,
                    helpful_count=helpful_count,
                    unhelpful_count=unhelpful_count,
                    is_approved=True,
                    created_at=created_at
                )

                session.add(review)
                total_reviews_added += 1

                print(f"  - Added {rating}-star review by {user.first_name} {user.last_name}")

            # Update ebook's average rating and count
            result = await session.execute(
                select(IndieEbookReview).where(IndieEbookReview.ebook_id == ebook.id)
            )
            all_reviews = result.scalars().all()

            if all_reviews:
                avg_rating = sum(r.rating for r in all_reviews) / len(all_reviews)
                ebook.average_rating = round(avg_rating, 2)
                ebook.rating_count = len(all_reviews)

        # Commit all reviews
        await session.commit()
        print(f"\n✓ Successfully added {total_reviews_added} reviews to {len(ebooks)} ebooks!")


async def main():
    """Main entry point"""
    print("Adding sample reader reviews to indie ebooks...")
    print("=" * 60)

    try:
        await add_reviews_to_ebooks()
        print("\n" + "=" * 60)
        print("Done!")
    except Exception as e:
        print(f"\nError: {e}")
        import traceback
        traceback.print_exc()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
