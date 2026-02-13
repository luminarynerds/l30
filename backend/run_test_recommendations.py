#!/usr/bin/env python3
"""
Test script for the indie ebook recommendation system.

This script tests:
1. Collaborative filtering recommendations
2. Genre-based fallback recommendations
3. Personalized recommendations
4. Redis caching functionality
"""
import asyncio
import sys
from pathlib import Path

# Add the app directory to the path
sys.path.insert(0, str(Path(__file__).parent))

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.core.config import get_settings
from app.models.indie_author import (
    IndieEbook, IndieEbookBorrow, IndieAuthor,
    EbookSubmissionStatus, BorrowStatus
)
from app.services.recommendation_service import get_recommendation_service

settings = get_settings()


async def test_recommendations():
    """Test the recommendation system."""
    # Create async engine
    engine = create_async_engine(settings.database_url, echo=False)
    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as db:
        print("=" * 80)
        print("INDIE EBOOK RECOMMENDATION SYSTEM TEST")
        print("=" * 80)

        # Get recommendation service
        rec_service = get_recommendation_service()

        # Test 1: Find an approved ebook with borrows
        print("\n[1] Finding approved ebooks with borrows...")
        result = await db.execute(
            select(IndieEbook)
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.approved,
                IndieEbook.lending_enabled == True,
                IndieEbook.total_borrows > 0
            )
            .limit(5)
        )
        test_ebooks = result.scalars().all()

        if not test_ebooks:
            print("   No approved ebooks with borrows found. Creating test data is recommended.")
            # Find any approved ebook
            result = await db.execute(
                select(IndieEbook)
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.approved,
                    IndieEbook.lending_enabled == True
                )
                .limit(1)
            )
            test_ebook = result.scalar_one_or_none()
            if not test_ebook:
                print("   No approved ebooks found at all!")
                return
            test_ebooks = [test_ebook]

        print(f"   Found {len(test_ebooks)} test ebook(s)")

        # Test 2: Get collaborative recommendations
        print("\n[2] Testing collaborative filtering recommendations...")
        for test_ebook in test_ebooks[:3]:  # Test first 3
            print(f"\n   Ebook: '{test_ebook.title}'")
            print(f"   Total borrows: {test_ebook.total_borrows}")
            print(f"   Genre: {test_ebook.genre or 'N/A'}")

            recommendations, rec_type = await rec_service.get_recommendations_for_ebook(
                ebook_id=test_ebook.id,
                db=db,
                limit=6,
                use_cache=False  # Disable cache for first run
            )

            print(f"   Recommendation type: {rec_type}")
            print(f"   Found {len(recommendations)} recommendations:")

            for i, rec in enumerate(recommendations[:5], 1):
                print(f"      {i}. '{rec.title}' by {rec.author_pen_name}")
                print(f"         Score: {rec.score:.2f}, Borrows: {rec.borrow_count}, Rating: {rec.avg_rating or 'N/A'}")

        # Test 3: Test caching
        print("\n[3] Testing Redis caching...")
        if test_ebooks:
            test_ebook = test_ebooks[0]
            print(f"   First call (should miss cache)...")
            import time
            start = time.time()
            recommendations1, rec_type1 = await rec_service.get_recommendations_for_ebook(
                ebook_id=test_ebook.id,
                db=db,
                limit=6,
                use_cache=True
            )
            duration1 = (time.time() - start) * 1000

            print(f"   Second call (should hit cache)...")
            start = time.time()
            recommendations2, rec_type2 = await rec_service.get_recommendations_for_ebook(
                ebook_id=test_ebook.id,
                db=db,
                limit=6,
                use_cache=True
            )
            duration2 = (time.time() - start) * 1000

            print(f"   First call: {duration1:.2f}ms")
            print(f"   Second call: {duration2:.2f}ms")
            print(f"   Speedup: {duration1/duration2:.2f}x faster" if duration2 > 0 else "   Error calculating speedup")
            print(f"   Cache working: {'YES' if duration2 < duration1 * 0.5 else 'MAYBE (small dataset)'}")

        # Test 4: Find users with borrows for personalized recommendations
        print("\n[4] Testing personalized recommendations...")
        result = await db.execute(
            select(IndieEbookBorrow.user_id, func.count(IndieEbookBorrow.id).label('borrow_count'))
            .group_by(IndieEbookBorrow.user_id)
            .order_by(func.count(IndieEbookBorrow.id).desc())
            .limit(3)
        )
        top_users = result.all()

        if top_users:
            for user_id, borrow_count in top_users[:2]:  # Test first 2 users
                print(f"\n   User ID: {user_id} (borrowed {borrow_count} books)")

                recommendations = await rec_service.get_personalized_recommendations(
                    user_id=user_id,
                    db=db,
                    limit=10,
                    exclude_borrowed=True
                )

                print(f"   Found {len(recommendations)} personalized recommendations:")
                for i, rec in enumerate(recommendations[:5], 1):
                    print(f"      {i}. '{rec.title}' by {rec.author_pen_name}")
                    print(f"         Score: {rec.score:.2f}, Genre: {rec.genre or 'N/A'}")
        else:
            print("   No users with borrows found")

        # Test 5: Test genre-based fallback
        print("\n[5] Testing genre-based recommendations (fallback)...")
        # Find an ebook with a genre but few/no borrows
        result = await db.execute(
            select(IndieEbook)
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.approved,
                IndieEbook.lending_enabled == True,
                IndieEbook.genre.isnot(None),
                IndieEbook.total_borrows < 3  # Few borrows to trigger fallback
            )
            .limit(1)
        )
        low_borrow_ebook = result.scalar_one_or_none()

        if low_borrow_ebook:
            print(f"   Ebook: '{low_borrow_ebook.title}'")
            print(f"   Genre: {low_borrow_ebook.genre}")
            print(f"   Total borrows: {low_borrow_ebook.total_borrows}")

            recommendations, rec_type = await rec_service.get_recommendations_for_ebook(
                ebook_id=low_borrow_ebook.id,
                db=db,
                limit=6,
                use_cache=False
            )

            print(f"   Recommendation type: {rec_type}")
            print(f"   Found {len(recommendations)} recommendations:")
            for i, rec in enumerate(recommendations[:5], 1):
                print(f"      {i}. '{rec.title}' (Genre: {rec.genre or 'N/A'})")
        else:
            print("   No low-borrow ebooks found for fallback test")

        # Test 6: Clear cache
        print("\n[6] Testing cache clearing...")
        if test_ebooks:
            test_ebook = test_ebooks[0]
            await rec_service.clear_cache(ebook_id=test_ebook.id)
            print(f"   Cleared cache for ebook {test_ebook.id}")

        print("\n" + "=" * 80)
        print("TEST COMPLETE")
        print("=" * 80)

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(test_recommendations())
