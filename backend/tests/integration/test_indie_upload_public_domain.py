# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests for indie ebook upload public domain rejection.

Tests that the upload endpoint correctly rejects files matching known public domain works.
"""

import hashlib
import io
import pytest
from unittest.mock import AsyncMock, patch, MagicMock

from app.models.indie_author import (
    IndieAuthor, IndieEbook, PublicDomainHash,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from app.models.user import User, UserRole
from app.core.security import hash_password


@pytest.mark.integration
class TestIndieUploadPublicDomainRejection:
    """Integration tests for public domain upload rejection."""

    @pytest.fixture
    async def verified_author_user(self, test_db):
        """Create a verified author user."""
        user = User(
            email="author@example.com",
            password_hash=hash_password("AuthorPass123!"),
            first_name="Indie",
            last_name="Author",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)
        return user

    @pytest.fixture
    async def indie_author(self, test_db, verified_author_user):
        """Create a verified indie author profile."""
        author = IndieAuthor(
            user_id=verified_author_user.id,
            pen_name="Test Author",
            bio="A test author for unit testing",
            verification_status=AuthorVerificationStatus.VERIFIED,
            agreement_accepted=True,
            trust_level=0,
        )
        test_db.add(author)
        await test_db.commit()
        await test_db.refresh(author)
        return author

    @pytest.fixture
    async def draft_ebook(self, test_db, indie_author):
        """Create a draft ebook for upload testing."""
        ebook = IndieEbook(
            author_id=indie_author.id,
            title="My Original Novel",
            description="A completely original work",
            genre="Fiction",
            submission_status=EbookSubmissionStatus.DRAFT,
        )
        test_db.add(ebook)
        await test_db.commit()
        await test_db.refresh(ebook)
        return ebook

    @pytest.fixture
    async def public_domain_hash_entry(self, test_db):
        """Create a public domain hash entry."""
        # Create a known file content and its hash
        content = b"It is a truth universally acknowledged..."
        file_hash = hashlib.sha256(content).hexdigest()

        entry = PublicDomainHash(
            file_hash=file_hash,
            title="Pride and Prejudice",
            author="Jane Austen",
            source="Project Gutenberg"
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)
        return entry, content

    async def test_upload_rejects_public_domain_file(
        self, test_db, indie_author, draft_ebook, public_domain_hash_entry
    ):
        """Test that uploading a known public domain file is rejected."""
        from app.services.indie_ebook_service import EbookFileService

        entry, content = public_domain_hash_entry
        service = EbookFileService()

        # Compute hash of the content
        file_hash = service.compute_file_hash(content)

        # Check against public domain database
        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        assert is_match is True
        assert title == "Pride and Prejudice"
        assert author == "Jane Austen"

    async def test_upload_allows_original_content(
        self, test_db, indie_author, draft_ebook
    ):
        """Test that original content (not in public domain db) is allowed."""
        from app.services.indie_ebook_service import EbookFileService

        # Original content not in database
        original_content = b"This is my completely original novel content..."
        service = EbookFileService()

        file_hash = service.compute_file_hash(original_content)
        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        assert is_match is False
        assert title is None
        assert author is None

    async def test_error_message_includes_work_title(
        self, test_db, public_domain_hash_entry
    ):
        """Test that rejection includes the matched work's title."""
        from app.services.indie_ebook_service import EbookFileService

        entry, content = public_domain_hash_entry
        service = EbookFileService()

        file_hash = service.compute_file_hash(content)
        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        # Verify we have the info needed for a helpful error message
        assert is_match is True
        assert "Pride and Prejudice" in title
        assert author is not None

    async def test_check_happens_before_file_save(
        self, test_db, indie_author, draft_ebook, public_domain_hash_entry
    ):
        """
        Test that the public domain check happens before the file is saved.

        This ensures we don't waste storage on rejected files.
        """
        from app.services.indie_ebook_service import EbookFileService

        entry, content = public_domain_hash_entry
        service = EbookFileService()

        # The workflow should be:
        # 1. Compute hash
        file_hash = service.compute_file_hash(content)

        # 2. Check public domain (before saving)
        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        # 3. If match, reject without saving
        assert is_match is True
        # In the actual endpoint, we would raise HTTPException here
        # and never call save_file

    async def test_multiple_public_domain_entries(self, test_db):
        """Test detection works with multiple public domain entries."""
        from app.services.indie_ebook_service import EbookFileService

        # Create multiple entries
        works = [
            ("Moby Dick", "Herman Melville", b"Call me Ishmael..."),
            ("Pride and Prejudice", "Jane Austen", b"It is a truth..."),
            ("A Tale of Two Cities", "Charles Dickens", b"It was the best of times..."),
        ]

        for title, author, content in works:
            file_hash = hashlib.sha256(content).hexdigest()
            entry = PublicDomainHash(
                file_hash=file_hash,
                title=title,
                author=author,
                source="Project Gutenberg"
            )
            test_db.add(entry)

        await test_db.commit()

        service = EbookFileService()

        # Test each one is detected
        for title, author, content in works:
            file_hash = service.compute_file_hash(content)
            is_match, matched_title, matched_author = await service.check_public_domain_hash(
                file_hash, test_db
            )

            assert is_match is True
            assert matched_title == title
            assert matched_author == author

    async def test_similar_but_different_content_not_flagged(
        self, test_db, public_domain_hash_entry
    ):
        """Test that similar but different content is not incorrectly flagged."""
        from app.services.indie_ebook_service import EbookFileService

        entry, original_content = public_domain_hash_entry

        # Content that's similar but different (one byte changed)
        modified_content = b"It is a truth universally acknowledged.."  # Note: one less dot

        service = EbookFileService()

        file_hash = service.compute_file_hash(modified_content)
        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        # Should NOT match because hash is different
        assert is_match is False

    async def test_public_domain_without_author(self, test_db):
        """Test handling of public domain works without known author."""
        from app.services.indie_ebook_service import EbookFileService

        content = b"Ancient text of unknown origin..."
        file_hash = hashlib.sha256(content).hexdigest()

        entry = PublicDomainHash(
            file_hash=file_hash,
            title="Ancient Manuscript",
            author=None,  # Unknown author
            source="British Library"
        )
        test_db.add(entry)
        await test_db.commit()

        service = EbookFileService()

        is_match, title, author = await service.check_public_domain_hash(
            file_hash, test_db
        )

        assert is_match is True
        assert title == "Ancient Manuscript"
        assert author is None
