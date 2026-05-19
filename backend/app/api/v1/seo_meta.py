# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SEO Meta Tag Injection for Dynamic Pages.

Returns the SPA's index.html with page-specific <title>, og:title, og:description
injected for crawlers and social media previews.

Used by nginx: bot user-agents get proxied here instead of the static SPA.
"""
import json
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

# Substrings that _inject_meta will try to .replace() on the fetched shell.
# If any of these aren't in the shell, the corresponding meta-tag injection
# silently no-ops in production. The drift check below logs ERROR on each
# miss so monitoring catches Vite/index.html regressions early.
_REQUIRED_PLACEHOLDERS: tuple[str, ...] = (
    "<title>l/30 - Community Library</title>",
    'og:title" content="l/30 - Community Library"',
    'og:description" content="Search the catalog, reserve a room, check your holds, find events."',
    'twitter:title" content="l/30 - Community Library"',
    'twitter:description" content="Search the catalog, reserve a room, check your holds, find events."',
    'name="description" content="l/30 Library - Search the catalog, reserve a room, check your holds, find events."',
    'og:url" content="https://l30.org/"',
    'og:type" content="website"',
    '<link rel="canonical" href="https://l30.org/" />',
    '<meta name="robots" content="index, follow" />',
    'og:image" content="https://l30.org/og-image.png"',
    'twitter:image" content="https://l30.org/og-image.png"',
    "</head>",
)


def _validate_template_placeholders(html: str) -> None:
    """Log a single ERROR if any expected placeholder is missing from the SSR shell.

    Does not raise. _inject_meta is resilient -- missing placeholders mean
    that specific tag won't be replaced, but the rest of the shell still
    serves. The log line is the signal for monitoring.
    """
    missing = [p for p in _REQUIRED_PLACEHOLDERS if p not in html]
    if not missing:
        return
    logger.error(
        "SSR template drift: %d expected placeholder string(s) not found in the served "
        "frontend shell. _inject_meta replacements will silently no-op for these. "
        "Verify frontend/index.html source matches the replace targets in seo_meta.py. "
        "Missing: %s",
        len(missing),
        ", ".join(repr(p[:60]) for p in missing),
    )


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
            _validate_template_placeholders(_INDEX_HTML)
            return _INDEX_HTML

    # Fetch from frontend container via HTTP
    import httpx
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get("http://frontend:80/")
            if resp.status_code == 200 and "<title>" in resp.text:
                _INDEX_HTML = resp.text
                _validate_template_placeholders(_INDEX_HTML)
                return _INDEX_HTML
    except Exception as e:
        logger.warning("Could not fetch index.html from frontend: %s", e)

    # Minimal SEO-only fallback (crawlers only need meta tags)
    _INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="l/30 Library - Search the catalog, reserve a room, check your holds, find events." />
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
<link rel="canonical" href="https://l30.org/" />
</head>
<body><div id="root"></div></body>
</html>"""
    _validate_template_placeholders(_INDEX_HTML)
    return _INDEX_HTML


