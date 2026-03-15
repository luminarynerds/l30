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

@router.get("/feed.rss", response_class=Response)
async def get_rss_feed(
    genre: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """
    Get RSS feed of new releases.

    Optional genre filter for genre-specific feeds.
    """
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        filters.append(IndieEbook.genre.ilike(f"%{genre}%"))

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
    """
    Get Atom feed of new releases.
    """
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        filters.append(IndieEbook.genre.ilike(f"%{genre}%"))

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


