"""
Integration tests for OverDrive API endpoints.
"""
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch, MagicMock

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.main import app
from app.models.user import User, UserRole
from app.models.overdrive import (
    OverDriveCheckout,
    OverDriveCheckoutStatus,
    OverDriveHold,
    OverDriveHoldStatus,
    OverDrivePatronToken,
)
from app.core.security import create_access_token


@pytest.fixture
def mock_overdrive_enabled():
    """Mock OverDrive being enabled."""
    with patch("app.api.v1.overdrive.settings") as mock_settings:
        mock_settings.overdrive_enabled = True
        mock_settings.overdrive_availability_cache_ttl = 300
        mock_settings.overdrive_default_loan_days = 14
        yield mock_settings


@pytest.fixture
def mock_overdrive_disabled():
    """Mock OverDrive being disabled."""
    with patch("app.api.v1.overdrive.settings") as mock_settings:
        mock_settings.overdrive_enabled = False
        yield mock_settings


@pytest.fixture
def patron_user(db_session: AsyncSession) -> User:
    """Create a patron user for testing."""
    user = User(
        email="patron@example.com",
        hashed_password="hashed",
        first_name="Test",
        last_name="Patron",
        role=UserRole.PATRON,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def patron_token(patron_user: User) -> str:
    """Create an access token for the patron user."""
    return create_access_token(patron_user.email)


@pytest.fixture
def staff_user(db_session: AsyncSession) -> User:
    """Create a staff user for testing."""
    user = User(
        email="staff@example.com",
        hashed_password="hashed",
        first_name="Test",
        last_name="Staff",
        role=UserRole.STAFF,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def staff_token(staff_user: User) -> str:
    """Create an access token for the staff user."""
    return create_access_token(staff_user.email)


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveStatusEndpoint:
    """Test OverDrive status endpoint."""

    async def test_get_status_when_disabled(
        self, async_client: AsyncClient, mock_overdrive_disabled
    ):
        """Test getting status when OverDrive is disabled."""
        response = await async_client.get("/api/v1/overdrive/status")
        assert response.status_code == 200
        data = response.json()
        assert data["enabled"] is False

    async def test_get_status_when_enabled(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test getting status when OverDrive is enabled."""
        with patch("app.api.v1.overdrive.get_overdrive_service") as mock_service:
            mock_instance = MagicMock()
            mock_instance.is_configured = True
            mock_instance.get_library_info = AsyncMock(return_value={
                "name": "Test Library",
                "formats": [{"name": "ebook-epub-adobe"}],
            })
            mock_service.return_value = mock_instance

            response = await async_client.get("/api/v1/overdrive/status")
            assert response.status_code == 200
            data = response.json()
            assert data["enabled"] is True


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveAuthEndpoint:
    """Test OverDrive authentication endpoints."""

    async def test_auth_requires_authentication(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test that auth endpoint requires user authentication."""
        response = await async_client.post(
            "/api/v1/overdrive/auth",
            json={"library_card": "12345", "pin": "1234"},
        )
        assert response.status_code == 401

    async def test_auth_returns_error_when_disabled(
        self, async_client: AsyncClient, mock_overdrive_disabled, patron_token: str
    ):
        """Test auth returns error when OverDrive is disabled."""
        response = await async_client.post(
            "/api/v1/overdrive/auth",
            json={"library_card": "12345"},
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 503

    async def test_check_auth_status(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test checking auth status."""
        response = await async_client.get(
            "/api/v1/overdrive/auth/status",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "authenticated" in data
        assert "overdrive_enabled" in data


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveSearchEndpoint:
    """Test OverDrive search endpoint."""

    async def test_search_returns_503_when_disabled(
        self, async_client: AsyncClient, mock_overdrive_disabled
    ):
        """Test search returns 503 when OverDrive is disabled."""
        response = await async_client.get(
            "/api/v1/overdrive/search",
            params={"q": "test"},
        )
        assert response.status_code == 503

    async def test_search_requires_query(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test search requires a query parameter."""
        response = await async_client.get("/api/v1/overdrive/search")
        assert response.status_code == 422

    async def test_search_returns_results(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test search returns results."""
        with patch("app.api.v1.overdrive.get_overdrive_service") as mock_service:
            mock_instance = MagicMock()
            mock_instance.is_configured = True
            mock_instance.search_catalog = AsyncMock(return_value={
                "totalItems": 1,
                "products": [{
                    "id": "product123",
                    "title": "Test Book",
                    "primaryCreator": {"name": "Test Author"},
                    "formats": [{"id": "ebook-epub-adobe", "name": "EPUB eBook"}],
                    "subjects": [],
                }],
            })
            mock_service.return_value = mock_instance

            response = await async_client.get(
                "/api/v1/overdrive/search",
                params={"q": "test"},
            )
            assert response.status_code == 200
            data = response.json()
            assert data["total_items"] == 1
            assert len(data["products"]) == 1


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveAvailabilityEndpoint:
    """Test OverDrive availability endpoint."""

    async def test_availability_returns_503_when_disabled(
        self, async_client: AsyncClient, mock_overdrive_disabled
    ):
        """Test availability returns 503 when OverDrive is disabled."""
        response = await async_client.get(
            "/api/v1/overdrive/availability/product123"
        )
        assert response.status_code == 503


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveCheckoutsEndpoint:
    """Test OverDrive checkouts endpoints."""

    async def test_get_checkouts_requires_auth(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test getting checkouts requires authentication."""
        response = await async_client.get("/api/v1/overdrive/checkouts")
        assert response.status_code == 401

    async def test_checkout_requires_auth(
        self, async_client: AsyncClient, mock_overdrive_enabled, patron_token: str
    ):
        """Test checkout requires OverDrive authentication."""
        with patch("app.api.v1.overdrive.get_patron_token", return_value=None):
            response = await async_client.post(
                "/api/v1/overdrive/checkouts",
                json={"overdrive_id": "product123"},
                headers={"Authorization": f"Bearer {patron_token}"},
            )
            assert response.status_code == 401
            assert "X-OverDrive-Auth-Required" in response.headers


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveHoldsEndpoint:
    """Test OverDrive holds endpoints."""

    async def test_get_holds_requires_auth(
        self, async_client: AsyncClient, mock_overdrive_enabled
    ):
        """Test getting holds requires authentication."""
        response = await async_client.get("/api/v1/overdrive/holds")
        assert response.status_code == 401

    async def test_place_hold_requires_auth(
        self, async_client: AsyncClient, mock_overdrive_enabled, patron_token: str
    ):
        """Test placing hold requires OverDrive authentication."""
        with patch("app.api.v1.overdrive.get_patron_token", return_value=None):
            response = await async_client.post(
                "/api/v1/overdrive/holds",
                json={"overdrive_id": "product123", "email": "test@example.com"},
                headers={"Authorization": f"Bearer {patron_token}"},
            )
            assert response.status_code == 401


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveUnifiedAccountEndpoint:
    """Test OverDrive unified account endpoints."""

    async def test_get_unified_checkouts(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test getting unified checkouts."""
        response = await async_client.get(
            "/api/v1/overdrive/account/checkouts",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    async def test_get_unified_holds(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test getting unified holds."""
        response = await async_client.get(
            "/api/v1/overdrive/account/holds",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    async def test_get_account_summary(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test getting account summary."""
        response = await async_client.get(
            "/api/v1/overdrive/account/summary",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "physical_checkouts" in data
        assert "digital_checkouts" in data


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveStaffEndpoints:
    """Test OverDrive staff endpoints."""

    async def test_staff_status_requires_staff_role(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test staff status requires staff role."""
        response = await async_client.get(
            "/api/v1/staff/overdrive/status",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 403

    async def test_collection_stats_requires_staff(
        self, async_client: AsyncClient, patron_token: str, mock_overdrive_enabled
    ):
        """Test collection stats requires staff role."""
        response = await async_client.get(
            "/api/v1/staff/overdrive/collection/stats",
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 403

    async def test_sync_catalog_requires_admin(
        self, async_client: AsyncClient, staff_token: str, mock_overdrive_enabled
    ):
        """Test sync catalog requires admin role."""
        response = await async_client.post(
            "/api/v1/staff/overdrive/sync/catalog",
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        # Staff should be forbidden, only admin can sync
        assert response.status_code == 403
