# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for Phase 1 KB enhancements: category counts + read-alike catalog matching."""
import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.knowledge_base import _resolve_catalog_match
from app.models.catalog import CatalogItem, ItemStatus, ItemType


@pytest.mark.asyncio
async def test_resolve_catalog_match_exact(db_session: AsyncSession):
    item = CatalogItem(
        title="Project Hail Mary",
        author="Andy Weir",
        item_type=ItemType.book,
        status=ItemStatus.available,
        cover_url="https://example.com/phm.jpg",
    )
    db_session.add(item)
    await db_session.commit()

    cid, cover = await _resolve_catalog_match(db_session, "Project Hail Mary", "Andy Weir")
    assert cid == item.id
    assert cover == "https://example.com/phm.jpg"


@pytest.mark.asyncio
async def test_resolve_catalog_match_case_insensitive(db_session: AsyncSession):
    item = CatalogItem(
        title="The Midnight Library",
        author="Matt Haig",
        item_type=ItemType.book,
        status=ItemStatus.available,
    )
    db_session.add(item)
    await db_session.commit()

    cid, cover = await _resolve_catalog_match(db_session, "the midnight LIBRARY", "matt haig")
    assert cid == item.id
    assert cover is None


@pytest.mark.asyncio
async def test_resolve_catalog_match_missing(db_session: AsyncSession):
    cid, cover = await _resolve_catalog_match(db_session, "Nonexistent Title", "Nobody")
    assert cid is None
    assert cover is None


@pytest.mark.asyncio
async def test_resolve_catalog_match_ambiguous_returns_none(db_session: AsyncSession):
    """When two catalog items share title+author, do not guess — return None."""
    db_session.add_all([
        CatalogItem(title="Dune", author="Frank Herbert", item_type=ItemType.book, status=ItemStatus.available),
        CatalogItem(title="Dune", author="Frank Herbert", item_type=ItemType.book, status=ItemStatus.available),
    ])
    await db_session.commit()
    cid, cover = await _resolve_catalog_match(db_session, "Dune", "Frank Herbert")
    assert cid is None
    assert cover is None
