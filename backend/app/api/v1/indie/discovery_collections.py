"""
Indie Author Discovery - Collections & Feeds Endpoints

Provides curated collections, feeds for discovery and syndication (RSS/Atom),
and embeddable widgets for authors and books.

Supports MetisLib platform backend (when metislib_enabled=True)
with automatic fallback to local database queries.
"""

from datetime import datetime
from html import escape as html_escape
from typing import List, Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy import select, func, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from app.core.datetime_utils import utc_now

router = APIRouter(prefix="/indie/public", tags=["indie-collections"])


# ============================================================================
# Response Models
# ============================================================================

class BookCardResponse(BaseModel):
    """Compact book card for lists"""
    id: int
    slug: str
    title: str
    description: str
    cover_url: Optional[str] = None
    genre: Optional[str] = None
    content_rating: ContentRating
    author_id: int
    author_pen_name: str
    available_copies: int
    total_copies: int
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int


class CollectionResponse(BaseModel):
    """Public collection"""
    id: int
    slug: str
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    curator_name: str
    book_count: int
    books: List[BookCardResponse]
    created_at: datetime


# ============================================================================
# Helper Functions
# ============================================================================

def generate_slug(title: str, id: int) -> str:
    """Generate a URL-friendly slug from title and ID"""
    import re
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower())
    slug = slug.strip('-')
    slug = slug[:50]
    return f"{slug}-{id}"


def ebook_to_card(ebook: IndieEbook) -> BookCardResponse:
    """Convert ebook model to card response"""
    return BookCardResponse(
        id=ebook.id,
        slug=generate_slug(ebook.title, ebook.id),
        title=ebook.title,
        description=ebook.description[:200] + "..." if len(ebook.description) > 200 else ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        content_rating=ebook.content_rating,
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name if ebook.author else "Unknown",
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows
    )


# ============================================================================
# Public Collections
# ============================================================================

@router.get("/collections", response_model=List[dict])
async def list_collections(
    db: AsyncSession = Depends(get_db)
):
    """List public curated collections"""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.get_collections(include_library=True)
            return result.get("items", []) if isinstance(result, dict) else result
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    collections = []

    # Summer Reads - light fiction
    summer_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Romance", "Fiction", "Contemporary"]))
    )
    summer_count = summer_result.scalar() or 0
    if summer_count > 0:
        collections.append({
            "id": "summer-reads",
            "slug": "summer-reads",
            "title": "Summer Reads",
            "description": "Light, breezy reads perfect for lazy afternoons",
            "book_count": summer_count
        })

    # Local Voices - local history
    local_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Local History", "Biography", "Non-Fiction"]))
    )
    local_count = local_result.scalar() or 0
    if local_count > 0:
        collections.append({
            "id": "local-voices",
            "slug": "local-voices",
            "title": "Local Voices",
            "description": "Stories from your neighbors and community",
            "book_count": local_count
        })

    # Page Turners - thrillers and mysteries
    thriller_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Mystery", "Thriller", "Horror"]))
    )
    thriller_count = thriller_result.scalar() or 0
    if thriller_count > 0:
        collections.append({
            "id": "page-turners",
            "slug": "page-turners",
            "title": "Page Turners",
            "description": "Can't-put-down mysteries and thrillers",
            "book_count": thriller_count
        })

    # Highly Rated
    rated_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.average_rating >= 4.0, IndieEbook.rating_count >= 5)
    )
    rated_count = rated_result.scalar() or 0
    if rated_count > 0:
        collections.append({
            "id": "highly-rated",
            "slug": "highly-rated",
            "title": "Highly Rated",
            "description": "Community favorites with 4+ star ratings",
            "book_count": rated_count
        })

    return collections


