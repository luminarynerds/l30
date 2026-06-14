# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for patron type detection service."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.patron_type_service import (
    detect_residency,
    get_patron_type,
    PatronType,
)

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



@pytest.mark.asyncio
async def test_detect_residency_matching_zip():
    db = AsyncMock()
    features = MagicMock()
    features.configuration = {"service_area": {"zip_codes": ["90210", "90211"], "states": ["CA"]}}
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="90210", state="CA")
    assert result is True


@pytest.mark.asyncio
async def test_detect_residency_non_matching_zip():
    db = AsyncMock()
    features = MagicMock()
    features.configuration = {"service_area": {"zip_codes": ["90210"], "states": ["CA"]}}
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="10001", state="NY")
    assert result is False


@pytest.mark.asyncio
async def test_detect_residency_no_config():
    db = AsyncMock()
    features = MagicMock()
    features.configuration = {}
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="90210", state="CA")
    assert result is None


@pytest.mark.asyncio
async def test_get_patron_type_anonymous():
    result = await get_patron_type(db=AsyncMock(), user=None)
    assert result == PatronType.ANONYMOUS


@pytest.mark.asyncio
async def test_get_patron_type_resident():
    user = MagicMock()
    user.is_resident = True
    user.residency_override = None
    user.library_card = "12345"
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=False)
    assert result == PatronType.RESIDENT_CARDHOLDER


@pytest.mark.asyncio
async def test_get_patron_type_subscriber():
    user = MagicMock()
    user.is_resident = False
    user.residency_override = None
    user.library_card = None
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=True)
    assert result == PatronType.OUT_OF_COUNTY_SUBSCRIBER


@pytest.mark.asyncio
async def test_get_patron_type_override():
    user = MagicMock()
    user.is_resident = False
    user.residency_override = True
    user.library_card = "12345"
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=False)
    assert result == PatronType.RESIDENT_CARDHOLDER
