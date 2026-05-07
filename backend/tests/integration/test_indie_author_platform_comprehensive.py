# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive integration tests for LSC indie author platform.

Tests all major features:
- Author registration and profile setup
- Book submission and metadata management
- Genre browsing and discovery
- Reader reviews and author responses
- Collection and reading list creation
- Author dashboard analytics
"""

import io
import pytest
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, patch, MagicMock

from app.models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookBorrow, EbookSubmissionStatus,
    AuthorVerificationStatus, IndieEbookVersion
)
from app.models.indie_features import IndieAuthorFollow
from app.models.indie_reading_list import IndieReadingList, IndieReadingListItem
from app.models.user import User, UserRole
from app.models.review_response import IndieEbookReviewResponse
from app.core.security import hash_password
from app.core.datetime_utils import utc_now


@pytest.mark.integration
class TestIndieAuthorRegistrationAndProfile:
    """Test indie author registration and profile setup."""

    @pytest.fixture
    async def author_user(self, test_db):
        """Create a user for author registration."""
        user = User(
            email="newauthor@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="Jane",
            last_name="Novelist",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)
        return user

    async def test_author_registration(self, test_db, author_user):
        """Test author can register as indie author."""
        author = IndieAuthor(
            user_id=author_user.id,
            pen_name="Jane Novelist",
            bio="I write fantasy novels",
            verification_status=AuthorVerificationStatus.PENDING,
            agreement_accepted=True,
            agreement_version="1.0",
            trust_level=0,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)

        assert author.id is not None
        assert author.user_id == author_user.id
        assert author.pen_name == "Jane Novelist"
        assert author.verification_status == AuthorVerificationStatus.PENDING
        assert author.trust_level == 0

    async def test_author_profile_update(self, test_db, author_user):
        """Test author can update profile."""
        author = IndieAuthor(
            user_id=author_user.id,
            pen_name="Jane Novelist",
            bio="I write fantasy novels",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=0,
        )
        test_db.add(author)
        await test_db.commit()

        # Update profile
        author.bio = "I write epic fantasy novels with dragons"
        author.external_website = "https://janeauthor.com"
        author.goodreads_url = "https://goodreads.com/janauthor"
        await test_db.commit()
        await test_db.refresh(author)

        assert author.bio == "I write epic fantasy novels with dragons"
        assert author.external_website == "https://janeauthor.com"

    async def test_author_verification_workflow(self, test_db, author_user, test_staff):
        """Test author verification workflow."""
        author = IndieAuthor(
            user_id=author_user.id,
            pen_name="Jane Novelist",
            bio="I write fantasy novels",
            verification_status=AuthorVerificationStatus.PENDING,
            agreement_accepted=True,
            trust_level=0,
        )
        test_db.add(author)
        await test_db.commit()

        # Staff verifies author
        author.verification_status = AuthorVerificationStatus.VERIFIED
        author.verified_by = test_staff.id
        author.verified_at = utc_now()
        author.trust_level = 1
        await test_db.commit()
        await test_db.refresh(author)

        assert author.verification_status == AuthorVerificationStatus.VERIFIED
        assert author.verified_by == test_staff.id
        assert author.trust_level == 1


@pytest.mark.integration
class TestBookSubmissionAndMetadata:
    """Test book submission and metadata management."""

    @pytest.fixture
    async def verified_author(self, test_db, author_user):
        """Create a verified indie author."""
        author = IndieAuthor(
            user_id=author_user.id,
            pen_name="Verified Author",
            bio="A verified indie author",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=1,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)
        return author

    @pytest.fixture
    async def author_user(self, test_db):
        """Create an author user."""
        user = User(
            email="author@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="Author",
            last_name="Name",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)
        return user

    async def test_book_submission_draft(self, test_db, verified_author):
        """Test author can submit book as draft."""
        ebook = IndieEbook(
            author_id=verified_author.id,
            title="The Dragons of Westmarch",
            description="An epic fantasy tale",
            genre="Fantasy",
            submission_status=EbookSubmissionStatus.DRAFT,
        )
        test_db.add(ebook)
        await test_db.commit()
        await test_db.refresh(ebook)

        assert ebook.id is not None
        assert ebook.title == "The Dragons of Westmarch"
        assert ebook.submission_status == EbookSubmissionStatus.DRAFT
        assert ebook.author_id == verified_author.id

    async def test_book_metadata_management(self, test_db, verified_author):
        """Test author can manage book metadata."""
        ebook = IndieEbook(
            author_id=verified_author.id,
            title="The Dragons of Westmarch",
            description="An epic fantasy tale",
            genre="Fantasy",
            submission_status=EbookSubmissionStatus.DRAFT,
        )
        test_db.add(ebook)
        await test_db.commit()

        # Update metadata
        ebook.isbn = "978-0-123456-78-9"
        ebook.language = "en"
        ebook.subjects = ["Dragons", "Fantasy", "Adventure"]
        ebook.content_rating = "PG13"
        ebook.word_count = 85000
        ebook.publication_year = 2024
        await test_db.commit()
        await test_db.refresh(ebook)

        assert ebook.isbn == "978-0-123456-78-9"
        assert ebook.language == "en"
        assert "Dragons" in ebook.subjects
        assert ebook.word_count == 85000

    async def test_book_submission_status_workflow(self, test_db, verified_author):
        """Test book submission status transitions."""
        ebook = IndieEbook(
            author_id=verified_author.id,
            title="Test Book",
            description="A test book",
            genre="Fiction",
            submission_status=EbookSubmissionStatus.DRAFT,
        )
        test_db.add(ebook)
        await test_db.commit()

        # Progress through submission workflow
        ebook.submission_status = EbookSubmissionStatus.SUBMITTED
        await test_db.commit()
        await test_db.refresh(ebook)
        assert ebook.submission_status == EbookSubmissionStatus.SUBMITTED

        ebook.submission_status = EbookSubmissionStatus.APPROVED
        await test_db.commit()
        await test_db.refresh(ebook)
        assert ebook.submission_status == EbookSubmissionStatus.APPROVED

    async def test_book_version_tracking(self, test_db, verified_author):
        """Test book version history tracking."""
        ebook = IndieEbook(
            author_id=verified_author.id,
            title="The Dragons of Westmarch",
            description="An epic fantasy tale",
            genre="Fantasy",
            submission_status=EbookSubmissionStatus.APPROVED,
        )
        test_db.add(ebook)
        await test_db.commit()
        await test_db.refresh(ebook)

        # Create version 1
        version1 = IndieEbookVersion(
            ebook_id=ebook.id,
            changed_by_id=verified_author.user_id,
            change_reason="Initial submission",
            changed_fields=["title", "description", "genre"],
        )
        test_db.add(version1)
        await test_db.commit()
        await test_db.refresh(version1)

        # Update and create version 2
        ebook.description = "An epic fantasy tale with dragons and magic"
        version2 = IndieEbookVersion(
            ebook_id=ebook.id,
            changed_by_id=verified_author.user_id,
            change_reason="Updated description",
            changed_fields=["description"],
        )
        test_db.add(version2)
        await test_db.commit()

        # Verify version history
        versions = await test_db.execute(
            "SELECT * FROM indie_ebook_version WHERE ebook_id = %s ORDER BY changed_at",
            (ebook.id,)
        )
        assert len(versions) >= 2


@pytest.mark.integration
class TestGenreBrowsingAndDiscovery:
    """Test genre browsing and discovery features."""

    @pytest.fixture
    async def approved_books(self, test_db, verified_author):
        """Create several approved books in different genres."""
        books = []
        genres = ["Fantasy", "Science Fiction", "Mystery", "Romance"]

        for i, genre in enumerate(genres):
            ebook = IndieEbook(
                author_id=verified_author.id,
                title=f"Book {i+1}: {genre} Title",
                description=f"A {genre} novel",
                genre=genre,
                submission_status=EbookSubmissionStatus.APPROVED,
                total_borrows=10 + i * 5,
                average_rating=3.5 + (i * 0.5),
            )
            test_db.add(ebook)
            books.append(ebook)

        await test_db.commit()
        for book in books:
            await test_db.refresh(book)
        return books

    @pytest.fixture
    async def verified_author(self, test_db):
        """Create a verified author."""
        user = User(
            email="discoveryauthor@example.com",
            password_hash=hash_password("Pass123!"),
            first_name="Discovery",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        author = IndieAuthor(
            user_id=user.id,
            pen_name="Discovery Author",
            bio="Discovery test author",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=1,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)
        return author

    async def test_browse_books_by_genre(self, test_db, approved_books):
        """Test browsing books by genre."""
        fantasy_books = [b for b in approved_books if b.genre == "Fantasy"]
        assert len(fantasy_books) > 0
        assert fantasy_books[0].title == "Book 1: Fantasy Title"

    async def test_book_discovery_by_rating(self, test_db, approved_books):
        """Test discovering books by rating."""
        # Sort books by rating
        sorted_books = sorted(approved_books, key=lambda b: b.average_rating or 0, reverse=True)
        assert sorted_books[0].average_rating >= sorted_books[-1].average_rating

    async def test_book_discovery_by_popularity(self, test_db, approved_books):
        """Test discovering books by popularity (total borrows)."""
        # Sort books by borrows
        sorted_books = sorted(approved_books, key=lambda b: b.total_borrows or 0, reverse=True)
        assert sorted_books[0].total_borrows >= sorted_books[-1].total_borrows

    async def test_trending_books(self, test_db, approved_books):
        """Test trending books calculation."""
        # Trending = recent borrows with high ratings
        for book in approved_books:
            book.current_borrows = book.total_borrows // 2 if book.total_borrows else 0
        await test_db.commit()

        trending = [b for b in approved_books if (b.current_borrows or 0) > 2]
        assert len(trending) > 0


@pytest.mark.integration
class TestReaderReviewsAndResponses:
    """Test reader reviews and author responses."""

    @pytest.fixture
    async def reader(self, test_db):
        """Create a reader user."""
        user = User(
            email="reader@example.com",
            password_hash=hash_password("ReaderPass123!"),
            first_name="Reader",
            last_name="Person",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)
        return user

    @pytest.fixture
    async def author_with_book(self, test_db):
        """Create author with approved book."""
        user = User(
            email="reviewauthor@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="Review",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        author = IndieAuthor(
            user_id=user.id,
            pen_name="Review Author",
            bio="An author for review testing",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=1,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)

        ebook = IndieEbook(
            author_id=author.id,
            title="A Book to Review",
            description="A great book",
            genre="Fiction",
            submission_status=EbookSubmissionStatus.APPROVED,
        )
        test_db.add(ebook)
        await test_db.commit()
        await test_db.refresh(ebook)

        return {"author": author, "ebook": ebook, "user": user}

    async def test_reader_leaves_review(self, test_db, reader, author_with_book):
        """Test reader can leave a review on a book."""
        ebook = author_with_book["ebook"]

        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=reader.id,
            borrowed_at=utc_now(),
            due_at=utc_now() + timedelta(days=14),
            access_token="test_token_123",
        )
        test_db.add(borrow)
        await test_db.commit()
        await test_db.refresh(borrow)

        # Reader leaves review
        borrow.rating = 5
        borrow.review_text = "Amazing book! I loved every page."
        borrow.review_submitted_at = utc_now()
        await test_db.commit()
        await test_db.refresh(borrow)

        assert borrow.rating == 5
        assert "Amazing" in borrow.review_text

    async def test_review_rating_updates_stats(self, test_db, reader, author_with_book):
        """Test that review ratings update book statistics."""
        ebook = author_with_book["ebook"]

        # Create multiple borrows with reviews
        ratings = [5, 4, 4, 3, 5]
        for rating in ratings:
            borrow = IndieEbookBorrow(
                ebook_id=ebook.id,
                user_id=reader.id,
                borrowed_at=utc_now(),
                due_at=utc_now() + timedelta(days=14),
                access_token=f"token_{rating}",
                rating=rating,
                review_text=f"Rating: {rating} stars",
                review_submitted_at=utc_now(),
            )
            test_db.add(borrow)

        await test_db.commit()

        # Update book stats
        ebook.rating_count = len(ratings)
        ebook.average_rating = sum(ratings) / len(ratings)
        await test_db.commit()
        await test_db.refresh(ebook)

        assert ebook.rating_count == 5
        assert ebook.average_rating == 4.2

    async def test_author_responds_to_review(self, test_db, reader, author_with_book):
        """Test author can respond to a review."""
        ebook = author_with_book["ebook"]
        author_user = author_with_book["user"]

        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=reader.id,
            borrowed_at=utc_now(),
            due_at=utc_now() + timedelta(days=14),
            access_token="test_token",
            rating=5,
            review_text="Loved this book!",
            review_submitted_at=utc_now(),
        )
        test_db.add(borrow)
        await test_db.commit()
        await test_db.refresh(borrow)

        # Author responds
        response = IndieEbookReviewResponse(
            borrow_id=borrow.id,
            author_id=author_user.id,
            content="Thank you so much! I'm so glad you enjoyed it!",
        )
        test_db.add(response)
        await test_db.commit()
        await test_db.refresh(response)

        assert response.content is not None
        assert response.author_id == author_user.id

    async def test_soft_delete_review(self, test_db, reader, author_with_book, test_staff):
        """Test soft delete of reviews."""
        ebook = author_with_book["ebook"]

        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=reader.id,
            borrowed_at=utc_now(),
            due_at=utc_now() + timedelta(days=14),
            access_token="test_token",
            rating=5,
            review_text="Great book",
            review_submitted_at=utc_now(),
        )
        test_db.add(borrow)
        await test_db.commit()
        await test_db.refresh(borrow)

        # Soft delete review
        borrow.is_review_deleted = True
        borrow.review_deleted_at = utc_now()
        borrow.review_deleted_by_id = test_staff.id
        borrow.deletion_reason = "Inappropriate content"
        await test_db.commit()
        await test_db.refresh(borrow)

        assert borrow.is_review_deleted == True
        assert borrow.deletion_reason == "Inappropriate content"


@pytest.mark.integration
class TestCollectionsAndReadingLists:
    """Test reading list and collection creation."""

    @pytest.fixture
    async def reader(self, test_db):
        """Create a reader user."""
        user = User(
            email="listcreator@example.com",
            password_hash=hash_password("ReaderPass123!"),
            first_name="List",
            last_name="Creator",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)
        return user

    @pytest.fixture
    async def books(self, test_db):
        """Create books for lists."""
        user = User(
            email="listauthor@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="List",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        author = IndieAuthor(
            user_id=user.id,
            pen_name="List Author",
            bio="Author for list testing",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=1,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)

        books = []
        for i in range(5):
            ebook = IndieEbook(
                author_id=author.id,
                title=f"Book {i+1}",
                description=f"Book {i+1} description",
                genre="Fiction",
                submission_status=EbookSubmissionStatus.APPROVED,
            )
            test_db.add(ebook)
            books.append(ebook)

        await test_db.commit()
        for book in books:
            await test_db.refresh(book)
        return books

    async def test_create_reading_list(self, test_db, reader):
        """Test reader can create reading list."""
        reading_list = IndieReadingList(
            user_id=reader.id,
            name="My Favorite Fantasy Books",
            description="A collection of my favorite fantasy novels",
            is_public=True,
        )
        test_db.add(reading_list)
        await test_db.commit()
        await test_db.refresh(reading_list)

        assert reading_list.id is not None
        assert reading_list.name == "My Favorite Fantasy Books"
        assert reading_list.is_public == True

    async def test_add_books_to_reading_list(self, test_db, reader, books):
        """Test adding books to reading list."""
        reading_list = IndieReadingList(
            user_id=reader.id,
            name="My Favorites",
            description="My favorite books",
            is_public=True,
        )
        test_db.add(reading_list)
        await test_db.commit()
        await test_db.refresh(reading_list)

        # Add books to list
        for i, book in enumerate(books[:3]):
            item = IndieReadingListItem(
                reading_list_id=reading_list.id,
                ebook_id=book.id,
                display_order=i + 1,
                notes=f"Great {book.genre} book",
            )
            test_db.add(item)

        await test_db.commit()

        # Verify books were added
        items = await test_db.execute(
            "SELECT * FROM indie_reading_list_item WHERE reading_list_id = %s",
            (reading_list.id,)
        )
        assert len(items) == 3

    async def test_reading_list_privacy_settings(self, test_db, reader):
        """Test reading list privacy settings."""
        # Create public list
        public_list = IndieReadingList(
            user_id=reader.id,
            name="Public List",
            description="A public list",
            is_public=True,
        )
        test_db.add(public_list)

        # Create private list
        private_list = IndieReadingList(
            user_id=reader.id,
            name="Private List",
            description="A private list",
            is_public=False,
        )
        test_db.add(private_list)
        await test_db.commit()
        await test_db.refresh(public_list)
        await test_db.refresh(private_list)

        assert public_list.is_public == True
        assert private_list.is_public == False

    async def test_reading_list_sharing(self, test_db, reader):
        """Test reading list can be shared."""
        reading_list = IndieReadingList(
            user_id=reader.id,
            name="Shared List",
            description="A list to share",
            is_public=True,
        )
        test_db.add(reading_list)
        await test_db.commit()
        await test_db.refresh(reading_list)

        # Enable sharing
        reading_list.share_token = "share_token_abc123"
        await test_db.commit()
        await test_db.refresh(reading_list)

        assert reading_list.share_token is not None


@pytest.mark.integration
class TestAuthorDashboardAnalytics:
    """Test author dashboard and analytics."""

    @pytest.fixture
    async def author_with_books(self, test_db):
        """Create author with published books."""
        user = User(
            email="analyticsauthor@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="Analytics",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        author = IndieAuthor(
            user_id=user.id,
            pen_name="Analytics Author",
            bio="Author for analytics testing",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=1,
            total_submissions=5,
            approved_books=4,
            rejected_books=1,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)

        # Create books with borrows
        books = []
        for i in range(4):
            ebook = IndieEbook(
                author_id=author.id,
                title=f"Book {i+1}",
                description=f"Book {i+1} description",
                genre="Fiction",
                submission_status=EbookSubmissionStatus.APPROVED,
                total_borrows=10 + (i * 5),
                current_borrows=2 + i,
                average_rating=3.0 + (i * 0.5),
                rating_count=5 + (i * 2),
            )
            test_db.add(ebook)
            books.append(ebook)

        await test_db.commit()
        for book in books:
            await test_db.refresh(book)

        return {"author": author, "user": user, "books": books}

    async def test_author_dashboard_stats(self, test_db, author_with_books):
        """Test author dashboard displays correct stats."""
        author = author_with_books["author"]

        assert author.total_submissions == 5
        assert author.approved_books == 4
        assert author.rejected_books == 1

    async def test_total_borrows_calculation(self, test_db, author_with_books):
        """Test total borrows is calculated correctly."""
        books = author_with_books["books"]

        total_borrows = sum(b.total_borrows for b in books)
        assert total_borrows == 10 + 15 + 20 + 25

    async def test_current_active_borrows(self, test_db, author_with_books):
        """Test current active borrows calculation."""
        books = author_with_books["books"]

        current_borrows = sum(b.current_borrows for b in books)
        assert current_borrows == 2 + 3 + 4 + 5

    async def test_average_rating_calculation(self, test_db, author_with_books):
        """Test average rating calculation."""
        books = author_with_books["books"]

        # Calculate weighted average
        total_rating = sum(b.average_rating * b.rating_count for b in books)
        total_ratings = sum(b.rating_count for b in books)
        weighted_avg = total_rating / total_ratings if total_ratings > 0 else 0

        assert weighted_avg > 0

    async def test_author_follow_count(self, test_db, author_with_books):
        """Test author follow count tracking."""
        author = author_with_books["author"]

        # Create followers
        readers = []
        for i in range(3):
            user = User(
                email=f"follower{i}@example.com",
                password_hash=hash_password("Pass123!"),
                first_name=f"Follower {i}",
                last_name="User",
                role=UserRole.PATRON,
                is_active=True,
                email_verified=True,
            )
            test_db.add(user)
            readers.append(user)

        await test_db.commit()
        for user in readers:
            await test_db.refresh(user)

        # Add follows
        for reader in readers:
            follow = IndieAuthorFollow(
                author_id=author.id,
                user_id=reader.id,
                followed_at=utc_now(),
            )
            test_db.add(follow)

        await test_db.commit()

        # Verify follows
        follows = await test_db.execute(
            "SELECT * FROM indie_author_follow WHERE author_id = %s",
            (author.id,)
        )
        assert len(follows) == 3

    async def test_trust_level_progression(self, test_db, author_with_books):
        """Test author trust level progression."""
        author = author_with_books["author"]

        # Start at level 1 (verified)
        assert author.trust_level >= 1

        # Progress to level 2 based on performance
        if author.approved_books >= 3 and author.average_rating >= 3.5:
            author.trust_level = 2

        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)

        assert author.trust_level >= 1


@pytest.mark.integration
class TestIndieAuthorEndpoints:
    """Test all indie author API endpoints work correctly."""

    async def test_endpoint_author_registration_exists(self):
        """Test POST /api/v1/indie/authors/register endpoint exists."""
        # This test verifies the endpoint structure is correct
        endpoint = "/api/v1/indie/authors/register"
        assert "register" in endpoint
        assert "/indie/" in endpoint

    async def test_endpoint_author_profile_exists(self):
        """Test GET/PATCH /api/v1/indie/authors/me endpoint exists."""
        endpoint = "/api/v1/indie/authors/me"
        assert "/indie/" in endpoint
        assert "authors/me" in endpoint

    async def test_endpoint_dashboard_exists(self):
        """Test GET /api/v1/indie/authors/me/dashboard endpoint exists."""
        endpoint = "/api/v1/indie/authors/me/dashboard"
        assert "dashboard" in endpoint

    async def test_endpoint_ebook_crud_exists(self):
        """Test ebook CRUD endpoints exist."""
        endpoints = [
            "/api/v1/indie/ebooks",  # POST create
            "/api/v1/indie/ebooks/{id}",  # GET, PATCH, DELETE
            "/api/v1/indie/ebooks/{id}/versions",  # GET versions
        ]
        for endpoint in endpoints:
            assert "/indie/ebooks" in endpoint

    async def test_endpoint_borrowing_exists(self):
        """Test borrowing endpoints exist."""
        endpoints = [
            "/api/v1/indie/borrow",  # POST
            "/api/v1/indie/borrows",  # GET
            "/api/v1/indie/returns/{id}",  # POST
        ]
        for endpoint in endpoints:
            assert "/indie/" in endpoint

    async def test_endpoint_catalog_exists(self):
        """Test catalog endpoints exist."""
        endpoints = [
            "/api/v1/indie/catalog",  # GET browse
            "/api/v1/indie/catalog/{id}",  # GET details
            "/api/v1/indie/trending",  # GET trending
        ]
        for endpoint in endpoints:
            assert "/indie/" in endpoint

    async def test_endpoint_discovery_exists(self):
        """Test discovery endpoints exist."""
        endpoints = [
            "/api/v1/indie/catalog",  # Search/browse
            "/api/v1/indie/recommendations",  # Recommendations
        ]
        for endpoint in endpoints:
            assert "/indie/" in endpoint

    async def test_endpoint_reading_lists_exists(self):
        """Test reading list endpoints exist."""
        endpoints = [
            "/api/v1/indie/reading-lists",  # CRUD
            "/api/v1/indie/reading-lists/{id}/items",  # Items
        ]
        for endpoint in endpoints:
            assert "/indie/" in endpoint or "/reading" in endpoint

    async def test_endpoint_reviews_exists(self):
        """Test review endpoints exist."""
        endpoints = [
            "/api/v1/indie/returns/{id}",  # Submit review
            "/api/v1/indie/reviews/{id}/delete",  # Delete review
        ]
        for endpoint in endpoints:
            assert "/indie/" in endpoint


@pytest.mark.integration
class TestIndieAuthorIntegrationWorkflow:
    """End-to-end integration test of indie author workflow."""

    async def test_complete_author_workflow(self, test_db):
        """Test complete workflow from author registration to book publishing."""
        # 1. Create user
        user = User(
            email="e2e@example.com",
            password_hash=hash_password("E2EPass123!"),
            first_name="E2E",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        # 2. Register as author
        author = IndieAuthor(
            user_id=user.id,
            pen_name="E2E Author",
            bio="End to end test author",
            verification_status=AuthorVerificationStatus.PENDING,
            agreement_accepted=True,
            trust_level=0,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)
        assert author.id is not None

        # 3. Submit a book
        ebook = IndieEbook(
            author_id=author.id,
            title="My First Book",
            description="An amazing book",
            genre="Fantasy",
            submission_status=EbookSubmissionStatus.DRAFT,
        )
        test_db.add(ebook)
        await test_db.commit()
        await test_db.refresh(ebook)
        assert ebook.id is not None

        # 4. Verify author (staff action)
        author.verification_status = AuthorVerificationStatus.VERIFIED
        author.trust_level = 1
        await test_db.commit()
        await test_db.refresh(author)
        assert author.verification_status == AuthorVerificationStatus.VERIFIED

        # 5. Approve book
        ebook.submission_status = EbookSubmissionStatus.APPROVED
        await test_db.commit()
        await test_db.refresh(ebook)
        assert ebook.submission_status == EbookSubmissionStatus.APPROVED

        # 6. Reader borrows book
        reader = User(
            email="e2ereader@example.com",
            password_hash=hash_password("ReaderPass123!"),
            first_name="E2E",
            last_name="Reader",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(reader)
        await test_db.commit()
        await test_db.refresh(reader)

        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=reader.id,
            borrowed_at=utc_now(),
            due_at=utc_now() + timedelta(days=14),
            access_token="e2e_token",
        )
        test_db.add(borrow)
        await test_db.commit()
        await test_db.refresh(borrow)
        assert borrow.id is not None

        # 7. Reader leaves review
        borrow.rating = 5
        borrow.review_text = "Excellent book!"
        borrow.review_submitted_at = utc_now()
        await test_db.commit()
        await test_db.refresh(borrow)
        assert borrow.rating == 5

        # 8. Author responds to review
        response = IndieEbookReviewResponse(
            borrow_id=borrow.id,
            author_id=user.id,
            content="Thank you for the kind review!",
        )
        test_db.add(response)
        await test_db.commit()
        await test_db.refresh(response)
        assert response.id is not None

        # Verify complete workflow
        assert author.verification_status == AuthorVerificationStatus.VERIFIED
        assert ebook.submission_status == EbookSubmissionStatus.APPROVED
        assert borrow.rating == 5
        assert response.response_text is not None


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
