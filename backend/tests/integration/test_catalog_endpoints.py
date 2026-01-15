"""
Integration tests for catalog API endpoints.
"""
import pytest


@pytest.mark.integration
class TestCatalogSearch:
    """Test catalog search endpoints."""

    async def test_search_catalog(self, client, test_catalog_item):
        """Test searching the catalog."""
        response = client.get("/api/v1/catalog?q=Test")
        assert response.status_code in [200, 401]  # May require auth

    async def test_search_with_filters(self, client, test_catalog_item):
        """Test catalog search with filters."""
        # TODO: Test filtering by language, author, etc.
        pass

    async def test_get_item_details(self, client, test_catalog_item):
        """Test getting item details."""
        response = client.get(f"/api/v1/catalog/{test_catalog_item.id}")
        assert response.status_code in [200, 401]


@pytest.mark.integration
class TestCatalogManagement:
    """Test catalog management endpoints (staff only)."""

    def test_create_catalog_item_requires_staff(self, client):
        """Test creating catalog item requires staff role."""
        item_data = {
            "title": "New Book",
            "author": "Author Name",
            "isbn": "123-456-789",
        }
        response = client.post("/api/v1/staff/catalog", json=item_data)
        assert response.status_code == 401

    def test_update_catalog_item_requires_staff(self, client, test_catalog_item):
        """Test updating catalog item requires staff role."""
        update_data = {"title": "Updated Title"}
        response = client.put(
            f"/api/v1/staff/catalog/{test_catalog_item.id}",
            json=update_data
        )
        assert response.status_code == 401

    def test_delete_catalog_item_requires_staff(self, client, test_catalog_item):
        """Test deleting catalog item requires staff role."""
        response = client.delete(f"/api/v1/staff/catalog/{test_catalog_item.id}")
        assert response.status_code == 401
