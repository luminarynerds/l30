"""OPDS (Open Publication Distribution System) Feed Export.

Generates OPDS 2.0 Atom feed for library catalog.
Discoverable by Palace Project, other OPDS readers, and library apps.

OPDS Spec: https://opds-spec.org/
"""

import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.catalog import CatalogItem, ItemType, ItemStatus, CatalogImage
from app.models.indie_author import IndieEbook, EbookSubmissionStatus

router = APIRouter(prefix="/opds", tags=["opds"])


def escape_xml(text: Optional[str]) -> str:
    """Escape XML special characters."""
    if not text:
        return ""
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&apos;")
    )


def get_cover_url(item: CatalogItem, base_url: str) -> Optional[str]:
    """Get cover image URL, preferring first image if available."""
    if item.images and len(item.images) > 0:
        img = item.images[0]
        if img.image_url:
            # Handle relative URLs
            if img.image_url.startswith("http"):
                return img.image_url
            return f"{base_url}{img.image_url}"
    if item.cover_url:
        if item.cover_url.startswith("http"):
            return item.cover_url
        return f"{base_url}{item.cover_url}"
    return None


def build_opds_entry(
    item: CatalogItem, 
    base_url: str, 
    item_type: str = "catalog"
) -> str:
    """Build single OPDS entry (book) XML."""
    
    item_id = item.isbn or f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, f'l30-catalog-{item.id}')}"
    cover_url = get_cover_url(item, base_url)
    
    # Generate download/acquire link
    download_url = f"{base_url}/api/v1/books/{item.id}/download"
    
    # Format publication year as ISO date if available
    pub_date = f"{item.publication_year}-01-01" if item.publication_year else None
    
    entry = f'''  <entry>
    <id>{escape_xml(item_id)}</id>
    <title>{escape_xml(item.title)}</title>
'''
    
    if item.author:
        entry += f'    <author><name>{escape_xml(item.author)}</name></author>\n'
    
    if pub_date:
        entry += f'    <published>{pub_date}</published>\n'
    
    entry += f'    <updated>{item.updated_at.isoformat() if hasattr(item, "updated_at") else datetime.utcnow().isoformat()}Z</updated>\n'
    
    if item.description:
        entry += f'    <summary>{escape_xml(item.description[:500])}</summary>\n'
    
    if cover_url:
        entry += f'    <link rel="cover" href="{escape_xml(cover_url)}" type="image/jpeg"/>\n'
        entry += f'    <link rel="thumbnail" href="{escape_xml(cover_url)}" type="image/jpeg"/>\n'
    
    # Add acquisition link (EPUB download)
    entry += f'    <link rel="http://opds-spec.org/acquisition" href="{escape_xml(download_url)}" type="application/epub+zip"/>\n'
    
    # Metadata
    if item.subjects:
        for subject in item.subjects.split(","):
            subject = subject.strip()
            if subject:
                entry += f'    <category term="{escape_xml(subject)}" label="{escape_xml(subject)}"/>\n'
    
    if item.publisher:
        entry += f'    <dc:publisher>{escape_xml(item.publisher)}</dc:publisher>\n'
    
    if item.isbn:
        entry += f'    <dc:identifier>{escape_xml(item.isbn)}</dc:identifier>\n'
    
    if item.page_count:
        entry += f'    <dc:extent>{item.page_count}</dc:extent>\n'
    
    entry += '  </entry>\n'
    
    return entry


