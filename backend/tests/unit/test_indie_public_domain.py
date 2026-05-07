# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for indie author public domain hash check functionality.

Tests the ability to detect and reject uploads of known public domain works.
"""

import hashlib
import pytest

from app.models.indie_author import PublicDomainHash
from app.services.indie_ebook_service import EbookFileService


@pytest.mark.unit
class TestComputeFileHash:
    """Tests for the compute_file_hash method."""

    def test_compute_hash_returns_sha256(self):
        """Test that compute_file_hash returns a valid SHA-256 hash."""
        service = EbookFileService()
        content = b"Hello, World!"

        result = service.compute_file_hash(content)

        # SHA-256 produces 64 character hex string
        assert len(result) == 64
        assert all(c in '0123456789abcdef' for c in result)

    def test_compute_hash_matches_hashlib(self):
        """Test that compute_file_hash produces the same result as hashlib."""
        service = EbookFileService()
        content = b"Test content for hashing"

        expected = hashlib.sha256(content).hexdigest()
        result = service.compute_file_hash(content)

        assert result == expected

    def test_compute_hash_different_content_different_hash(self):
        """Test that different content produces different hashes."""
        service = EbookFileService()
        content1 = b"First document content"
        content2 = b"Second document content"

        hash1 = service.compute_file_hash(content1)
        hash2 = service.compute_file_hash(content2)

        assert hash1 != hash2

    def test_compute_hash_same_content_same_hash(self):
        """Test that identical content produces identical hashes."""
        service = EbookFileService()
        content = b"Identical content"

        hash1 = service.compute_file_hash(content)
        hash2 = service.compute_file_hash(content)

        assert hash1 == hash2

    def test_compute_hash_empty_content(self):
        """Test that empty content produces a valid hash."""
        service = EbookFileService()
        content = b""

        result = service.compute_file_hash(content)

        # Empty string has a known SHA-256 hash
        expected = hashlib.sha256(b"").hexdigest()
        assert result == expected
        assert len(result) == 64

    def test_compute_hash_large_content(self):
        """Test that large content is hashed correctly."""
        service = EbookFileService()
        # 1MB of content
        content = b"x" * (1024 * 1024)

        result = service.compute_file_hash(content)

        expected = hashlib.sha256(content).hexdigest()
        assert result == expected


@pytest.mark.unit
class TestCheckPublicDomainHash:
    """Tests for the check_public_domain_hash method."""

    @pytest.fixture
    async def public_domain_entry(self, test_db):
        """Create a public domain hash entry for testing."""
        entry = PublicDomainHash(
            file_hash="abc123def456789012345678901234567890123456789012345678901234",
            title="Pride and Prejudice",
            author="Jane Austen",
            source="Project Gutenberg"
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)
        return entry

    @pytest.fixture
    async def public_domain_entry_no_author(self, test_db):
        """Create a public domain hash entry without author."""
        entry = PublicDomainHash(
            file_hash="def456abc789012345678901234567890123456789012345678901234567",
            title="Anonymous Ancient Text",
            author=None,
            source="Internet Archive"
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)
        return entry

    async def test_check_returns_match_when_hash_exists(
        self, test_db, public_domain_entry
    ):
        """Test that check returns True when hash matches a public domain work."""
        service = EbookFileService()

        is_match, title, author = await service.check_public_domain_hash(
            public_domain_entry.file_hash, test_db
        )

        assert is_match is True
        assert title == "Pride and Prejudice"
        assert author == "Jane Austen"

    async def test_check_returns_no_match_for_unknown_hash(self, test_db):
        """Test that check returns False for an unknown hash."""
        service = EbookFileService()
        unknown_hash = "9999999999999999999999999999999999999999999999999999999999999999"

        is_match, title, author = await service.check_public_domain_hash(
            unknown_hash, test_db
        )

        assert is_match is False
        assert title is None
        assert author is None

    async def test_check_returns_none_author_when_not_set(
        self, test_db, public_domain_entry_no_author
    ):
        """Test that check returns None for author when not in database."""
        service = EbookFileService()

        is_match, title, author = await service.check_public_domain_hash(
            public_domain_entry_no_author.file_hash, test_db
        )

        assert is_match is True
        assert title == "Anonymous Ancient Text"
        assert author is None

    async def test_check_with_empty_database(self, test_db):
        """Test that check works correctly with empty public_domain_hashes table."""
        service = EbookFileService()
        some_hash = "1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"

        is_match, title, author = await service.check_public_domain_hash(
            some_hash, test_db
        )

        assert is_match is False
        assert title is None
        assert author is None

    async def test_check_multiple_entries_finds_correct_one(self, test_db):
        """Test that check finds the correct entry among multiple."""
        # Create multiple entries
        entries = [
            PublicDomainHash(
                file_hash=f"hash{i}{'0' * 59}",
                title=f"Book {i}",
                author=f"Author {i}",
                source="Test Source"
            )
            for i in range(5)
        ]
        for entry in entries:
            test_db.add(entry)
        await test_db.commit()

        service = EbookFileService()

        # Search for the third entry
        is_match, title, author = await service.check_public_domain_hash(
            "hash2" + "0" * 59, test_db
        )

        assert is_match is True
        assert title == "Book 2"
        assert author == "Author 2"


@pytest.mark.unit
class TestPublicDomainHashModel:
    """Tests for the PublicDomainHash model."""

    async def test_create_public_domain_hash(self, test_db):
        """Test creating a PublicDomainHash record."""
        entry = PublicDomainHash(
            file_hash="a" * 64,
            title="Moby Dick",
            author="Herman Melville",
            source="Project Gutenberg"
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)

        assert entry.id is not None
        assert entry.file_hash == "a" * 64
        assert entry.title == "Moby Dick"
        assert entry.author == "Herman Melville"
        assert entry.source == "Project Gutenberg"
        assert entry.created_at is not None

    async def test_file_hash_is_unique(self, test_db):
        """Test that file_hash must be unique."""
        from sqlalchemy.exc import IntegrityError

        entry1 = PublicDomainHash(
            file_hash="b" * 64,
            title="Book One",
            source="Source A"
        )
        test_db.add(entry1)
        await test_db.commit()

        entry2 = PublicDomainHash(
            file_hash="b" * 64,  # Same hash
            title="Book Two",
            source="Source B"
        )
        test_db.add(entry2)

        with pytest.raises(IntegrityError):
            await test_db.commit()

    async def test_author_is_optional(self, test_db):
        """Test that author field is optional."""
        entry = PublicDomainHash(
            file_hash="c" * 64,
            title="Unknown Author Book",
            author=None,
            source="Archive.org"
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)

        assert entry.author is None
        assert entry.title == "Unknown Author Book"

    async def test_source_is_optional(self, test_db):
        """Test that source field is optional."""
        entry = PublicDomainHash(
            file_hash="d" * 64,
            title="Mystery Source Book",
            author="Some Author",
            source=None
        )
        test_db.add(entry)
        await test_db.commit()
        await test_db.refresh(entry)

        assert entry.source is None
