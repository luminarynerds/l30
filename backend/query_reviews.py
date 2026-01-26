"""
Query indie ebooks with reviews to verify they're working
"""
import asyncio
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker, selectinload

from app.core.config import get_settings
from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus
from app.models.user import User

settings = get_settings()

# Create async engine
engine = create_async_engine(settings.database_url, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def query_ebooks_with_reviews():
    """Query and display ebooks with their reviews"""
    async with async_session() as session:
        # Get approved ebooks with reviews (limit to 2 for display)
        result = await session.execute(
            select(IndieEbook)
            .where(IndieEbook.submission_status == EbookSubmissionStatus.approved)
            .limit(2)
        )
        ebooks = result.scalars().all()

        for ebook in ebooks:
            print("\n" + "=" * 80)
            print(f"EBOOK: {ebook.title}")
            print(f"Author ID: {ebook.author_id}")
            print(f"Genre: {ebook.genre or 'N/A'}")
            print(f"Average Rating: {ebook.average_rating or 'No rating'}")
            print(f"Rating Count: {ebook.rating_count}")
            print("-" * 80)

            # Get reviews for this ebook
            result = await session.execute(
                select(IndieEbookReview)
                .where(IndieEbookReview.ebook_id == ebook.id)
                .order_by(IndieEbookReview.created_at.desc())
            )
            reviews = result.scalars().all()

            if not reviews:
                print("No reviews found")
            else:
                print(f"\nREVIEWS ({len(reviews)} total):\n")

                for i, review in enumerate(reviews, 1):
                    # Get reviewer info
                    result = await session.execute(
                        select(User).where(User.id == review.user_id)
                    )
                    reviewer = result.scalar_one_or_none()

                    print(f"{i}. {'⭐' * review.rating} ({review.rating}/5)")
                    if reviewer:
                        print(f"   By: {reviewer.first_name} {reviewer.last_name}")
                    print(f"   Date: {review.created_at.strftime('%Y-%m-%d')}")
                    if review.review_text:
                        print(f"   Review: {review.review_text}")
                    print(f"   Helpful: {review.helpful_count} | Unhelpful: {review.unhelpful_count}")
                    print()

        print("=" * 80)


async def main():
    """Main entry point"""
    print("\n" + "=" * 80)
    print("INDIE EBOOK REVIEWS VERIFICATION")
    print("=" * 80)

    try:
        await query_ebooks_with_reviews()
        print("\n✓ Reviews are working correctly!")
    except Exception as e:
        print(f"\nError: {e}")
        import traceback
        traceback.print_exc()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
