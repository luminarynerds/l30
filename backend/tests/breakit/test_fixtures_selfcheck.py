# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest

pytestmark = [pytest.mark.breakit, pytest.mark.asyncio]


async def test_patrons_are_distinct_and_authed(patron_a, patron_b, client):
    assert patron_a["user"].id != patron_b["user"].id
    # Real token reaches a patron-only endpoint (real auth dependency runs).
    resp = await client.get("/api/v1/patron/account", headers=patron_a["headers"])
    assert resp.status_code == 200, f"real-token auth failed: {resp.status_code} {resp.text[:200]}"
