# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""`skip` paging on the public board meetings LIST endpoint (archive loads)."""

from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.board import BoardMeeting


@pytest.mark.asyncio
async def test_skip_pages_through_older_meetings(client: AsyncClient, test_db: AsyncSession):
    now = datetime.now(timezone.utc)
    for i in range(5):
        test_db.add(
            BoardMeeting(
                meeting_type="regular",
                title=f"Paging meeting {i}",
                scheduled_date=now - timedelta(days=30 * (i + 1)),
                notice_status="posted",
            )
        )
    await test_db.commit()

    first = await client.get("/api/v1/board/meetings", params={"limit": 2})
    second = await client.get("/api/v1/board/meetings", params={"limit": 2, "skip": 2})
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text

    first_ids = [m["id"] for m in first.json()]
    second_ids = [m["id"] for m in second.json()]
    assert len(first_ids) == 2 and len(second_ids) == 2
    assert not set(first_ids) & set(second_ids), (
        "skip must return the next page, not the same meetings"
    )

    everything = await client.get("/api/v1/board/meetings", params={"limit": 100})
    all_ids = [m["id"] for m in everything.json()]
    assert all_ids[:4] == first_ids + second_ids, "pages must follow the newest-first order"


@pytest.mark.asyncio
async def test_negative_skip_is_rejected(client: AsyncClient):
    resp = await client.get("/api/v1/board/meetings", params={"skip": -1})
    assert resp.status_code == 422
