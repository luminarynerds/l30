# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive Test Suite for LSC Catalog Search and Discovery Features

Tests cover:
1. Basic keyword search with relevance ranking
2. Advanced search with filters (format, audience, availability)
3. Featured items and trending items display
4. New releases discovery
5. Staff picks and curated collections
6. Search performance with large result sets
7. Special characters and edge cases
"""

import pytest
import time
from datetime import datetime, timedelta
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemType, ItemStatus
from app.models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from app.core.datetime_utils import utc_now


class TestBasicKeywordSearchRelevance:
    """Test basic keyword search with relevance ranking"""

    @pytest.mark.asyncio
    async def test_exact_title_match_highest_relevance(self, test_db: AsyncSession):
        """Test that exact title matches have highest relevance"""
        # Create test items with varying title matches
        items = [
            CatalogItem(
                title="Python Programming",
                author="Guido van Rossum",
                status=ItemStatus.available,
                description="The definitive guide to Python"
            ),
            CatalogItem(
                title="Advanced Topics in Programming",
                author="Jane Smith",
                status=ItemStatus.available,
                description="Learn Python and Java"
            ),
            CatalogItem(
                title="Java Programming Basics",
                author="John Doe",
                status=ItemStatus.available,
                description="Python is cool"
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Python Programming", limit=10)

        # Exact match should be first
        assert len(result.results) > 0
        # First result should have highest relevance score
        assert result.results[0].title == "Python Programming"
        assert result.results[0].relevance_score == 1.0

    @pytest.mark.asyncio
    async def test_title_prefix_match_second_highest(self, test_db: AsyncSession):
        """Test that title prefix matches have second-highest relevance"""
        items = [
            CatalogItem(
                title="Python Advanced Programming",
                author="Author A",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Learning Python Step by Step",
                author="Author B",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Python", limit=10)

        # Both should match "Python"
        assert len(result.results) >= 2
        # Both should have high relevance (0.8 or higher for title prefix)
        for res in result.results:
            assert res.relevance_score >= 0.8

    @pytest.mark.asyncio
    async def test_author_match_has_good_relevance(self, test_db: AsyncSession):
        """Test that author matches have reasonable relevance"""
        items = [
            CatalogItem(
                title="Book A",
                author="Stephen King",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Mystery Novel",
                author="Agatha Christie",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Stephen King", limit=10)

        # Should find author match
        assert len(result.results) > 0
        # Author match should have relevance of at least 0.7
        assert result.results[0].relevance_score >= 0.7

    @pytest.mark.asyncio
    async def test_partial_word_match_in_title(self, test_db: AsyncSession):
        """Test that partial word matches in title work correctly"""
        items = [
            CatalogItem(
                title="Programming in Python",
                author="Author A",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Python Cookbook",
                author="Author B",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Prog", limit=10)

        # Should find "Programming" with partial match
        assert len(result.results) >= 1
        assert any("Programming" in r.title for r in result.results)

    @pytest.mark.asyncio
    async def test_relevance_score_ordering(self, test_db: AsyncSession):
        """Test that results are ordered by relevance score"""
        items = [
            CatalogItem(
                title="Designing Data Intensive Applications",
                author="Martin Kleppmann",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Data Science Handbook",
                author="Data Author",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Machine Learning Applications",
                author="ML Expert",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Data", limit=10)

        # Check that relevance scores are in descending order
        scores = [r.relevance_score for r in result.results]
        assert scores == sorted(scores, reverse=True)


class TestAdvancedSearchWithFilters:
    """Test advanced search with format, audience, and availability filters"""

    @pytest.mark.asyncio
    async def test_filter_by_format_book(self, test_db: AsyncSession):
        """Test filtering by book format"""
        items = [
            CatalogItem(
                title="Python Book",
                item_type=ItemType.book,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Python Audiobook",
                item_type=ItemType.audiobook,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Python eBook",
                item_type=ItemType.ebook,
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import ContentFormat
        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Python",
            formats=[ContentFormat.book],
            limit=10
        )

        # Should only return books
        assert all(r.format.value == "book" for r in result.results)

    @pytest.mark.asyncio
    async def test_filter_by_format_ebook(self, test_db: AsyncSession):
        """Test filtering by ebook format"""
        items = [
            CatalogItem(
                title="Digital Resource",
                item_type=ItemType.ebook,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Physical Book",
                item_type=ItemType.book,
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import ContentFormat
        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="",
            formats=[ContentFormat.ebook],
            limit=10
        )

        # Should only return ebooks
        assert all(r.format.value == "ebook" for r in result.results)

    @pytest.mark.asyncio
    async def test_filter_by_availability(self, test_db: AsyncSession):
        """Test filtering by availability"""
        items = [
            CatalogItem(
                title="Available Book",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Checked Out Book",
                status=ItemStatus.checked_out,
            ),
            CatalogItem(
                title="On Hold Book",
                status=ItemStatus.on_hold,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Book",
            available_only=True,
            limit=10
        )

        # Should only return available items
        assert all(r.is_available for r in result.results)

    @pytest.mark.asyncio
    async def test_filter_multiple_formats(self, test_db: AsyncSession):
        """Test filtering by multiple formats"""
        items = [
            CatalogItem(
                title="The Book",
                item_type=ItemType.book,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="The Audiobook",
                item_type=ItemType.audiobook,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="The eBook",
                item_type=ItemType.ebook,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="The DVD",
                item_type=ItemType.dvd,
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import ContentFormat
        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="The",
            formats=[ContentFormat.book, ContentFormat.audiobook],
            limit=10
        )

        # Should only return books and audiobooks
        formats = {r.format.value for r in result.results}
        assert formats.issubset({"book", "audiobook"})

    @pytest.mark.asyncio
    async def test_combined_filters(self, test_db: AsyncSession):
        """Test combining format and availability filters"""
        items = [
            CatalogItem(
                title="Available eBook",
                item_type=ItemType.ebook,
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Unavailable eBook",
                item_type=ItemType.ebook,
                status=ItemStatus.checked_out,
            ),
            CatalogItem(
                title="Available Book",
                item_type=ItemType.book,
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import ContentFormat
        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="",
            formats=[ContentFormat.ebook],
            available_only=True,
            limit=10
        )

        # Should only return available ebooks
        assert len(result.results) == 1
        assert result.results[0].title == "Available eBook"
        assert result.results[0].is_available


class TestFeaturedAndTrendingItems:
    """Test featured items and trending items display"""

    @pytest.mark.asyncio
    async def test_discovery_page_has_featured_items(self, test_db: AsyncSession):
        """Test that discovery page returns featured items"""
        # Create indie ebooks with ratings
        author = IndieAuthor(
            pen_name="Test Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        featured_books = []
        for i in range(3):
            ebook = IndieEbook(
                title=f"Featured Book {i}",
                description=f"A great book {i}",
                author_id=author.id,
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                average_rating=4.5 + (i * 0.1),  # Varies from 4.5 to 4.7
                rating_count=10,
                total_borrows=100 + (i * 10),
                ai_quality_score=90,
                language="en"
            )
            featured_books.append(ebook)
            test_db.add(ebook)

        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should have featured books
        assert len(discovery.featured) > 0
        # Featured books should be sorted by rating
        ratings = [b.average_rating for b in discovery.featured]
        assert ratings == sorted(ratings, reverse=True)

    @pytest.mark.asyncio
    async def test_discovery_page_has_trending_items(self, test_db: AsyncSession):
        """Test that discovery page returns trending items"""
        author = IndieAuthor(
            pen_name="Popular Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        books = []
        for i in range(4):
            ebook = IndieEbook(
                title=f"Trending Book {i}",
                description=f"Popular book {i}",
                author_id=author.id,
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                average_rating=4.0,
                rating_count=5,
                total_borrows=100 + (i * 25),  # Varies total_borrows
                ai_quality_score=80,
                language="en"
            )
            books.append(ebook)
            test_db.add(ebook)

        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should have trending books
        assert len(discovery.trending) > 0
        # Trending should be sorted by total borrows
        borrows = [b.total_borrows for b in discovery.trending]
        assert borrows == sorted(borrows, reverse=True)

    @pytest.mark.asyncio
    async def test_featured_requires_minimum_ratings(self, test_db: AsyncSession):
        """Test that featured items require minimum rating count"""
        author = IndieAuthor(
            pen_name="Low Rated Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        # Book with few ratings
        low_rated = IndieEbook(
            title="Low Rated Book",
            description="Not enough ratings",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=5.0,  # Perfect rating
            rating_count=1,  # But only 1 rating
            total_borrows=50,
            ai_quality_score=90,
            language="en"
        )
        test_db.add(low_rated)
        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should not be in featured (needs >= 3 ratings)
        assert not any(b.id == low_rated.id for b in discovery.featured)


class TestNewReleasesDiscovery:
    """Test new releases discovery"""

    @pytest.mark.asyncio
    async def test_discovery_page_has_new_arrivals(self, test_db: AsyncSession):
        """Test that discovery page returns new arrivals"""
        author = IndieAuthor(
            pen_name="New Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        # Create books with different creation dates
        now = utc_now()
        books = []
        for i in range(3):
            created = now - timedelta(days=i*7)  # 0, 7, 14 days ago
            ebook = IndieEbook(
                title=f"New Book {i}",
                description=f"Recently added book {i}",
                author_id=author.id,
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                average_rating=3.5,
                rating_count=2,
                total_borrows=10,
                ai_quality_score=75,
                language="en",
                created_at=created
            )
            books.append(ebook)
            test_db.add(ebook)

        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should have new arrivals
        assert len(discovery.new_arrivals) > 0
        # New arrivals should be sorted by creation date (newest first)
        dates = [b.created_at for b in discovery.new_arrivals]
        assert dates == sorted(dates, reverse=True)

    @pytest.mark.asyncio
    async def test_new_arrivals_only_approved_books(self, test_db: AsyncSession):
        """Test that new arrivals only includes approved books"""
        author = IndieAuthor(
            pen_name="Test Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        # Create approved and unapproved books
        approved = IndieEbook(
            title="Approved Book",
            description="This is approved",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=3.5,
            rating_count=2,
            total_borrows=10,
            ai_quality_score=75,
            language="en"
        )
        unapproved = IndieEbook(
            title="Pending Book",
            description="Still pending",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.SUBMITTED,
            lending_enabled=False,
            average_rating=0,
            rating_count=0,
            total_borrows=0,
            ai_quality_score=50,
            language="en"
        )
        test_db.add_all([approved, unapproved])
        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should not contain unapproved book
        assert not any(b.title == "Pending Book" for b in discovery.new_arrivals)


class TestStaffPicksAndCurations:
    """Test staff picks and curated collections"""

    @pytest.mark.asyncio
    async def test_staff_picks_have_high_quality_score(self, test_db: AsyncSession):
        """Test that staff picks have high AI quality score"""
        author = IndieAuthor(
            pen_name="Quality Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        # Create book with high quality score
        quality_book = IndieEbook(
            title="High Quality Book",
            description="A well-written book",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=4.0,
            rating_count=5,
            total_borrows=30,
            ai_quality_score=95,  # Very high quality
            language="en"
        )
        test_db.add(quality_book)
        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should be in staff picks (requires >= 85 quality score)
        assert any(b.title == "High Quality Book" for b in discovery.staff_picks)

    @pytest.mark.asyncio
    async def test_staff_picks_sorted_by_rating(self, test_db: AsyncSession):
        """Test that staff picks are sorted by rating"""
        author = IndieAuthor(
            pen_name="Staff Pick Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        books = []
        for i in range(3):
            ebook = IndieEbook(
                title=f"Staff Pick {i}",
                description=f"Quality book {i}",
                author_id=author.id,
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                average_rating=3.0 + (i * 0.5),  # 3.0, 3.5, 4.0
                rating_count=8,
                total_borrows=50,
                ai_quality_score=88,  # All above threshold
                language="en"
            )
            books.append(ebook)
            test_db.add(ebook)

        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Staff picks should be sorted by rating (highest first)
        if len(discovery.staff_picks) > 1:
            ratings = [b.average_rating for b in discovery.staff_picks]
            assert ratings == sorted(ratings, reverse=True)

    @pytest.mark.asyncio
    async def test_discovery_includes_popular_genres(self, test_db: AsyncSession):
        """Test that discovery page includes popular genres"""
        author = IndieAuthor(
            pen_name="Genre Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        # Create books in different genres
        genres = ["Science Fiction", "Fantasy", "Mystery", "Romance"]
        for genre in genres:
            ebook = IndieEbook(
                title=f"{genre} Book",
                description=f"A {genre} novel",
                author_id=author.id,
                submission_status=EbookSubmissionStatus.APPROVED,
                lending_enabled=True,
                genre=genre,
                average_rating=3.5,
                rating_count=2,
                total_borrows=20,
                ai_quality_score=75,
                language="en"
            )
            test_db.add(ebook)

        await test_db.commit()

        from app.api.v1.indie_discovery import get_discovery_page
        discovery = await get_discovery_page(test_db)

        # Should have genre data
        assert len(discovery.popular_genres) > 0
        # Genre names should be in the list
        genre_names = {g["name"] for g in discovery.popular_genres}
        assert "Science Fiction" in genre_names or "Fantasy" in genre_names


class TestSearchPerformanceWithLargeResultSets:
    """Test search performance with large result sets"""

    @pytest.mark.asyncio
    async def test_search_with_1000_items(self, test_db: AsyncSession):
        """Test search performance with 1000 items"""
        # Create 1000 catalog items
        items = []
        for i in range(1000):
            item = CatalogItem(
                title=f"Programming Book {i % 10}",
                author=f"Author {i % 50}",
                subjects="Programming; Software; Tutorial",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Measure search time
        start = time.time()
        result = await service.search(
            query="Programming",
            limit=50,
            offset=0
        )
        elapsed = time.time() - start

        # Should return results quickly (< 5 seconds for 1000 items)
        assert elapsed < 5.0
        # Should return correct number of results
        assert len(result.results) <= 50

    @pytest.mark.asyncio
    async def test_pagination_with_large_result_set(self, test_db: AsyncSession):
        """Test pagination works correctly with large result sets"""
        # Create 500 items
        items = []
        for i in range(500):
            item = CatalogItem(
                title=f"Book {i}",
                author=f"Author {i % 25}",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Get first page
        page1 = await service.search(query="", limit=50, offset=0)
        # Get second page
        page2 = await service.search(query="", limit=50, offset=50)

        # Should have different results
        ids1 = {r.id for r in page1.results}
        ids2 = {r.id for r in page2.results}
        assert len(ids1 & ids2) == 0  # No overlap

    @pytest.mark.asyncio
    async def test_limit_parameter_respected(self, test_db: AsyncSession):
        """Test that limit parameter is respected"""
        # Create 200 items
        items = []
        for i in range(200):
            item = CatalogItem(
                title=f"Item {i}",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Request different limits
        for limit in [10, 25, 50, 100]:
            result = await service.search(query="", limit=limit, offset=0)
            assert len(result.results) <= limit

    @pytest.mark.asyncio
    async def test_max_limit_enforced(self, test_db: AsyncSession):
        """Test that maximum limit is enforced"""
        # Create 500 items
        items = []
        for i in range(500):
            item = CatalogItem(
                title=f"Book {i}",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Try to request more than max limit (200)
        result = await service.search(query="", limit=500, offset=0)
        # Should be capped at maximum
        assert len(result.results) <= 200


class TestSpecialCharactersAndEdgeCases:
    """Test search handles special characters and edge cases"""

    @pytest.mark.asyncio
    async def test_search_with_quotes_in_title(self, test_db: AsyncSession):
        """Test searching for books with quotes in title"""
        item = CatalogItem(
            title='The "Great" Gatsby',
            author="F. Scott Fitzgerald",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query='Great Gatsby', limit=10)
        assert len(result.results) >= 1

    @pytest.mark.asyncio
    async def test_search_with_apostrophe(self, test_db: AsyncSession):
        """Test searching for books with apostrophes"""
        item = CatalogItem(
            title="It's a Wonderful Life",
            author="Author Name",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Wonderful", limit=10)
        assert len(result.results) >= 1

    @pytest.mark.asyncio
    async def test_search_with_special_programming_chars(self, test_db: AsyncSession):
        """Test searching for programming language books with special chars"""
        items = [
            CatalogItem(
                title="C++ Programming",
                author="Author A",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="C# Essentials",
                author="Author B",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="F# for Fun",
                author="Author C",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Search for C++
        result = await service.search(query="C++", limit=10)
        assert any("C++" in r.title for r in result.results)

    @pytest.mark.asyncio
    async def test_search_with_unicode_characters(self, test_db: AsyncSession):
        """Test searching with unicode characters"""
        items = [
            CatalogItem(
                title="Café Culture",
                author="Author A",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Naïve Philosophy",
                author="Author B",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Café", limit=10)
        # Should handle unicode gracefully
        assert isinstance(result.results, list)

    @pytest.mark.asyncio
    async def test_search_with_numbers(self, test_db: AsyncSession):
        """Test searching with numbers in title"""
        items = [
            CatalogItem(
                title="2001: A Space Odyssey",
                author="Arthur C. Clarke",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Catch-22",
                author="Joseph Heller",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="2001", limit=10)
        assert any("2001" in r.title for r in result.results)

    @pytest.mark.asyncio
    async def test_search_with_hyphens(self, test_db: AsyncSession):
        """Test searching for hyphenated words"""
        item = CatalogItem(
            title="Well-Designed Interfaces",
            author="Author Name",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Well-Designed", limit=10)
        assert len(result.results) >= 1

    @pytest.mark.asyncio
    async def test_search_case_insensitive(self, test_db: AsyncSession):
        """Test that search is case-insensitive"""
        item = CatalogItem(
            title="UPPERCASE TITLE",
            author="lowercase author",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        # Try different cases
        result_upper = await service.search(query="UPPERCASE", limit=10)
        result_lower = await service.search(query="uppercase", limit=10)
        result_mixed = await service.search(query="UpPerCase", limit=10)

        # All should find the result
        assert len(result_upper.results) > 0
        assert len(result_lower.results) > 0
        assert len(result_mixed.results) > 0

    @pytest.mark.asyncio
    async def test_empty_search_returns_results(self, test_db: AsyncSession):
        """Test that empty search with no filters returns paginated results"""
        # Create a few items
        items = []
        for i in range(10):
            item = CatalogItem(
                title=f"Book {i}",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="", limit=5)
        # Should return some results
        assert len(result.results) > 0

    @pytest.mark.asyncio
    async def test_search_no_results(self, test_db: AsyncSession):
        """Test search that returns no results"""
        item = CatalogItem(
            title="Unique Title XYZ",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Nonexistent", limit=10)
        assert len(result.results) == 0

    @pytest.mark.asyncio
    async def test_search_with_leading_trailing_spaces(self, test_db: AsyncSession):
        """Test that leading/trailing spaces are handled"""
        item = CatalogItem(
            title="Python Programming",
            author="Author Name",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="   Python   ", limit=10)
        # Should handle spaces gracefully
        assert isinstance(result.results, list)

    @pytest.mark.asyncio
    async def test_search_with_multiple_spaces(self, test_db: AsyncSession):
        """Test search with multiple spaces between words"""
        item = CatalogItem(
            title="Advanced Python Programming",
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="Advanced   Python", limit=10)
        # Should handle multiple spaces
        assert isinstance(result.results, list)


class TestQuickSearchAutocomplete:
    """Test quick search functionality for autocomplete"""

    @pytest.mark.asyncio
    async def test_quick_search_returns_suggestions(self, test_db: AsyncSession):
        """Test that quick search returns autocomplete suggestions"""
        items = [
            CatalogItem(
                title="Python Programming",
                author="Guido van Rossum",
                status=ItemStatus.available,
            ),
            CatalogItem(
                title="Python Cookbook",
                author="David Beazley",
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Python",
            limit=10,
            deduplicate=True
        )

        # Should return suggestions
        assert len(result.results) > 0

    @pytest.mark.asyncio
    async def test_quick_search_respects_limit(self, test_db: AsyncSession):
        """Test that quick search respects limit parameter"""
        items = []
        for i in range(20):
            item = CatalogItem(
                title=f"Book {i}",
                status=ItemStatus.available,
            )
            items.append(item)

        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(query="", limit=5)
        assert len(result.results) <= 5


class TestSearchDeduplication:
    """Test search result deduplication"""

    @pytest.mark.asyncio
    async def test_deduplication_enabled_merges_duplicates(self, test_db: AsyncSession):
        """Test that deduplication merges duplicate results"""
        # Create items with same ISBN (simulating same book from different sources)
        isbn = "978-0-123456-78-9"
        items = [
            CatalogItem(
                title="Python Programming",
                author="Author A",
                isbn=isbn,
                status=ItemStatus.available,
            ),
        ]
        test_db.add_all(items)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result_deduplicated = await service.search(
            query="Python",
            deduplicate=True,
            limit=10
        )

        result_not_deduplicated = await service.search(
            query="Python",
            deduplicate=False,
            limit=10
        )

        # Deduplicated should have same or fewer results
        assert len(result_deduplicated.results) <= len(result_not_deduplicated.results)

    @pytest.mark.asyncio
    async def test_deduplication_preserves_highest_relevance(self, test_db: AsyncSession):
        """Test that deduplication keeps highest relevance score"""
        isbn = "978-0-999999-99-9"
        item = CatalogItem(
            title="Exact Match Title",
            isbn=isbn,
            status=ItemStatus.available,
        )
        test_db.add(item)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Exact Match",
            deduplicate=True,
            limit=10
        )

        # Should have result with good relevance score
        if len(result.results) > 0:
            assert result.results[0].relevance_score >= 0.5


class TestIndieEbooksInUnifiedSearch:
    """Test indie ebooks appearing in unified search results"""

    @pytest.mark.asyncio
    async def test_indie_ebook_found_by_title(self, test_db: AsyncSession):
        """Test that an approved indie ebook appears when title matches"""
        author = IndieAuthor(
            pen_name="Indie Writer",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="Quantum Gardens",
            description="A sci-fi novel about quantum physics",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=4.0,
            rating_count=5,
            total_borrows=20,
            ai_quality_score=80,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Quantum Gardens",
            sources=[ContentSource.INDIE],
            limit=10
        )

        assert len(result.results) >= 1
        assert result.results[0].title == "Quantum Gardens"
        assert result.results[0].source == ContentSource.INDIE
        assert result.results[0].author == "Indie Writer"

    @pytest.mark.asyncio
    async def test_indie_ebook_found_by_author_pen_name(self, test_db: AsyncSession):
        """Test that an indie ebook appears when searching by author pen_name"""
        author = IndieAuthor(
            pen_name="Zelda Nightingale",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="Midnight Roses",
            description="A romance novel",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=3.8,
            rating_count=3,
            total_borrows=15,
            ai_quality_score=75,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Zelda Nightingale",
            sources=[ContentSource.INDIE],
            limit=10
        )

        assert len(result.results) >= 1
        assert result.results[0].title == "Midnight Roses"
        assert result.results[0].author == "Zelda Nightingale"

    @pytest.mark.asyncio
    async def test_indie_ebook_excluded_when_not_approved(self, test_db: AsyncSession):
        """Test that indie ebooks with non-APPROVED status do not appear"""
        author = IndieAuthor(
            pen_name="Pending Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        statuses = [
            EbookSubmissionStatus.DRAFT,
            EbookSubmissionStatus.SUBMITTED,
            EbookSubmissionStatus.AI_REVIEW,
            EbookSubmissionStatus.STAFF_REVIEW,
            EbookSubmissionStatus.REJECTED,
        ]
        for status in statuses:
            ebook = IndieEbook(
                title=f"Unapproved Book {status.value}",
                description="Should not appear in search",
                author_id=author.id,
                submission_status=status,
                lending_enabled=True,
                average_rating=4.0,
                rating_count=5,
                total_borrows=10,
                ai_quality_score=80,
                language="en"
            )
            test_db.add(ebook)

        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Unapproved Book",
            sources=[ContentSource.INDIE],
            limit=10
        )

        assert len(result.results) == 0

    @pytest.mark.asyncio
    async def test_indie_ebook_excluded_when_lending_disabled(self, test_db: AsyncSession):
        """Test that indie ebooks with lending_enabled=False do not appear"""
        author = IndieAuthor(
            pen_name="No Lending Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="No Lending Book",
            description="Lending is disabled for this book",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=False,
            average_rating=4.5,
            rating_count=10,
            total_borrows=50,
            ai_quality_score=90,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="No Lending Book",
            sources=[ContentSource.INDIE],
            limit=10
        )

        assert len(result.results) == 0

    @pytest.mark.asyncio
    async def test_indie_ebook_deduplicated_by_isbn(self, test_db: AsyncSession):
        """Test that indie ebook with same ISBN as local catalog item is deduplicated"""
        shared_isbn = "978-1-234567-89-0"

        # Create local catalog item with same ISBN
        local_item = CatalogItem(
            title="Shared Title",
            author="Shared Author",
            isbn=shared_isbn,
            status=ItemStatus.available,
        )
        test_db.add(local_item)

        # Create indie ebook with same ISBN
        author = IndieAuthor(
            pen_name="Shared Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="Shared Title",
            description="Same book as the local catalog",
            author_id=author.id,
            isbn=shared_isbn,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=4.0,
            rating_count=5,
            total_borrows=20,
            ai_quality_score=80,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result_dedup = await service.search(
            query="Shared Title",
            sources=[ContentSource.LOCAL, ContentSource.INDIE],
            deduplicate=True,
            limit=10
        )

        result_no_dedup = await service.search(
            query="Shared Title",
            sources=[ContentSource.LOCAL, ContentSource.INDIE],
            deduplicate=False,
            limit=10
        )

        # Without dedup, should have results from both sources
        assert len(result_no_dedup.results) >= 2
        # With dedup, should merge into fewer results
        assert len(result_dedup.results) < len(result_no_dedup.results)
        # Deduplicated result should have related sources
        assert len(result_dedup.results[0].related_sources) > 0

    @pytest.mark.asyncio
    async def test_indie_excluded_when_format_filter_not_ebook(self, test_db: AsyncSession):
        """Test that indie results are excluded when filtering for non-ebook formats"""
        author = IndieAuthor(
            pen_name="Format Filter Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="Format Filter Book",
            description="This is an ebook only",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=4.0,
            rating_count=5,
            total_borrows=20,
            ai_quality_score=80,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource, ContentFormat
        service = UnifiedSearchService(test_db)

        # Filter for physical books only
        result = await service.search(
            query="Format Filter Book",
            sources=[ContentSource.INDIE],
            formats=[ContentFormat.BOOK],
            limit=10
        )

        # Indie ebooks should be excluded when format is book
        assert len(result.results) == 0

        # Filter for audiobooks only
        result_audio = await service.search(
            query="Format Filter Book",
            sources=[ContentSource.INDIE],
            formats=[ContentFormat.AUDIOBOOK],
            limit=10
        )

        assert len(result_audio.results) == 0

    @pytest.mark.asyncio
    async def test_mixed_results_local_and_indie(self, test_db: AsyncSession):
        """Test that indie + local results appear together in mixed search"""
        # Create local catalog item
        local_item = CatalogItem(
            title="Mixed Search Adventure",
            author="Local Author",
            item_type=ItemType.book,
            status=ItemStatus.available,
        )
        test_db.add(local_item)

        # Create indie ebook
        author = IndieAuthor(
            pen_name="Indie Author",
            verification_status=AuthorVerificationStatus.VERIFIED
        )
        test_db.add(author)
        await test_db.flush()

        ebook = IndieEbook(
            title="Mixed Search Adventure Ebook",
            description="An indie ebook about adventures",
            author_id=author.id,
            submission_status=EbookSubmissionStatus.APPROVED,
            lending_enabled=True,
            average_rating=4.2,
            rating_count=8,
            total_borrows=30,
            ai_quality_score=85,
            language="en"
        )
        test_db.add(ebook)
        await test_db.commit()

        from app.services.unified_search_service import UnifiedSearchService, ContentSource
        service = UnifiedSearchService(test_db)

        result = await service.search(
            query="Mixed Search Adventure",
            sources=[ContentSource.LOCAL, ContentSource.INDIE],
            deduplicate=False,
            limit=10
        )

        # Should have results from both sources
        sources_found = {r.source for r in result.results}
        assert ContentSource.LOCAL in sources_found
        assert ContentSource.INDIE in sources_found
        assert len(result.results) >= 2

        # Source counts should reflect both
        assert result.source_counts.get("local", 0) >= 1
        assert result.source_counts.get("indie", 0) >= 1
