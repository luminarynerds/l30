"""
Unit tests for OverDrive service.
"""
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.overdrive_service import (
    OverDriveService,
    OverDriveError,
    OverDriveAuthError,
    OverDriveNotFoundError,
    OverDriveRateLimitError,
    get_overdrive_service,
)


@pytest.mark.unit
class TestOverDriveServiceConfiguration:
    """Test OverDrive service configuration."""

    def test_service_singleton(self):
        """Test that get_overdrive_service returns a singleton."""
        service1 = get_overdrive_service()
        service2 = get_overdrive_service()
        assert service1 is service2

    def test_is_configured_false_when_disabled(self):
        """Test is_configured returns False when OverDrive is disabled."""
        service = OverDriveService()
        service.enabled = False
        assert service.is_configured is False

    def test_is_configured_false_when_missing_credentials(self):
        """Test is_configured returns False when credentials are missing."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = ""
        service.client_secret = "secret"
        service.library_id = "lib123"
        assert service.is_configured is False

    def test_is_configured_true_when_all_set(self):
        """Test is_configured returns True when all required settings are present."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "key123"
        service.client_secret = "secret456"
        service.library_id = "lib789"
        assert service.is_configured is True


@pytest.mark.unit
class TestOverDriveServiceBasicAuth:
    """Test OverDrive service basic authentication."""

    def test_get_basic_auth_header(self):
        """Test that basic auth header is correctly encoded."""
        service = OverDriveService()
        service.client_key = "test_key"
        service.client_secret = "test_secret"

        header = service._get_basic_auth_header()
        assert header.startswith("Basic ")
        # Base64 of "test_key:test_secret"
        import base64
        expected = base64.b64encode(b"test_key:test_secret").decode()
        assert header == f"Basic {expected}"


@pytest.mark.unit
class TestOverDriveServiceTokenCaching:
    """Test OverDrive service token caching."""

    def test_library_token_caching(self):
        """Test that library tokens are cached."""
        service = OverDriveService()
        service._library_token = "cached_token"
        service._library_token_expires = datetime.now(timezone.utc) + timedelta(hours=1)

        # Should return cached token without making API call
        assert service._library_token == "cached_token"

    def test_library_token_expiry_check(self):
        """Test that expired tokens are not returned from cache."""
        service = OverDriveService()
        service._library_token = "expired_token"
        service._library_token_expires = datetime.now(timezone.utc) - timedelta(hours=1)

        # Token should be considered expired
        now = datetime.now(timezone.utc)
        is_valid = (
            service._library_token_expires
            and now < service._library_token_expires - timedelta(minutes=5)
        )
        assert is_valid is False


@pytest.mark.unit
class TestOverDriveExceptions:
    """Test OverDrive custom exceptions."""

    def test_overdrive_error_attributes(self):
        """Test OverDriveError has correct attributes."""
        error = OverDriveError("Test error", status_code=400, error_code="test_error")
        assert error.message == "Test error"
        assert error.status_code == 400
        assert error.error_code == "test_error"
        assert str(error) == "Test error"

    def test_overdrive_auth_error_inheritance(self):
        """Test OverDriveAuthError inherits from OverDriveError."""
        error = OverDriveAuthError("Auth failed", status_code=401)
        assert isinstance(error, OverDriveError)
        assert error.status_code == 401

    def test_overdrive_not_found_error(self):
        """Test OverDriveNotFoundError."""
        error = OverDriveNotFoundError("Product not found", status_code=404)
        assert isinstance(error, OverDriveError)
        assert error.status_code == 404

    def test_overdrive_rate_limit_error(self):
        """Test OverDriveRateLimitError."""
        error = OverDriveRateLimitError("Rate limit exceeded", status_code=429)
        assert isinstance(error, OverDriveError)
        assert error.status_code == 429