def build_indie_opds_entry(
    ebook: IndieEbook,
    base_url: str
) -> str:
    """Build OPDS entry for indie ebook."""
    
    ebook_id = ebook.isbn or f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, f'l30-indie-{ebook.id}')}"
    
    # Cover URL
    cover_url = None
    if ebook.cover_url:
        if ebook.cover_url.startswith("http"):
            cover_url = ebook.cover_url
        else:
            cover_url = f"{base_url}{ebook.cover_url}"
    
    # Download link for indie ebook
    download_url = f"{base_url}/api/v1/indie/lending/download/{ebook.id}"
    
    entry = f'''  <entry>
    <id>{escape_xml(ebook_id)}</id>
    <title>{escape_xml(ebook.title)}</title>
'''
    
    if ebook.author_id:
        # Simplified: assume author name available via relationship
        entry += f'    <author><name>Indie Author</name></author>\n'
    
    pub_date = f"{ebook.publication_year}-01-01" if ebook.publication_year else None
    if pub_date:
        entry += f'    <published>{pub_date}</published>\n'
    
    entry += f'    <updated>{datetime.utcnow().isoformat()}Z</updated>\n'
    
    if ebook.description:
        entry += f'    <summary>{escape_xml(ebook.description[:500])}</summary>\n'
    
    if cover_url:
        entry += f'    <link rel="cover" href="{escape_xml(cover_url)}" type="image/jpeg"/>\n'
        entry += f'    <link rel="thumbnail" href="{escape_xml(cover_url)}" type="image/jpeg"/>\n'
    
    # Acquisition link
    entry += f'    <link rel="http://opds-spec.org/acquisition" href="{escape_xml(download_url)}" type="application/epub+zip"/>\n'
    
    # Metadata
    if ebook.genre:
        entry += f'    <category term="{escape_xml(ebook.genre)}" label="{escape_xml(ebook.genre)}"/>\n'
    
    if ebook.subjects:
        for subject in ebook.subjects:
            entry += f'    <category term="{escape_xml(subject)}" label="{escape_xml(subject)}"/>\n'
    
    if ebook.isbn:
        entry += f'    <dc:identifier>{escape_xml(ebook.isbn)}</dc:identifier>\n'
    
    if ebook.page_count_estimate:
        entry += f'    <dc:extent>{ebook.page_count_estimate}</dc:extent>\n'
    
    entry += '  </entry>\n'
    
    return entry


@router.get("/catalog.xml", response_class=Response)
async def get_opds_catalog(
    base_url: str = Query(default="https://littleschitt.com", description="Base URL for links"),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate OPDS 2.0 Atom feed for L30 catalog.
    
    Discoverable by Palace Project, OPDS readers, and library apps.
    
    Usage:
    - Palace: Register this URL in admin panel
    - Manual: Open with Thorium reader or similar
    """
    
    # Fetch available books
    result = await db.execute(
        select(CatalogItem)
        .where(
            CatalogItem.item_type == ItemType.book,
            CatalogItem.status == ItemStatus.available,
            CatalogItem.sensitivity_level.in_(["public", "sensitive"])  # Exclude private items
        )
        .order_by(CatalogItem.updated_at.desc())
    )
    catalog_items = result.scalars().all()
    
    # Fetch approved indie ebooks
    indie_result = await db.execute(
        select(IndieEbook)
        .where(IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
        .order_by(IndieEbook.approved_at.desc())
    )
    indie_ebooks = indie_result.scalars().all()
    
    # Build OPDS feed
    feed_id = str(uuid.uuid4())
    feed_updated = datetime.utcnow().isoformat() + "Z"
    total_entries = len(catalog_items) + len(indie_ebooks)
    
    xml = f'''<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:opds="http://opds-spec.org/2010/catalog" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <id>urn:uuid:{feed_id}</id>
  <title>L30 Library - OPDS Catalog</title>
  <subtitle>Little Schitt Creek Library Digital Collection</subtitle>
  <updated>{feed_updated}</updated>
  
  <link rel="self" href="{escape_xml(base_url)}/api/v1/opds/catalog.xml" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
  <link rel="start" href="{escape_xml(base_url)}/api/v1/opds/catalog.xml" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
  
  <author>
    <name>L30 Library</name>
    <uri>{escape_xml(base_url)}</uri>
  </author>
  
  <!-- Feed Statistics -->
  <dc:issued>{feed_updated}</dc:issued>
  <dc:language>en</dc:language>
  
  <!-- Entries: {total_entries} books total ({len(catalog_items)} library + {len(indie_ebooks)} indie) -->
'''
    
    # Add catalog items
    for item in catalog_items:
        xml += build_opds_entry(item, base_url, "catalog")
    
    # Add indie ebooks
    for ebook in indie_ebooks:
        xml += build_indie_opds_entry(ebook, base_url)
    
    xml += '</feed>\n'

    return Response(content=xml, media_type="application/atom+xml;profile=opds-catalog;kind=acquisition")
