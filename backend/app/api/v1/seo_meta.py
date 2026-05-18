# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SEO Meta Tag Injection for Dynamic Pages.

Returns the SPA's index.html with page-specific <title>, og:title, og:description
injected for crawlers and social media previews.

Used by nginx: bot user-agents get proxied here instead of the static SPA.
"""
import logging
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.config import get_settings
from ...services.metislib_client import get_metislib_client
from ...services.metislib_errors import MetisLibError
from ...models.board import BoardMeeting

logger = logging.getLogger(__name__)

router = APIRouter(tags=["seo"])

# Cache the template HTML in memory
_INDEX_HTML: Optional[str] = None


async def _get_index_html() -> str:
    """Fetch the frontend index.html template. Cached after first fetch."""
    global _INDEX_HTML
    if _INDEX_HTML is not None:
        return _INDEX_HTML

    # Try local file paths first
    for path in [
        Path("/usr/share/nginx/html/index.html"),
        Path("/app/static/index.html"),
    ]:
        if path.exists():
            _INDEX_HTML = path.read_text()
            return _INDEX_HTML

    # Fetch from frontend container via HTTP
    import httpx
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get("http://frontend:80/")
            if resp.status_code == 200 and "<title>" in resp.text:
                _INDEX_HTML = resp.text
                return _INDEX_HTML
    except Exception as e:
        logger.warning("Could not fetch index.html from frontend: %s", e)

    # Minimal SEO-only fallback (crawlers only need meta tags)
    _INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="L30 Library" />
<title>l/30 - Community Library</title>
<meta property="og:site_name" content="L30 Library">
<meta property="og:type" content="website">
<meta property="og:url" content="https://l30.org/">
<meta property="og:title" content="l/30 - Community Library">
<meta property="og:description" content="Search the catalog, reserve a room, check your holds, find events.">
<meta property="og:image" content="https://l30.org/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="l/30 - Community Library">
<meta name="twitter:description" content="Search the catalog, reserve a room, check your holds, find events.">
<meta name="twitter:image" content="https://l30.org/og-image.png">
</head>
<body><div id="root"></div></body>
</html>"""
    return _INDEX_HTML


async def _inject_meta(title: str, description: str, image: Optional[str] = None) -> str:
    """Replace generic meta tags in index.html with page-specific ones."""
    html = await _get_index_html()
    html = html.replace(
        "<title>l/30 - Community Library</title>",
        f"<title>{_escape(title)}</title>",
    )
    html = html.replace(
        'og:title" content="l/30 - Community Library"',
        f'og:title" content="{_escape(title)}"',
    )
    html = html.replace(
        'og:description" content="Search the catalog, reserve a room, check your holds, find events."',
        f'og:description" content="{_escape(description)}"',
    )
    html = html.replace(
        'twitter:title" content="l/30 - Community Library"',
        f'twitter:title" content="{_escape(title)}"',
    )
    html = html.replace(
        'twitter:description" content="Search the catalog, reserve a room, check your holds, find events."',
        f'twitter:description" content="{_escape(description)}"',
    )
    html = html.replace(
        'name="description" content="L30 Library - Search the catalog, reserve a room, check your holds, find events."',
        f'name="description" content="{_escape(description)}"',
    )
    if image:
        html = html.replace(
            'og:image" content="https://l30.org/og-image.png"',
            f'og:image" content="{_escape(image)}"',
        )
        html = html.replace(
            'twitter:image" content="https://l30.org/og-image.png"',
            f'twitter:image" content="{_escape(image)}"',
        )
    return html


def _escape(s: str) -> str:
    """Escape HTML attribute content."""
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")



@router.get("/seo/ebooks/{ebook_id}", response_class=HTMLResponse)
async def seo_ebook_detail(ebook_id: int, db: AsyncSession = Depends(get_db)):
    """Return index.html with ebook-specific meta tags for crawlers."""
    settings = get_settings()

    # Try MetisLib
    if settings.metislib_enabled:
        try:
            client = get_metislib_client()
            data = await client.get_ebook(ebook_id)
            title = f"{data.get('title', 'Ebook')} by {data.get('author_name', 'Unknown')} | L30 Library"
            desc = (data.get("description") or f"Borrow {data.get('title', 'this ebook')} from L30 Library.")[:200]
            image = data.get("cover_url")
            return HTMLResponse(await _inject_meta(title, desc, image))
        except MetisLibError:
            pass

    return HTMLResponse(await _get_index_html())


@router.get("/seo/board/meetings/{meeting_id}", response_class=HTMLResponse)
async def seo_board_meeting_detail(meeting_id: int, db: AsyncSession = Depends(get_db)):
    """Return index.html with board-meeting-specific meta tags for crawlers."""
    stmt = select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    result = await db.execute(stmt)
    meeting = result.scalar_one_or_none()
    if meeting is None:
        return HTMLResponse(await _get_index_html(), status_code=404)

    title = f"{meeting.title} — Board meeting — l/30"
    description = meeting.description or f"L/30 board meeting on {meeting.scheduled_date.strftime('%B %d, %Y')}"
    return HTMLResponse(await _inject_meta(title, description[:200]))