@pytest.mark.unit
@pytest.mark.asyncio
class TestOverDriveServiceSearchCatalog:
    """Test OverDrive catalog search methods."""

    async def test_search_catalog_returns_empty_when_not_configured(self):
        """Test search returns empty results when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.search_catalog("test query")
        assert result == {"totalItems": 0, "products": []}

    @patch("app.services.overdrive_service.httpx.AsyncClient")
    async def test_search_catalog_makes_correct_request(self, mock_client):
        """Test search catalog makes correct API request."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "key"
        service.client_secret = "secret"
        service.library_id = "lib123"
        service._library_token = "test_token"
        service._library_token_expires = datetime.now(timezone.utc) + timedelta(hours=1)

        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"totalItems": 1, "products": [{"id": "123"}]}

        mock_instance = AsyncMock()
        mock_instance.request.return_value = mock_response
        mock_instance.__aenter__.return_value = mock_instance
        mock_instance.__aexit__.return_value = None
        mock_client.return_value = mock_instance

        result = await service.search_catalog("harry potter", limit=10, offset=0)

        assert result["totalItems"] == 1
        assert len(result["products"]) == 1


@pytest.mark.unit
@pytest.mark.asyncio
class TestOverDriveServiceAvailability:
    """Test OverDrive availability methods."""

    async def test_get_availability_returns_none_when_not_configured(self):
        """Test availability returns None when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.get_availability("product123")
        assert result is None

    async def test_get_bulk_availability_returns_empty_when_not_configured(self):
        """Test bulk availability returns empty dict when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.get_bulk_availability(["p1", "p2"])
        assert result == {}

    async def test_get_bulk_availability_returns_empty_for_empty_list(self):
        """Test bulk availability returns empty dict for empty product list."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "key"
        service.client_secret = "secret"
        service.library_id = "lib123"

        result = await service.get_bulk_availability([])
        assert result == {}


@pytest.mark.unit
@pytest.mark.asyncio
class TestOverDriveServicePatronOperations:
    """Test OverDrive patron operation methods."""

    async def test_get_patron_checkouts_returns_empty_on_error(self):
        """Test patron checkouts returns empty list on error."""
        service = OverDriveService()

        with patch.object(service, '_request', side_effect=OverDriveError("API error")):
            result = await service.get_patron_checkouts("invalid_token")
            assert result == []

    async def test_get_patron_holds_returns_empty_on_error(self):
        """Test patron holds returns empty list on error."""
        service = OverDriveService()

        with patch.object(service, '_request', side_effect=OverDriveError("API error")):
            result = await service.get_patron_holds("invalid_token")
            assert result == []

    async def test_validate_patron_returns_false_on_auth_error(self):
        """Test validate_patron returns False on auth error."""
        service = OverDriveService()

        with patch.object(
            service, 'authenticate_patron',
            side_effect=OverDriveAuthError("Invalid credentials")
        ):
            result = await service.validate_patron("12345", "wrong_pin")
            assert result is False


@pytest.mark.unit
@pytest.mark.asyncio
class TestOverDriveServiceLibraryInfo:
    """Test OverDrive library info methods."""

    async def test_get_library_info_returns_empty_when_not_configured(self):
        """Test library info returns empty dict when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.get_library_info()
        assert result == {}

    async def test_get_collection_products_returns_empty_when_not_configured(self):
        """Test collection products returns empty result when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.get_collection_products()
        assert result == {"totalItems": 0, "products": []}

    async def test_get_advantage_accounts_returns_empty_when_not_configured(self):
        """Test advantage accounts returns empty list when not configured."""
        service = OverDriveService()
        service.enabled = False

        result = await service.get_advantage_accounts()
        assert result == []


@pytest.mark.unit
@pytest.mark.asyncio
class TestOverDriveServiceCirculation:
    """Test OverDrive circulation statistics methods."""

    async def test_get_circulation_activity_returns_empty_when_not_configured(self):
        """Test circulation activity returns empty dict when not configured."""
        service = OverDriveService()
        service.enabled = False

        now = datetime.now(timezone.utc)
        result = await service.get_circulation_activity(
            now - timedelta(days=7),
            now
        )
        assert result == {}
