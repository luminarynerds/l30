# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Regression for anonymous reading lists and creator-filtered pagination."""

import pytest

from app.models.reading_list import ReadingList

pytestmark = [pytest.mark.smoke, pytest.mark.asyncio]


async def test_anonymous_lists_and_filtered_totals(public_client, test_db, test_patron, test_staff):
    test_db.add_all([
        ReadingList(user_id=test_patron.id, name="Maps", is_public=True),
        ReadingList(user_id=test_patron.id, name="Maps private", is_public=False),
        ReadingList(user_id=test_patron.id, name="Birds", is_public=True),
        ReadingList(user_id=test_staff.id, name="Maps abroad", is_public=True),
    ])
    await test_db.flush()
    endpoint = "/api/v1/reading-lists/public"
    params = {"sort": "alphabetical", "per_page": 10}
    response = await public_client.get(endpoint, params=params)
    assert response.status_code == 200
    assert [item["name"] for item in response.json()["data"]] == ["Birds", "Maps", "Maps abroad"]
    assert response.json()["pagination"]["total_count"] == 3

    selected = {**params, "creator_id": test_patron.id, "search": "maps"}
    response = await public_client.get(endpoint, params=selected)
    assert response.status_code == 200
    assert [item["name"] for item in response.json()["data"]] == ["Maps"]
    assert response.json()["pagination"]["total_count"] == 1

    response = await public_client.get(endpoint, params={**selected, "page": 2})
    assert response.status_code == 200
    assert response.json()["data"] == []
    assert response.json()["pagination"]["total_count"] == 1
