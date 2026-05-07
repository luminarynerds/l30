# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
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
from app.models.catalog import CatalogItem, CatalogingStatus, ItemType, ItemStatus, CatalogImage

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




@router.get("/catalog.xml", response_class=Response)
async def get_opds_catalog(
    base_url: str = Query(default="https://l30.org", description="Base URL for links"),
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
            CatalogItem.cataloging_status == CatalogingStatus.CATALOGED,
            CatalogItem.sensitivity_level.in_(["public", "sensitive"])  # Exclude private items
        )
        .order_by(CatalogItem.updated_at.desc())
    )
    catalog_items = result.scalars().all()
    
    
    # Build OPDS feed
    feed_id = str(uuid.uuid4())
    feed_updated = datetime.utcnow().isoformat() + "Z"
    total_entries = len(catalog_items)
    
    xml = f'''<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:opds="http://opds-spec.org/2010/catalog" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <id>urn:uuid:{feed_id}</id>
  <title>L30 Library - OPDS Catalog</title>
  <subtitle>L30 Library Digital Collection</subtitle>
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
  
  <!-- Entries: {total_entries} books -->
'''
    
    # Add catalog items
    for item in catalog_items:
        xml += build_opds_entry(item, base_url, "catalog")
    
    
    xml += '</feed>\n'

    return Response(content=xml, media_type="application/atom+xml;profile=opds-catalog;kind=acquisition")
