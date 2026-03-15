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

@router.get("/sitemap.xml", response_class=Response)
async def get_sitemap(
    db: AsyncSession = Depends(get_db)
):
    """
    Generate sitemap for all public indie pages.

    Includes: books, authors, genres, collections
    """
    base_url = "https://library.example.com"

    # Start sitemap
    urlset = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")

    # Add discovery page
    url = ET.SubElement(urlset, "url")
    ET.SubElement(url, "loc").text = f"{base_url}/indie/discover"
    ET.SubElement(url, "changefreq").text = "daily"
    ET.SubElement(url, "priority").text = "1.0"

    # Add all approved books
    books_result = await db.execute(
        select(IndieEbook)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
    )
    for ebook in books_result.scalars().all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/book/{generate_slug(ebook.title, ebook.id)}"
        ET.SubElement(url, "lastmod").text = ebook.updated_at.isoformat() if ebook.updated_at else ebook.created_at.isoformat()
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.8"

    # Add all verified authors
    authors_result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    for author in authors_result.scalars().all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/author/{generate_slug(author.pen_name, author.id)}"
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.7"

    # Add genre pages
    genres_result = await db.execute(
        select(IndieEbook.genre)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.genre.isnot(None)
        )
        .distinct()
    )
    for (genre,) in genres_result.all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/genre/{genre.lower().replace(' ', '-')}"
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.6"

    xml_str = ET.tostring(urlset, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/xml"
    )
