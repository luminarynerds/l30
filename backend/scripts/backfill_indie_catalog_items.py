# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""One-time backfill: create catalog items for approved indie ebooks missing one."""
import asyncio
import logging
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy import select, text
from sqlalchemy.orm import selectinload

from app.core.database import get_async_session
from app.models.indie_author import IndieEbook, EbookSubmissionStatus
from app.services.indie_catalog_service import create_catalog_item_for_ebook

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def backfill():
    async with get_async_session() as db:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.catalog_item_id.is_(None),
            )
        )
        ebooks = result.scalars().all()

        if not ebooks:
            logger.info("No approved ebooks missing catalog items. Nothing to do.")
            return

        logger.info("Found %d approved ebooks without catalog items.", len(ebooks))

        created = 0
        for ebook in ebooks:
            try:
                await create_catalog_item_for_ebook(db, ebook, ebook.author)
                created += 1
            except Exception as e:
                logger.error("Failed for ebook %d (%s): %s", ebook.id, ebook.title, e)
                await db.rollback()

        await db.commit()

        await db.execute(
            text("SELECT setval('catalog_items_id_seq', (SELECT COALESCE(MAX(id), 1) FROM catalog_items))")
        )
        await db.commit()

        logger.info("Backfill complete: %d catalog items created.", created)


if __name__ == "__main__":
    asyncio.run(backfill())
