# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for SSR board-meeting OG cards (/api/v1/seo/board/meetings/{id}).

The route is hit by nginx for crawler user-agents to inject per-meeting
<title>, og:*, twitter:*, canonical, and schema.org Event JSON-LD into
the SPA shell.
"""
from datetime import datetime, timedelta, timezone
import json
import re
from pathlib import Path

import pytest

from app.core.config import get_settings
from app.models.board import BoardMeeting


@pytest.fixture(autouse=True)
def _stub_ssr_index_html(monkeypatch):
    """Make SSR tests use the real frontend/index.html template.

    Production seo_meta.py fetches http://frontend:80/ when running inside
    the backend container; on the host pytest runs from, that URL is not
    the L30 frontend. We monkeypatch the cache + the fetch function so
    tests see the actual source template that production string-replaces
    against.
    """
    import app.api.v1.seo_meta as seo_meta_module

    template_path = Path(__file__).resolve().parents[4] / "frontend" / "index.html"
    template = template_path.read_text()

    async def _stubbed_get_index_html() -> str:
        return template

    monkeypatch.setattr(seo_meta_module, "_get_index_html", _stubbed_get_index_html)
    monkeypatch.setattr(seo_meta_module, "_INDEX_HTML", None)
    yield


@pytest.fixture
async def sample_meeting(test_db):
    """Seed a single non-cancelled in-person meeting with full descriptive data."""
    now = datetime.now(timezone.utc)
    meeting = BoardMeeting(
        meeting_type="regular",
        title="January Regular Board Meeting",
        description="Monthly trustee business meeting; budget review and committee reports.",
        scheduled_date=now + timedelta(days=14),
        start_time=now + timedelta(days=14),
        end_time=now + timedelta(days=14, hours=2),
        location="Main Branch — Community Room",
        is_virtual=False,
        is_cancelled=False,
    )
    test_db.add(meeting)
    await test_db.commit()
    await test_db.refresh(meeting)
    return meeting


@pytest.mark.asyncio
async def test_meeting_title_appears_in_html_title(client, sample_meeting):
    """The <title> tag must contain the meeting title."""
    resp = await client.get(f"/api/v1/seo/board/meetings/{sample_meeting.id}")
    assert resp.status_code == 200
    assert sample_meeting.title in resp.text
    # And it's in the <title> specifically, not just the body
    m = re.search(r"<title>([^<]+)</title>", resp.text)
    assert m is not None
    assert sample_meeting.title in m.group(1)

@pytest.mark.asyncio
async def test_og_url_and_canonical_are_meeting_specific(client, sample_meeting):
    """og:url, twitter:url-equivalent, and <link rel='canonical'> must point at the meeting."""
    settings = get_settings()
    expected_url = f"{settings.frontend_url.rstrip('/')}/board/meetings/{sample_meeting.id}"
    resp = await client.get(f"/api/v1/seo/board/meetings/{sample_meeting.id}")
    assert resp.status_code == 200
    assert f'og:url" content="{expected_url}"' in resp.text
    assert f'canonical" href="{expected_url}"' in resp.text


@pytest.mark.asyncio
async def test_og_type_is_article_for_meetings(client, sample_meeting):
    """Meeting pages should declare og:type=article so unfurlers use the larger card."""
    resp = await client.get(f"/api/v1/seo/board/meetings/{sample_meeting.id}")
    assert resp.status_code == 200
    assert 'og:type" content="article"' in resp.text
    assert 'og:type" content="website"' not in resp.text

