"""Service for creating and syncing catalog items for indie ebooks."""
import logging
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogItem, ItemType, ItemStatus
from ..models.indie_author import IndieEbook, IndieAuthor

logger = logging.getLogger(__name__)


async def create_catalog_item_for_ebook(
    db: AsyncSession, ebook: IndieEbook, author: IndieAuthor
) -> CatalogItem:
    """Create a CatalogItem linked to an approved indie ebook."""
    if ebook.catalog_item_id:
        existing = await db.get(CatalogItem, ebook.catalog_item_id)
        if existing:
            return existing

    catalog_item = CatalogItem(
        title=ebook.title,
        author=author.pen_name,
        item_type=ItemType.ebook,
        status=ItemStatus.available,
        isbn=ebook.isbn,
        cover_url=ebook.cover_url if ebook.cover_url and len(ebook.cover_url) <= 500 else None,
        description=ebook.description,
        subjects=ebook.subjects if isinstance(ebook.subjects, str) else None,
        publication_year=ebook.publication_year,
        page_count=ebook.page_count_estimate,
    )
    db.add(catalog_item)
    await db.flush()

    ebook.catalog_item_id = catalog_item.id
    await db.flush()

    logger.info(
        "Created catalog item %d for indie ebook %d (%s)",
        catalog_item.id, ebook.id, ebook.title,
    )
    return catalog_item


async def sync_catalog_item_status(
    db: AsyncSession, ebook: IndieEbook
) -> None:
    """Sync the linked catalog item's status based on ebook availability."""
    if not ebook.catalog_item_id:
        return
    catalog_item = await db.get(CatalogItem, ebook.catalog_item_id)
    if not catalog_item:
        return
    if ebook.available_copies <= 0:
        if catalog_item.status != ItemStatus.checked_out:
            catalog_item.status = ItemStatus.checked_out
    else:
        if catalog_item.status == ItemStatus.checked_out:
            catalog_item.status = ItemStatus.available


async def withdraw_catalog_item(
    db: AsyncSession, ebook: IndieEbook
) -> None:
    """Mark the linked catalog item as withdrawn when ebook is unpublished."""
    if not ebook.catalog_item_id:
        return
    catalog_item = await db.get(CatalogItem, ebook.catalog_item_id)
    if not catalog_item:
        return
    catalog_item.status = ItemStatus.withdrawn
    logger.info("Withdrew catalog item %d for unpublished ebook %d", catalog_item.id, ebook.id)
