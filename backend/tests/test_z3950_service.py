"""
TDD Tests for Z39.50 Cataloging Service

Tests the Z39.50 service for searching library catalogs and importing MARC records.
These tests follow TDD principles - write tests first, implement service second.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem


class TestZ3950Search:
    """Test Z39.50 search functionality"""

    @pytest.mark.asyncio
    async def test_searches_library_of_congress_by_isbn(self, test_db: AsyncSession):
        """Test searching Library of Congress by ISBN"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Mock Z39.50 connection
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_query = MagicMock()
            mock_conn.return_value.search.return_value = [mock_marc_record()]

            results = await service.search_by_isbn("978-0-123456-78-9", source="loc")

            assert len(results) > 0
            assert results[0]["isbn"] == "9780123456789"
            assert results[0]["title"] is not None

    @pytest.mark.asyncio
    async def test_searches_by_title(self, test_db: AsyncSession):
        """Test searching by title"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Mock Z39.50 connection
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.return_value = [
                mock_marc_record(title="Test Book Title"),
                mock_marc_record(title="Another Test Book"),
            ]

            results = await service.search_by_title("Test Book", source="loc")

            assert len(results) == 2
            assert "Test Book" in results[0]["title"]

    @pytest.mark.asyncio
    async def test_searches_by_author(self, test_db: AsyncSession):
        """Test searching by author"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Mock Z39.50 connection
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.return_value = [
                mock_marc_record(author="Smith, John"),
            ]

            results = await service.search_by_author("Smith, John", source="loc")

            assert len(results) > 0
            assert "Smith" in results[0]["author"]

    @pytest.mark.asyncio
    async def test_returns_multiple_results_when_applicable(self, test_db: AsyncSession):
        """Test that multiple results are returned when applicable"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Mock Z39.50 connection with multiple results
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.return_value = [
                mock_marc_record(title="Book 1"),
                mock_marc_record(title="Book 2"),
                mock_marc_record(title="Book 3"),
            ]

            results = await service.search_by_title("Test", source="loc")

            assert len(results) == 3


class TestMARCParsing:
    """Test MARC record parsing functionality"""

    @pytest.mark.asyncio
    async def test_parses_marc_records_correctly(self, test_db: AsyncSession):
        """Test that MARC records are parsed correctly"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Create mock MARC record
        marc_record = mock_marc_record(
            title="Complete MARC Record",
            author="Author, Test",
            isbn="9780123456789",
            publisher="Test Publisher",
            year="2024",
        )

        parsed = service.parse_marc_record(marc_record)

        assert parsed["title"] == "Complete MARC Record"
        assert parsed["author"] == "Author, Test"
        assert parsed["isbn"] == "9780123456789"
        assert parsed["publisher"] == "Test Publisher"
        assert parsed["publication_year"] == 2024

    @pytest.mark.asyncio
    async def test_maps_marc_fields_to_catalog_item_fields(self, test_db: AsyncSession):
        """Test that MARC fields are mapped to catalog item fields"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Create mock MARC record with various fields
        marc_record = mock_marc_record(
            title="Test Book: A Subtitle",
            author="Smith, Jane",
            isbn="9780123456789",
            publisher="Test Press",
            year="2023",
            call_number="813.54 SMI",
            dewey="813.54",
            lc_class="PS3569.M5",
            subjects=["Fiction", "Adventure", "Mystery"],
        )

        parsed = service.parse_marc_record(marc_record)

        # Verify all fields mapped
        assert parsed["title"] == "Test Book: A Subtitle"
        assert parsed["author"] == "Smith, Jane"
        assert parsed["isbn"] == "9780123456789"
        assert parsed["publisher"] == "Test Press"
        assert parsed["publication_year"] == 2023
        assert parsed["call_number"] == "813.54 SMI"
        assert parsed["dewey_decimal"] == "813.54"
        assert parsed["lc_classification"] == "PS3569.M5"
        assert "Fiction" in parsed["subjects"]

    @pytest.mark.asyncio
    async def test_handles_missing_marc_fields_gracefully(self, test_db: AsyncSession):
        """Test that missing MARC fields are handled gracefully"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Create minimal MARC record
        marc_record = mock_marc_record(title="Minimal Record")

        parsed = service.parse_marc_record(marc_record)

        # Should have title, but other fields can be None
        assert parsed["title"] == "Minimal Record"
        assert "author" in parsed
        assert "isbn" in parsed

    @pytest.mark.asyncio
    async def test_extracts_multiple_subjects(self, test_db: AsyncSession):
        """Test that multiple subject headings are extracted"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        marc_record = mock_marc_record(
            title="Multi-Subject Book",
            subjects=["Fiction", "Adventure", "Science Fiction", "Dystopian"],
        )

        parsed = service.parse_marc_record(marc_record)

        assert isinstance(parsed["subjects"], str)
        # Subjects should be semicolon-delimited
        assert "Fiction" in parsed["subjects"]
        assert "Adventure" in parsed["subjects"]
        assert "Science Fiction" in parsed["subjects"]


class TestZ3950ErrorHandling:
    """Test Z39.50 error handling"""

    @pytest.mark.asyncio
    async def test_handles_no_results_gracefully(self, test_db: AsyncSession):
        """Test that no results are handled gracefully"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Mock Z39.50 connection with no results
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.return_value = []

            results = await service.search_by_isbn("000-0-000000-00-0", source="loc")

            assert results == []

    @pytest.mark.asyncio
    async def test_handles_connection_errors(self, test_db: AsyncSession):
        """Test that connection errors are handled gracefully"""
        from app.services.z3950_service import Z3950Service, Z3950Error

        service = Z3950Service()

        # Mock Z39.50 connection to raise exception
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.side_effect = Exception("Connection failed")

            with pytest.raises(Z3950Error) as exc_info:
                await service.search_by_isbn("978-0-123456-78-9", source="loc")

            assert "Connection" in str(exc_info.value) or "failed" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_handles_timeout_errors(self, test_db: AsyncSession):
        """Test that timeout errors are handled"""
        from app.services.z3950_service import Z3950Service, Z3950Error
        import asyncio

        service = Z3950Service()

        # Mock Z39.50 connection to timeout
        with patch('app.services.z3950_service.zoom.Connection') as mock_conn:
            mock_conn.return_value.search.side_effect = asyncio.TimeoutError()

            with pytest.raises(Z3950Error):
                await service.search_by_isbn("978-0-123456-78-9", source="loc", timeout=1)

    @pytest.mark.asyncio
    async def test_handles_invalid_marc_records(self, test_db: AsyncSession):
        """Test that invalid MARC records are handled"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Create invalid/corrupted MARC record
        invalid_marc = MagicMock()
        invalid_marc.__getitem__.side_effect = KeyError("Invalid field")

        # Should not raise exception, should return partial data or skip
        parsed = service.parse_marc_record(invalid_marc)

        # Should return dict with at least empty/none values
        assert isinstance(parsed, dict)


class TestZ3950API:
    """Test Z39.50 API endpoints"""

    @pytest.mark.asyncio
    async def test_search_by_isbn_endpoint(
        self, test_db: AsyncSession, test_staff: User
    ):
        """Test Z39.50 search by ISBN endpoint"""
        from httpx import AsyncClient
        from app.main import app

        async with AsyncClient(app=app, base_url="http://test") as client:
            # Login as staff
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_staff.email, "password": "StaffPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Mock Z39.50 service
            with patch('app.services.z3950_service.Z3950Service.search_by_isbn') as mock_search:
                mock_search.return_value = [
                    {
                        "title": "Test Book",
                        "author": "Test Author",
                        "isbn": "9780123456789",
                        "publisher": "Test Publisher",
                        "publication_year": 2024,
                    }
                ]

                # Search by ISBN
                response = await client.get(
                    "/api/v1/catalog/z3950/search",
                    params={"isbn": "978-0-123456-78-9", "source": "loc"},
                    headers={"Authorization": f"Bearer {token}"}
                )

                assert response.status_code == 200
                data = response.json()
                assert len(data["results"]) > 0
                assert data["results"][0]["title"] == "Test Book"

    @pytest.mark.asyncio
    async def test_import_marc_record_endpoint(
        self, test_db: AsyncSession, test_staff: User
    ):
        """Test importing MARC record to create catalog item"""
        from httpx import AsyncClient
        from app.main import app

        async with AsyncClient(app=app, base_url="http://test") as client:
            # Login as staff
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_staff.email, "password": "StaffPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Import MARC record
            response = await client.post(
                "/api/v1/catalog/z3950/import",
                json={
                    "title": "Imported Book",
                    "author": "Imported Author",
                    "isbn": "9780987654321",
                    "publisher": "Import Publisher",
                    "publication_year": 2024,
                    "call_number": "813.54 IMP",
                    "dewey_decimal": "813.54",
                },
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 201
            data = response.json()
            assert data["title"] == "Imported Book"
            assert data["author"] == "Imported Author"
            assert data["isbn"] == "9780987654321"

        # Verify in database
        from sqlalchemy import select
        result = await test_db.execute(
            select(CatalogItem).where(CatalogItem.isbn == "9780987654321")
        )
        item = result.scalar_one_or_none()

        assert item is not None
        assert item.title == "Imported Book"

    @pytest.mark.asyncio
    async def test_requires_staff_authentication_for_api_endpoint(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that Z39.50 API requires staff authentication"""
        from httpx import AsyncClient
        from app.main import app

        async with AsyncClient(app=app, base_url="http://test") as client:
            # Try without authentication
            response = await client.get(
                "/api/v1/catalog/z3950/search",
                params={"isbn": "978-0-123456-78-9"}
            )

            assert response.status_code == 401

            # Try as patron
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            response = await client.get(
                "/api/v1/catalog/z3950/search",
                params={"isbn": "978-0-123456-78-9"},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 403


class TestZ3950Sources:
    """Test different Z39.50 sources"""

    @pytest.mark.asyncio
    async def test_supports_library_of_congress(self, test_db: AsyncSession):
        """Test Library of Congress as Z39.50 source"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # Verify LOC is configured
        assert "loc" in service.get_available_sources()

        source_config = service.get_source_config("loc")
        assert source_config["host"] is not None
        assert source_config["port"] is not None
        assert source_config["database"] is not None

    @pytest.mark.asyncio
    async def test_supports_oclc_worldcat(self, test_db: AsyncSession):
        """Test OCLC WorldCat as Z39.50 source (if configured)"""
        from app.services.z3950_service import Z3950Service

        service = Z3950Service()

        # OCLC may require authentication
        sources = service.get_available_sources()

        # Just verify method exists
        assert isinstance(sources, list)


# Mock helper functions
def mock_marc_record(
    title="Test Book",
    author=None,
    isbn=None,
    publisher=None,
    year=None,
    call_number=None,
    dewey=None,
    lc_class=None,
    subjects=None,
):
    """Create a mock MARC record for testing"""
    record = MagicMock()

    # Title field (245)
    title_field = MagicMock()
    title_field.value.return_value = title
    record.get_fields.return_value = [title_field] if title else []
    record.__getitem__.side_effect = lambda tag: {
        "245": [title_field] if title else [],
        "100": [mock_field(author)] if author else [],
        "020": [mock_field(isbn)] if isbn else [],
        "260": [mock_field(f"{publisher}, {year}" if publisher and year else publisher or year)] if publisher or year else [],
        "050": [mock_field(call_number)] if call_number else [],
        "082": [mock_field(dewey)] if dewey else [],
        "650": [mock_field(s) for s in subjects] if subjects else [],
    }.get(tag, [])

    return record


def mock_field(value):
    """Create a mock MARC field"""
    field = MagicMock()
    field.value.return_value = value
    field.format_field.return_value = value
    return field
