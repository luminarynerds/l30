# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for /discover/trending aggregate query.

Exercises the underlying `_query_trending` helper directly so we don't
need to spin up the full app or mount the router — the contract that
matters is the SQL aggregate semantics: k-anonymity, opt-out exclusion,
and the borrowed-vs-returned kind switch.
"""
from datetime import datetime, timedelta, timezone

import pytest

from app.api.v1.discover import _query_trending
from app.models.catalog import CatalogItem, ItemStatus, ItemType
from app.models.circulation import Checkout, CheckoutStatus
from app.models.user import User, UserRole
from app.core.security import hash_password


async def _make_user(db, idx: int, *, opt_out: bool = False) -> User:
    user = User(
        email=f"trending_user_{idx}@example.com",
        password_hash=hash_password("TestPassword123!"),
        first_name=f"User{idx}",
        last_name="Trending",
        role=UserRole.PATRON,
        is_active=True,
        aggregate_recommendations_opt_out=opt_out,
    )
    db.add(user)
    await db.flush()
    return user


async def _make_item(db, title: str) -> CatalogItem:
    item = CatalogItem(
        title=title,
        author="A. Author",
        item_type=ItemType.book,
        status=ItemStatus.available,
    )
    db.add(item)
    await db.flush()
    return item


async def _checkout(db, *, user: User, item: CatalogItem, days_ago: int = 5, returned: bool = False) -> Checkout:
    now = datetime.now(timezone.utc)
    when = now - timedelta(days=days_ago)
    co = Checkout(
        user_id=user.id,
        item_id=item.id,
        status=CheckoutStatus.returned if returned else CheckoutStatus.active,
        checked_out_at=when,
        due_date=when + timedelta(days=14),
        returned_at=when + timedelta(days=2) if returned else None,
    )
    db.add(co)
    await db.flush()
    return co


@pytest.mark.asyncio
async def test_k_anonymity_below_threshold_returns_empty(db):
    """4 distinct borrowers per item -> below k=5 -> empty."""
    item_a = await _make_item(db, "Item A")
    for i in range(4):
        u = await _make_user(db, i)
        await _checkout(db, user=u, item=item_a, days_ago=3)
    await db.commit()

    result = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    assert result == []


@pytest.mark.asyncio
async def test_k_anonymity_at_threshold_returns_item(db):
    """5 distinct borrowers per item -> at k=5 -> returned with count=5."""
    item_a = await _make_item(db, "Item A")
    for i in range(5):
        u = await _make_user(db, i)
        await _checkout(db, user=u, item=item_a, days_ago=3)
    await db.commit()

    result = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    assert len(result) == 1
    assert result[0].catalog_id == item_a.id
    assert result[0].count == 5


@pytest.mark.asyncio
async def test_opt_out_excludes_user_from_aggregate(db):
    """Opted-out users do not count toward the k-anon threshold."""
    item_a = await _make_item(db, "Item A")
    # 5 patrons, one opted out -> 4 contributing -> below k=5 -> empty
    for i in range(5):
        u = await _make_user(db, i, opt_out=(i == 0))
        await _checkout(db, user=u, item=item_a, days_ago=3)
    await db.commit()

    result = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    assert result == [], "opted-out user should not be counted toward k-anon"


@pytest.mark.asyncio
async def test_returned_kind_uses_return_time(db):
    """`kind=returned` filters by returned_at, not checked_out_at.

    Checkouts that haven't been returned must NOT contribute to the
    returned-rail count. This is the discriminator vs. the borrowed kind.
    """
    item_a = await _make_item(db, "Item A")
    # 5 active checkouts: borrowed-rail should see them, returned-rail should not.
    for i in range(5):
        u = await _make_user(db, i)
        await _checkout(db, user=u, item=item_a, days_ago=3, returned=False)
    await db.commit()

    borrowed = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    returned = await _query_trending(
        db, kind="returned", window_days=30, k_anon=5, limit=8
    )
    assert len(borrowed) == 1
    assert returned == []


@pytest.mark.asyncio
async def test_window_excludes_old_checkouts(db):
    """Activity outside the window doesn't count."""
    item_a = await _make_item(db, "Item A")
    for i in range(5):
        u = await _make_user(db, i)
        # 60 days ago, outside 30-day window
        await _checkout(db, user=u, item=item_a, days_ago=60)
    await db.commit()

    result = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    assert result == []


@pytest.mark.asyncio
async def test_distinct_users_one_user_many_checkouts(db):
    """The same patron borrowing 5 times != 5 distinct borrowers.

    Privacy-stronger reading: count distinct users, not raw checkout rows.
    """
    item_a = await _make_item(db, "Item A")
    u = await _make_user(db, 0)
    for _ in range(5):
        await _checkout(db, user=u, item=item_a, days_ago=3)
    await db.commit()

    result = await _query_trending(
        db, kind="borrowed", window_days=30, k_anon=5, limit=8
    )
    assert result == [], "5 checkouts by 1 user should be 1 distinct borrower, below k=5"
