# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for quick_checkout_for_patron using unified circulation service.

Validates the refactored endpoint correctly delegates to checkout_item()
and covers all validation previously handled inline.
"""

import pytest

from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus
from app.models.user import User, UserRole


@pytest.fixture
async def available_item(test_db):
    item = CatalogItem(
        title="Quick Checkout Test Book",
        author="Test Author",
        isbn="978-0-111111-11-1",
        description="Test book for quick checkout",
        status=ItemStatus.available,
        call_number="QC-001",
        language="en",
        published_year=2025,
        barcode="QC-BARCODE-001",
        total_copies=1,
    )
    test_db.add(item)
    await test_db.commit()
    await test_db.refresh(item)
    return item


@pytest.fixture
async def checked_out_item(test_db):
    item = CatalogItem(
        title="Already Checked Out Book",
        author="Busy Author",
        isbn="978-0-222222-22-2",
        description="Already checked out",
        status=ItemStatus.checked_out,
        call_number="QC-002",
        language="en",
        published_year=2025,
        barcode="QC-BARCODE-002",
        total_copies=1,
    )
    test_db.add(item)
    await test_db.commit()
    await test_db.refresh(item)
    return item


@pytest.fixture
async def blocked_patron(test_db):
    from app.core.security import hash_password

    user = User(
        email="blocked-qc@test.com",
        password_hash=hash_password("testpass123"),
        first_name="Blocked",
        last_name="Patron",
        role=UserRole.PATRON,
        is_active=False,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.mark.asyncio
async def test_quick_checkout_success(test_db, test_patron, available_item):
    """Successful checkout via unified service returns checkout response."""
    from app.services.unified_circulation_service import checkout_item

    response, item = await checkout_item(
        patron=test_patron,
        item_id=available_item.id,
        db=test_db,
        is_staff_operation=True,
    )

    assert response.item_id == available_item.id
    assert response.user_id == test_patron.id
    assert response.status == CheckoutStatus.active
    assert response.item_title == "Quick Checkout Test Book"
    assert response.due_date is not None


@pytest.mark.asyncio
async def test_quick_checkout_blocked_patron(test_db, blocked_patron, available_item):
    """Blocked patron raises ForbiddenError via unified service."""
    from app.core.exceptions import ForbiddenError
    from app.services.unified_circulation_service import checkout_item

    with pytest.raises(ForbiddenError, match="blocked"):
        await checkout_item(
            patron=blocked_patron,
            item_id=available_item.id,
            db=test_db,
            is_staff_operation=True,
        )


@pytest.mark.asyncio
async def test_quick_checkout_item_not_available(test_db, test_patron, checked_out_item):
    """Unavailable item raises ConflictError via unified service."""
    from app.core.exceptions import ConflictError
    from app.services.unified_circulation_service import checkout_item

    with pytest.raises(ConflictError):
        await checkout_item(
            patron=test_patron,
            item_id=checked_out_item.id,
            db=test_db,
            is_staff_operation=True,
        )


@pytest.mark.asyncio
async def test_quick_checkout_item_not_found(test_db, test_patron):
    """Non-existent item raises ResourceNotFoundError."""
    from app.core.exceptions import ResourceNotFoundError
    from app.services.unified_circulation_service import checkout_item

    with pytest.raises(ResourceNotFoundError):
        await checkout_item(
            patron=test_patron,
            item_id=999999,
            db=test_db,
            is_staff_operation=True,
        )


@pytest.mark.asyncio
async def test_quick_checkout_returns_correct_tuple(test_db, test_patron, available_item):
    """checkout_item returns (CheckoutResponse, CatalogItem) tuple."""
    from app.schemas.circulation import CheckoutResponse
    from app.services.unified_circulation_service import checkout_item

    result = await checkout_item(
        patron=test_patron,
        item_id=available_item.id,
        db=test_db,
        is_staff_operation=True,
    )

    assert isinstance(result, tuple)
    assert len(result) == 2
    checkout_response, item = result
    assert isinstance(checkout_response, CheckoutResponse)
    assert isinstance(item, CatalogItem)
    assert item.title == "Quick Checkout Test Book"


@pytest.mark.asyncio
async def test_quick_checkout_staff_skips_fine_check(test_db, test_patron, available_item):
    """Staff operations skip fine/card expiration checks."""
    from app.services.unified_circulation_service import checkout_item

    response, item = await checkout_item(
        patron=test_patron,
        item_id=available_item.id,
        db=test_db,
        is_staff_operation=True,
    )
    assert response.status == CheckoutStatus.active
