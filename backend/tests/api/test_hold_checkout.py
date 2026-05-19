# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""API tests for POST /circulation/holds/{hold_id}/checkout (one-click
staff checkout of a ready hold from the patron record)."""

import pytest
from datetime import datetime, timedelta
from sqlalchemy import select

from app.core.security import hash_password
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.user import User, UserRole


# ============================================================================
# Helpers
# ============================================================================


async def _noop(*_args, **_kwargs):
    """No-op stub for invalidate_catalog_cache in no-Redis test env."""
    return 0


async def _make_patron(db, email="holdtest.patron@example.com"):
    """Create a basic active patron."""
    user = User(
        email=email,
        password_hash=hash_password("TestPass123!"),
        first_name="Hold",
        last_name="Patron",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def _make_item(db, status=ItemStatus.on_hold, title="Hold Test Book"):
    """Create a catalog item with the given status."""
    item = CatalogItem(
        title=title,
        author="Test Author",
        status=status,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def _make_hold(db, user_id, item_id, status=HoldStatus.ready):
    """Create a hold for a patron on an item."""
    hold = Hold(
        user_id=user_id,
        item_id=item_id,
        status=status,
        position=1,
    )
    db.add(hold)
    await db.commit()
    await db.refresh(hold)
    return hold


@pytest.fixture
async def patron_with_ready_hold(db):
    """A patron + a ready hold on an on_hold item (the standard happy path)."""
    patron = await _make_patron(db)
    item = await _make_item(db, status=ItemStatus.on_hold)
    hold = await _make_hold(db, patron.id, item.id, status=HoldStatus.ready)
    return patron, hold


@pytest.fixture
async def pending_hold(db):
    """A hold in pending status (not ready for checkout)."""
    patron = await _make_patron(db, email="holdtest.pending@example.com")
    item = await _make_item(db, status=ItemStatus.on_hold, title="Pending Hold Book")
    hold = await _make_hold(db, patron.id, item.id, status=HoldStatus.pending)
    return hold


@pytest.fixture
async def ready_hold_no_available_copy(db):
    """A ready hold but the item is in checked_out status (no copy available).

    Uses item.status=checked_out so the service hits the ITEM_NOT_AVAILABLE
    branch before touching the hold, guaranteeing the hold stays ready after
    the domain error propagates.
    """
    patron = await _make_patron(db, email="holdtest.nocopy@example.com")
    # Item is checked_out — service raises ConflictError(ITEM_NOT_AVAILABLE)
    # before it ever reads or mutates the hold.
    item = await _make_item(db, status=ItemStatus.checked_out, title="No Copy Book")
    hold = await _make_hold(db, patron.id, item.id, status=HoldStatus.ready)
    return hold


# ============================================================================
# Tests
# ============================================================================


@pytest.mark.asyncio
async def test_checkout_ready_hold_creates_loan_and_fulfills(
    staff_client, db, patron_with_ready_hold, monkeypatch
):
    """Happy path: POST checkout on a ready hold creates a loan and
    transitions the hold to fulfilled."""
    monkeypatch.setattr(
        "app.services.unified_circulation_service.invalidate_catalog_cache", _noop
    )
    monkeypatch.setattr(
        "app.api.v1.circulation.hold_shelf.invalidate_catalog_cache", _noop
    )

    patron, hold = patron_with_ready_hold
    resp = await staff_client.post(f"/api/v1/circulation/holds/{hold.id}/checkout")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["hold_id"] == hold.id
    assert body["checkout"]["item_id"] == hold.item_id

    await db.refresh(hold)
    assert hold.status == HoldStatus.fulfilled

    result = await db.execute(
        select(Checkout).where(
            (Checkout.user_id == patron.id)
            & (Checkout.item_id == hold.item_id)
            & (Checkout.status == CheckoutStatus.active)
        )
    )
    loans = result.fetchall()
    assert len(loans) == 1


@pytest.mark.asyncio
async def test_checkout_non_ready_hold_rejected(staff_client, db, pending_hold):
    """A pending hold must be rejected with 400; hold stays pending."""
    resp = await staff_client.post(
        f"/api/v1/circulation/holds/{pending_hold.id}/checkout"
    )
    assert resp.status_code == 400

    await db.refresh(pending_hold)
    assert pending_hold.status == HoldStatus.pending

    result = await db.execute(
        select(Checkout).where(Checkout.user_id == pending_hold.user_id)
    )
    assert len(result.fetchall()) == 0


@pytest.mark.asyncio
async def test_checkout_hold_not_found(staff_client):
    """Non-existent hold_id must return 404."""
    resp = await staff_client.post("/api/v1/circulation/holds/99999999/checkout")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_checkout_no_available_copy_keeps_hold_ready(
    staff_client, db, ready_hold_no_available_copy
):
    """When the item is already checked out, the endpoint must fail (>= 400),
    the hold must stay ready, and no loan must be created.
    """
    hold = ready_hold_no_available_copy
    resp = await staff_client.post(
        f"/api/v1/circulation/holds/{hold.id}/checkout"
    )
    assert resp.status_code >= 400

    await db.refresh(hold)
    assert hold.status == HoldStatus.ready

    result = await db.execute(
        select(Checkout).where(Checkout.user_id == hold.user_id)
    )
    assert len(result.fetchall()) == 0