async def _inject_meta(
    title: str,
    description: str,
    *,
    canonical_url: str,
    og_type: str = "article",
    image: Optional[str] = None,
    json_ld: Optional[dict] = None,
    robots: Optional[str] = None,
) -> str:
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
        'name="description" content="l/30 Library - Search the catalog, reserve a room, check your holds, find events."',
        f'name="description" content="{_escape(description)}"',
    )
    html = html.replace(
        'og:url" content="https://l30.org/"',
        f'og:url" content="{_escape(canonical_url)}"',
    )
    html = html.replace(
        'og:type" content="website"',
        f'og:type" content="{_escape(og_type)}"',
    )
    html = html.replace(
        '<link rel="canonical" href="https://l30.org/" />',
        f'<link rel="canonical" href="{_escape(canonical_url)}" />',
    )
    if robots:
        html = html.replace(
            '<meta name="robots" content="index, follow" />',
            f'<meta name="robots" content="{_escape(robots)}" />',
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
    if json_ld:
        payload = json.dumps(json_ld, ensure_ascii=False).replace("</", "<\\/")
        ld_tag = f'<script type="application/ld+json">{payload}</script>'
        html = html.replace("</head>", f"  {ld_tag}\n  </head>", 1)
    return html


def _escape(s: str) -> str:
    """Escape HTML attribute content."""
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def _summarize_for_card(meeting: BoardMeeting) -> str:
    """Truncate description for the og:description/twitter:description card.

    ~200 chars to fit Twitter/Mastodon card preview without truncation by the
    unfurler. Fall back to a synthesized line when description is empty.
    """
    raw = (meeting.description or "").strip()
    if not raw:
        date_str = meeting.scheduled_date.strftime("%B %d, %Y") if meeting.scheduled_date else "an upcoming date"
        return f"L/30 Board {meeting.meeting_type or 'meeting'} on {date_str}"
    if len(raw) <= 200:
        return raw
    # word-boundary truncate
    cut = raw[:200].rsplit(" ", 1)[0]
    return f"{cut}\u2026"

def _meeting_event_jsonld(meeting: BoardMeeting) -> dict:
    """Build a schema.org Event payload mirroring the client-side injection
    from MeetingDetailPage.tsx (PR #784). Field-for-field parity so crawlers
    that index either copy see the same data.
    """
    start = meeting.start_time or meeting.scheduled_date
    end = meeting.end_time or meeting.start_time or meeting.scheduled_date

    payload: dict = {
        "@context": "https://schema.org",
        "@type": "Event",
        "name": meeting.title,
        "startDate": start.isoformat() if start else None,
        "endDate": end.isoformat() if end else None,
        "eventStatus": (
            "https://schema.org/EventCancelled"
            if meeting.is_cancelled
            else "https://schema.org/EventScheduled"
        ),
        "eventAttendanceMode": (
            "https://schema.org/OnlineEventAttendanceMode"
            if meeting.is_virtual
            else "https://schema.org/OfflineEventAttendanceMode"
        ),
        "organizer": {
            "@type": "GovernmentOrganization",
            "name": "L/30 Community Library",
            "url": "https://l30.org",
        },
    }
    if meeting.is_virtual:
        if meeting.virtual_meeting_url:
            payload["location"] = {
                "@type": "VirtualLocation",
                "url": meeting.virtual_meeting_url,
            }
    else:
        if meeting.location:
            payload["location"] = {
                "@type": "Place",
                "name": meeting.location,
                "address": meeting.location,
            }
    if meeting.description:
        payload["description"] = meeting.description
    return payload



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
            return HTMLResponse(await _inject_meta(
                title,
                desc,
                canonical_url=f"{settings.frontend_url.rstrip('/')}/ebooks/{ebook_id}",
                og_type="article",
                image=image,
            ))
        except MetisLibError:
            pass

    return HTMLResponse(await _get_index_html())


@router.get("/seo/board/meetings/{meeting_id}", response_class=HTMLResponse)
async def seo_board_meeting_detail(meeting_id: int, db: AsyncSession = Depends(get_db)):
    """Return index.html with board-meeting-specific meta tags for crawlers."""
    settings = get_settings()
    stmt = select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    try:
        result = await db.execute(stmt)
        meeting = result.scalar_one_or_none()
    except Exception:
        logger.exception("seo_board_meeting_detail: DB read failed; returning unmodified shell")
        return HTMLResponse(await _get_index_html())

    if meeting is None:
        return HTMLResponse(
            await _inject_meta(
                title="Meeting not found \u2014 l/30",
                description="This board meeting could not be found.",
                canonical_url=f"{settings.frontend_url.rstrip('/')}/board/meetings",
                og_type="website",
                robots="noindex,follow",
            ),
            status_code=404,
        )

    title = f"{meeting.title} \u2014 Board meeting \u2014 l/30"
    description = _summarize_for_card(meeting)
    canonical_url = f"{settings.frontend_url.rstrip('/')}/board/meetings/{meeting_id}"
    return HTMLResponse(
        await _inject_meta(
            title=title,
            description=description,
            canonical_url=canonical_url,
            og_type="article",
            json_ld=_meeting_event_jsonld(meeting),
        )
    )

def _extract_id_from_slug(slug: str) -> int | None:
    """Parse the trailing -<int> from a slug like 'pen-name-42'. Returns None if missing."""
    import re
    m = re.search(r"-(\d+)$", slug)
    if m:
        return int(m.group(1))
    # Plain integer slug (e.g. legacy /indie/author/42)
    try:
        return int(slug)
    except ValueError:
        return None


@router.get("/seo/indie/author/{slug}", response_class=HTMLResponse)
async def seo_indie_author_detail(slug: str, db: AsyncSession = Depends(get_db)):
    """Return index.html with indie author-specific meta tags for crawlers.

    Author data lives in local indie_authors table (pen_name, bio).
    The slug is <safe-pen_name>-<indie_authors.id> as generated by the frontend.
    Degrades to unmodified shell on unknown slug to avoid crawler deindex on stale URLs.
    """
    from ...models.indie_author import IndieAuthor

    settings = get_settings()
    author_id = _extract_id_from_slug(slug)
    if author_id is not None:
        try:
            result = await db.execute(select(IndieAuthor).where(IndieAuthor.id == author_id))
            author = result.scalar_one_or_none()
        except Exception:
            logger.exception("seo_indie_author_detail: DB read failed; returning shell")
            return HTMLResponse(await _get_index_html())

        if author and author.pen_name:
            title = f"{author.pen_name} — Indie Author — l/30 Library"
            description = (author.bio or f"Discover books by {author.pen_name} at l/30 Library.")[:200]
            image = author.profile_image_url
            return HTMLResponse(await _inject_meta(
                title,
                description,
                canonical_url=f"{settings.frontend_url.rstrip('/')}/indie/author/{slug}",
                og_type="article",
                image=image or None,
            ))

    # Unknown slug or no pen_name — degrade gracefully (don't 404, avoids crawler deindex)
    return HTMLResponse(await _get_index_html())


@router.get("/seo/indie/book/{slug}", response_class=HTMLResponse)
async def seo_indie_book_detail(slug: str, db: AsyncSession = Depends(get_db)):
    """Return index.html with indie book-specific meta tags for crawlers.

    Book data is fetched from MetisLib via the same pattern as seo_ebook_detail.
    The slug is <safe-title>-<metislib_ebook_id> as generated by the frontend.
    Degrades to unmodified shell on MetisLib miss or when MetisLib is disabled.
    """
    settings = get_settings()

    if settings.metislib_enabled:
        ebook_id = _extract_id_from_slug(slug)
        if ebook_id is not None:
            try:
                client = get_metislib_client()
                data = await client.get_ebook(ebook_id)
                title = f"{data.get('title', 'Ebook')} by {data.get('author_name') or data.get('author_pen_name', 'Unknown')} | l/30 Library"
                desc = (data.get("description") or f"Borrow {data.get('title', 'this ebook')} from l/30 Library.")[:200]
                image = data.get("cover_url")
                return HTMLResponse(await _inject_meta(
                    title,
                    desc,
                    canonical_url=f"{settings.frontend_url.rstrip('/')}/indie/book/{slug}",
                    og_type="article",
                    image=image or None,
                ))
            except MetisLibError:
                pass
            except Exception:
                logger.exception("seo_indie_book_detail: unexpected error; returning shell")

    return HTMLResponse(await _get_index_html())
