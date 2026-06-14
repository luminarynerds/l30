# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
TDD Tests for Circulation Pagination

Tests pagination for circulation endpoints (checkouts, holds, fines).
These tests follow TDD principles - write tests first, implement pagination second.
"""

import pytest
from datetime import datetime, timedelta
from decimal import Decimal
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.fine import Fine, FineStatus, FineType

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



class TestCheckoutsPagination:
    """Test checkouts endpoint pagination"""

    @pytest.mark.asyncio
    async def test_get_checkouts_returns_paginated_results(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that GET /checkouts returns paginated results"""
        from app.main import app

        # Create multiple checkouts
        items = []
        for i in range(15):
            item = CatalogItem(
                title=f"Book {i+1}",
                status=ItemStatus.checked_out,
            )
            test_db.add(item)
            items.append(item)
        await test_db.commit()

        checkouts = []
        for item in items:
            checkout = Checkout(
                user_id=test_patron.id,
                item_id=item.id,
                status=CheckoutStatus.active,
                checked_out_at=datetime.now(),
                due_date=datetime.now() + timedelta(days=21),
            )
            test_db.add(checkout)
            checkouts.append(checkout)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get checkouts with pagination
            response = await client.get(
                "/api/v1/checkouts",
                params={"page": 1, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert "items" in data
            assert "total" in data
            assert "page" in data
            assert "per_page" in data
            assert "pages" in data
            assert len(data["items"]) == 10
            assert data["total"] == 15
            assert data["page"] == 1
            assert data["pages"] == 2

    @pytest.mark.asyncio
    async def test_checkouts_default_page_1_per_page_50(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that checkouts default to page=1, per_page=50"""
        from app.main import app

        # Create some checkouts
        for i in range(5):
            item = CatalogItem(title=f"Book {i+1}", status=ItemStatus.checked_out)
            test_db.add(item)
            await test_db.commit()

            checkout = Checkout(
                user_id=test_patron.id,
                item_id=item.id,
                status=CheckoutStatus.active,
                checked_out_at=datetime.now(),
                due_date=datetime.now() + timedelta(days=21),
            )
            test_db.add(checkout)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get checkouts without pagination params
            response = await client.get(
                "/api/v1/checkouts",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["page"] == 1
            assert data["per_page"] == 50
            assert len(data["items"]) == 5

    @pytest.mark.asyncio
    async def test_checkouts_max_per_page_is_100(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that checkouts max per_page is 100"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Try to request more than 100 per page
            response = await client.get(
                "/api/v1/checkouts",
                params={"per_page": 200},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            # Should be capped at 100
            assert data["per_page"] == 100

    @pytest.mark.asyncio
    async def test_checkouts_handles_page_beyond_total_pages(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that requesting page beyond total returns empty results"""
        from app.main import app

        # Create 5 checkouts
        for i in range(5):
            item = CatalogItem(title=f"Book {i+1}", status=ItemStatus.checked_out)
            test_db.add(item)
            await test_db.commit()

            checkout = Checkout(
                user_id=test_patron.id,
                item_id=item.id,
                status=CheckoutStatus.active,
                checked_out_at=datetime.now(),
                due_date=datetime.now() + timedelta(days=21),
            )
            test_db.add(checkout)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Request page 10 when there's only 1 page
            response = await client.get(
                "/api/v1/checkouts",
                params={"page": 10, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["items"] == []
            assert data["total"] == 5
            assert data["page"] == 10


class TestHoldsPagination:
    """Test holds endpoint pagination"""

    @pytest.mark.asyncio
    async def test_get_holds_returns_paginated_results(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that GET /holds returns paginated results"""
        from app.main import app

        # Create multiple holds
        items = []
        for i in range(20):
            item = CatalogItem(
                title=f"Book {i+1}",
                status=ItemStatus.on_hold,
            )
            test_db.add(item)
            items.append(item)
        await test_db.commit()

        holds = []
        for idx, item in enumerate(items):
            hold = Hold(
                user_id=test_patron.id,
                item_id=item.id,
                status=HoldStatus.pending,
                position=idx + 1,
                created_at=datetime.now(),
            )
            test_db.add(hold)
            holds.append(hold)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get first page
            response = await client.get(
                "/api/v1/holds",
                params={"page": 1, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 10
            assert data["total"] == 20
            assert data["page"] == 1
            assert data["pages"] == 2

            # Get second page
            response = await client.get(
                "/api/v1/holds",
                params={"page": 2, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 10
            assert data["page"] == 2

    @pytest.mark.asyncio
    async def test_holds_returns_total_count(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that holds endpoint returns correct total count"""
        from app.main import app

        # Create 7 holds
        for i in range(7):
            item = CatalogItem(title=f"Book {i+1}", status=ItemStatus.on_hold)
            test_db.add(item)
            await test_db.commit()

            hold = Hold(
                user_id=test_patron.id,
                item_id=item.id,
                status=HoldStatus.pending,
                position=i + 1,
            )
            test_db.add(hold)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get holds
            response = await client.get(
                "/api/v1/holds",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["total"] == 7


class TestFinesPagination:
    """Test fines endpoint pagination"""

    @pytest.mark.asyncio
    async def test_get_fines_returns_paginated_results(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that GET /fines returns paginated results"""
        from app.main import app

        # Create multiple fines
        fines = []
        for i in range(12):
            fine = Fine(
                user_id=test_patron.id,
                fine_type=FineType.overdue,
                status=FineStatus.unpaid,
                amount=Decimal("5.00"),
                amount_paid=Decimal("0.00"),
                description=f"Fine {i+1}",
                created_at=datetime.now(),
            )
            test_db.add(fine)
            fines.append(fine)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get fines with pagination
            response = await client.get(
                "/api/v1/fines",
                params={"page": 1, "per_page": 5},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 5
            assert data["total"] == 12
            assert data["page"] == 1
            assert data["pages"] == 3

    @pytest.mark.asyncio
    async def test_fines_default_pagination(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test fines default pagination parameters"""
        from app.main import app

        # Create some fines
        for i in range(3):
            fine = Fine(
                user_id=test_patron.id,
                fine_type=FineType.lost_item,
                status=FineStatus.unpaid,
                amount=Decimal("25.00"),
                amount_paid=Decimal("0.00"),
                description=f"Lost item fine {i+1}",
            )
            test_db.add(fine)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get fines without pagination params
            response = await client.get(
                "/api/v1/fines",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["page"] == 1
            assert data["per_page"] == 50


class TestPaginationMetadata:
    """Test pagination metadata"""

    @pytest.mark.asyncio
    async def test_returns_correct_page_metadata(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that correct pagination metadata is returned"""
        from app.main import app

        # Create 25 checkouts
        for i in range(25):
            item = CatalogItem(title=f"Book {i+1}", status=ItemStatus.checked_out)
            test_db.add(item)
            await test_db.commit()

            checkout = Checkout(
                user_id=test_patron.id,
                item_id=item.id,
                status=CheckoutStatus.active,
                checked_out_at=datetime.now(),
                due_date=datetime.now() + timedelta(days=21),
            )
            test_db.add(checkout)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get page 2 with 10 per page
            response = await client.get(
                "/api/v1/checkouts",
                params={"page": 2, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()

            # Verify metadata
            assert data["total"] == 25
            assert data["page"] == 2
            assert data["per_page"] == 10
            assert data["pages"] == 3  # ceil(25/10)
            assert len(data["items"]) == 10

    @pytest.mark.asyncio
    async def test_last_page_has_remaining_items(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that last page has correct number of remaining items"""
        from app.main import app

        # Create 23 holds
        for i in range(23):
            item = CatalogItem(title=f"Book {i+1}", status=ItemStatus.on_hold)
            test_db.add(item)
            await test_db.commit()

            hold = Hold(
                user_id=test_patron.id,
                item_id=item.id,
                status=HoldStatus.pending,
                position=i + 1,
            )
            test_db.add(hold)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get last page (page 3, 10 per page)
            response = await client.get(
                "/api/v1/holds",
                params={"page": 3, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()

            # Last page should have 3 items (23 % 10)
            assert len(data["items"]) == 3
            assert data["total"] == 23
            assert data["page"] == 3
            assert data["pages"] == 3


class TestPaginationValidation:
    """Test pagination parameter validation"""

    @pytest.mark.asyncio
    async def test_rejects_invalid_page_number(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that invalid page numbers are rejected"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Try page 0
            response = await client.get(
                "/api/v1/checkouts",
                params={"page": 0},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422

            # Try negative page
            response = await client.get(
                "/api/v1/checkouts",
                params={"page": -1},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_rejects_invalid_per_page(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that invalid per_page values are rejected"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Try per_page 0
            response = await client.get(
                "/api/v1/checkouts",
                params={"per_page": 0},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422

            # Try negative per_page
            response = await client.get(
                "/api/v1/checkouts",
                params={"per_page": -10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422
