import logging
from datetime import datetime, timedelta
from typing import Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.indie_author import *
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter()

from .discovery_common import *

# ============================================================================

@router.get("/embed/book/{book_id}", response_class=HTMLResponse)
async def get_book_embed_widget(
    book_id: int,
    theme: str = Query("light", pattern="^(light|dark)$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get embeddable HTML widget for a book.

    Authors can embed this on their personal websites.
    """
    ebook = await get_approved_ebook(db, book_id)

    bg_color = "#ffffff" if theme == "light" else "#1a1a1a"
    text_color = "#333333" if theme == "light" else "#e5e5e5"
    accent_color = "#e07c24"

    rating_html = ""
    if ebook.average_rating:
        stars = "★" * int(ebook.average_rating) + "☆" * (5 - int(ebook.average_rating))
        rating_html = f'<div style="color: #fbbf24; font-size: 14px;">{stars} ({ebook.rating_count})</div>'

    html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }}
        .widget {{
            display: flex;
            gap: 12px;
            padding: 16px;
            background: {bg_color};
            border: 1px solid #e5e5e5;
            border-radius: 12px;
            max-width: 400px;
        }}
        .cover {{
            width: 80px;
            height: 120px;
            background: #f0f0f0;
            border-radius: 4px;
            overflow: hidden;
            flex-shrink: 0;
        }}
        .cover img {{ width: 100%; height: 100%; object-fit: cover; }}
        .info {{ flex: 1; color: {text_color}; }}
        .title {{ font-weight: 600; font-size: 16px; margin-bottom: 4px; }}
        .author {{ font-size: 14px; color: {accent_color}; margin-bottom: 8px; }}
        .stats {{ font-size: 12px; opacity: 0.7; margin-bottom: 8px; }}
        .cta {{
            display: inline-block;
            padding: 8px 16px;
            background: {accent_color};
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
        }}
        .cta:hover {{ opacity: 0.9; }}
        .badge {{
            display: inline-block;
            padding: 2px 8px;
            background: #22c55e;
            color: white;
            font-size: 11px;
            border-radius: 4px;
            margin-bottom: 8px;
        }}
    </style>
</head>
<body>
    <div class="widget">
        <div class="cover">
            {"<img src='" + ebook.cover_url + "' alt='Cover'>" if ebook.cover_url else ""}
        </div>
        <div class="info">
            <div class="title">{ebook.title}</div>
            <div class="author">by {ebook.author.pen_name}</div>
            {rating_html}
            <div class="badge">{"Available" if ebook.available_copies > 0 else "Waitlist"}</div>
            <div class="stats">{ebook.total_borrows} borrows</div>
            <a href="https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}"
               class="cta" target="_blank">
                Borrow Free
            </a>
        </div>
    </div>
</body>
</html>"""

    return HTMLResponse(content=html)


@router.get("/embed/author/{author_id}", response_class=HTMLResponse)
async def get_author_embed_widget(
    author_id: int,
    theme: str = Query("light", pattern="^(light|dark)$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get embeddable HTML widget for an author.

    Authors can embed this on their personal websites.
    """
    author = await get_verified_author(db, author_id)

    bg_color = "#ffffff" if theme == "light" else "#1a1a1a"
    text_color = "#333333" if theme == "light" else "#e5e5e5"
    accent_color = "#e07c24"

    html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }}
        .widget {{
            display: flex;
            gap: 12px;
            padding: 16px;
            background: {bg_color};
            border: 1px solid #e5e5e5;
            border-radius: 12px;
            max-width: 350px;
        }}
        .avatar {{
            width: 64px;
            height: 64px;
            background: #f0f0f0;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
        }}
        .avatar img {{ width: 100%; height: 100%; object-fit: cover; }}
        .info {{ flex: 1; color: {text_color}; }}
        .name {{ font-weight: 600; font-size: 16px; margin-bottom: 2px; display: flex; align-items: center; gap: 6px; }}
        .verified {{ color: #3b82f6; font-size: 14px; }}
        .stats {{ font-size: 13px; opacity: 0.7; margin-bottom: 8px; }}
        .cta {{
            display: inline-block;
            padding: 8px 16px;
            background: {accent_color};
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
        }}
        .cta:hover {{ opacity: 0.9; }}
    </style>
</head>
<body>
    <div class="widget">
        <div class="avatar">
            {"<img src='" + author.profile_image_url + "' alt='Profile'>" if author.profile_image_url else ""}
        </div>
        <div class="info">
            <div class="name">
                {author.pen_name}
                <span class="verified" title="Verified Author">✓</span>
            </div>
            <div class="stats">{author.approved_books} books · {author.total_borrows} borrows</div>
            <a href="https://library.example.com/indie/author/{generate_slug(author.pen_name, author.id)}"
               class="cta" target="_blank">
                View Books
            </a>
        </div>
    </div>
</body>
</html>"""

    return HTMLResponse(content=html)


