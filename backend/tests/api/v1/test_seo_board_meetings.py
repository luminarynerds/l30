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

import pytest

from app.core.config import get_settings
from app.models.board import BoardMeeting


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