@router.get("/collection/{slug}", response_model=CollectionResponse)
async def get_collection(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get books in a collection"""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # MetisLib collections use integer IDs; static slugs fall through to local
            try:
                collection_id = int(slug)
                return await client.get_collection(collection_id, page=page, per_page=per_page)
            except ValueError:
                pass  # Static slug like "summer-reads", fall through to local logic
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Collection not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    # Define collection filters
    collection_filters = {
        "summer-reads": IndieEbook.genre.in_(["Romance", "Fiction", "Contemporary"]),
        "local-voices": IndieEbook.genre.in_(["Local History", "Biography", "Non-Fiction"]),
        "page-turners": IndieEbook.genre.in_(["Mystery", "Thriller", "Horror"]),
        "highly-rated": and_(IndieEbook.average_rating >= 4.0, IndieEbook.rating_count >= 5),
    }

    collection_meta = {
        "summer-reads": {"title": "Summer Reads", "description": "Light, breezy reads perfect for lazy afternoons"},
        "local-voices": {"title": "Local Voices", "description": "Stories from your neighbors and community"},
        "page-turners": {"title": "Page Turners", "description": "Can't-put-down mysteries and thrillers"},
        "highly-rated": {"title": "Highly Rated", "description": "Community favorites with 4+ star ratings"},
    }

    if slug not in collection_filters:
        raise HTTPException(status_code=404, detail="Collection not found")

    collection_filter = collection_filters[slug]
    meta = collection_meta[slug]

    # Get total
    count_result = await db.execute(
        select(func.count(IndieEbook.id)).where(base_filter, collection_filter)
    )
    total = count_result.scalar() or 0

    # Get books
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter, collection_filter)
        .order_by(desc(IndieEbook.total_borrows))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    ebooks = result.scalars().all()

    return CollectionResponse(
        id=slug,
        slug=slug,
        title=meta["title"],
        description=meta["description"],
        cover_url=None,
        curator_name="Library Staff",
        book_count=total,
        books=[ebook_to_card(e) for e in ebooks],
        created_at=datetime.now()
    )


# ============================================================================
# Discovery Feed (infinite scroll)
# ============================================================================

@router.get("/feed", response_model=List[BookCardResponse])
async def get_discovery_feed(
    cursor: Optional[int] = Query(None, description="Last seen book ID for pagination"),
    limit: int = Query(20, ge=1, le=50),
    genre: Optional[str] = None,
    content_rating: Optional[ContentRating] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get infinite scroll discovery feed."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            filters = {}
            if genre:
                filters["genre"] = genre
            if content_rating:
                filters["content_rating"] = content_rating.value
            if cursor:
                filters["cursor"] = cursor
            result = await client.search_catalog(filters=filters, per_page=limit)
            return result.get("items", []) if isinstance(result, dict) else result
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]

    if cursor:
        filters.append(IndieEbook.id < cursor)

    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    if content_rating:
        filters.append(IndieEbook.content_rating == content_rating)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.id))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    return [ebook_to_card(e) for e in ebooks]


# ============================================================================
# RSS/Atom Feeds (always local - generates XML requiring model access)
# ============================================================================

@router.get("/feed.rss", response_class=Response)
async def get_rss_feed(
    genre: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get RSS feed of new releases."""
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.created_at))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    # Build RSS XML
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")

    title_text = f"Indie Books - {genre}" if genre else "Indie Books - New Releases"
    ET.SubElement(channel, "title").text = title_text
    ET.SubElement(channel, "link").text = "https://library.example.com/indie"
    ET.SubElement(channel, "description").text = "New indie ebooks from local authors"
    ET.SubElement(channel, "language").text = "en-us"
    ET.SubElement(channel, "lastBuildDate").text = utc_now().strftime("%a, %d %b %Y %H:%M:%S GMT")

    for ebook in ebooks:
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = ebook.title
        ET.SubElement(item, "link").text = f"https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}"
        ET.SubElement(item, "description").text = ebook.description[:500]
        ET.SubElement(item, "author").text = ebook.author.pen_name if ebook.author else "Unknown"
        ET.SubElement(item, "pubDate").text = ebook.created_at.strftime("%a, %d %b %Y %H:%M:%S GMT")
        ET.SubElement(item, "guid").text = str(ebook.id)
        if ebook.genre:
            ET.SubElement(item, "category").text = ebook.genre

    xml_str = ET.tostring(rss, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/rss+xml",
        headers={"Content-Disposition": "inline; filename=indie-books.rss"}
    )


@router.get("/feed.atom", response_class=Response)
async def get_atom_feed(
    genre: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get Atom feed of new releases."""
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.created_at))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    # Build Atom XML
    ns = "http://www.w3.org/2005/Atom"
    feed = ET.Element("feed", xmlns=ns)

    title_text = f"Indie Books - {genre}" if genre else "Indie Books - New Releases"
    ET.SubElement(feed, "title").text = title_text
    ET.SubElement(feed, "id").text = "tag:library.example.com,2024:indie-books"
    ET.SubElement(feed, "updated").text = utc_now().isoformat() + "Z"

    link = ET.SubElement(feed, "link")
    link.set("href", "https://library.example.com/indie")
    link.set("rel", "alternate")

    for ebook in ebooks:
        entry = ET.SubElement(feed, "entry")
        ET.SubElement(entry, "title").text = ebook.title
        ET.SubElement(entry, "id").text = f"tag:library.example.com,2024:book:{ebook.id}"

        link = ET.SubElement(entry, "link")
        link.set("href", f"https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}")
        link.set("rel", "alternate")

        ET.SubElement(entry, "updated").text = ebook.created_at.isoformat() + "Z"
        ET.SubElement(entry, "summary").text = ebook.description[:500]

        author_elem = ET.SubElement(entry, "author")
        ET.SubElement(author_elem, "name").text = ebook.author.pen_name if ebook.author else "Unknown"

    xml_str = ET.tostring(feed, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/atom+xml",
        headers={"Content-Disposition": "inline; filename=indie-books.atom"}
    )


# ============================================================================
# Embed Widgets (always local - generates HTML requiring model access)
# ============================================================================

@router.get("/embed/book/{book_id}", response_class=HTMLResponse)
async def get_book_embed_widget(
    book_id: int,
    theme: str = Query("light", pattern="^(light|dark)$"),
    db: AsyncSession = Depends(get_db)
):
    """Get embeddable HTML widget for a book."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == book_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Book not found")

    bg_color = "#ffffff" if theme == "light" else "#1a1a1a"
    text_color = "#333333" if theme == "light" else "#e5e5e5"
    accent_color = "#e07c24"

    safe_title = html_escape(ebook.title)
    safe_author = html_escape(ebook.author.pen_name)
    safe_cover_url = html_escape(ebook.cover_url or "", quote=True)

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
            {"<img src='" + safe_cover_url + "' alt='Cover'>" if ebook.cover_url else ""}
        </div>
        <div class="info">
            <div class="title">{safe_title}</div>
            <div class="author">by {safe_author}</div>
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
    """Get embeddable HTML widget for an author."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    safe_name = html_escape(author.pen_name)
    safe_avatar_url = html_escape(author.profile_image_url or "", quote=True)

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
            {"<img src='" + safe_avatar_url + "' alt='Profile'>" if author.profile_image_url else ""}
        </div>
        <div class="info">
            <div class="name">
                {safe_name}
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
