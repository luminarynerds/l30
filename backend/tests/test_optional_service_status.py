# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Optional services must not hide valid library data when disabled or unavailable."""

from unittest.mock import AsyncMock

import pytest
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.models.catalog import CatalogItem, CatalogingStatus, SensitivityLevel
from app.models.curated_recommendations import CuratedRecommendation
from app.schemas.organization_features import OrganizationFeaturesUpdate
from app.schemas.user_hub import HubStat
from app.services.hub_stats_service import front_desk_stats
from app.services.organization_features_service import OrganizationFeaturesService

pytestmark = pytest.mark.asyncio


async def test_disabled_semantic_search_preserves_staff_picks(test_db, client, monkeypatch):
    from app.services.semantic_search_service import SemanticSearchService

    enabled = AsyncMock(return_value=False)
    monkeypatch.setattr(OrganizationFeaturesService, "is_feature_enabled", enabled)
    similar = AsyncMock(return_value={"similar_items": []})
    monkeypatch.setattr(SemanticSearchService, "find_similar_items", similar)
    source, pick = [
        CatalogItem(
            title=title,
            cataloging_status=CatalogingStatus.CATALOGED,
            sensitivity_level=SensitivityLevel.PUBLIC,
        )
        for title in ("A", "B")
    ]
    test_db.add_all([source, pick])
    await test_db.flush()
    test_db.add(CuratedRecommendation(source_item_id=source.id, target_item_id=pick.id))
    await test_db.commit()
    response = await client.get(f"/api/v1/catalog/{source.id}/recommendations")
    assert response.status_code == 200, response.text
    assert [item["id"] for item in response.json()["items"]] == [pick.id]
    similar.assert_not_awaited()


@pytest.mark.parametrize("enabled", [True, False])
async def test_feature_response_exposes_only_the_read_only_metislib_capability(
    client, monkeypatch, enabled
):
    monkeypatch.setattr(get_settings(), "metislib_enabled", enabled)
    response = await client.get("/api/v1/organization-features")
    assert response.status_code == 200, response.text
    assert response.json()["metislib_enabled"] is enabled
    assert "metislib_enabled" not in OrganizationFeaturesUpdate.model_fields


async def test_alert_query_failure_preserves_desk_counts_and_transaction(test_db, monkeypatch):
    execute = test_db.execute

    async def query(statement, *args, **kwargs):
        if "panic_alerts" in str(statement):
            raise SQLAlchemyError("unavailable")
        return await execute(statement, *args, **kwargs)

    monkeypatch.setattr(test_db, "execute", query)
    stats = {row["key"]: HubStat.model_validate(row) for row in await front_desk_stats(test_db)}
    assert stats["holds_ready"].value == 0
    assert stats["items_overdue"].value == 0
    assert stats["panic_alerts_active"].value is None
    assert (await test_db.execute(select(1))).scalar_one() == 1


async def test_empty_alert_queue_is_distinct_from_an_unavailable_count(test_db):
    stats = {row["key"]: row["value"] for row in await front_desk_stats(test_db)}
    assert stats["panic_alerts_active"] == 0
