# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""One-time backfill: BIBFRAME rows for catalog_items created during the
sync-broken window (2026-04-30 deployment through PRs #239+#241 merge).

The BIBFRAME dual-write was 100% non-functional during this window. The
original 2026-04-30 migration populated everything that existed at backfill
time; this script catches up catalog_items created or first-touched after.

Idempotent: rerunning is a no-op (the inner sync dedups by title/ISBN and
this script only operates on rows where no bibframe_instance.catalog_item_id
back-reference exists yet).
"""

import argparse
import asyncio
import logging
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy import select

from app.core.database import get_async_session
from app.models.bibframe import BibframeInstance
from app.models.catalog import CatalogItem
from app.services.catalog_bibframe_sync import CatalogBibframeSync

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("backfill_bibframe_sync_gap")


async def find_gap(db):
    subq = select(BibframeInstance.catalog_item_id).where(
        BibframeInstance.catalog_item_id.is_not(None)
    )
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id.notin_(subq))
        .order_by(CatalogItem.id)
    )
    return result.scalars().all()


async def backfill(dry_run: bool) -> int:
    async with get_async_session() as db:
        missing = await find_gap(db)
        if not missing:
            logger.info("No catalog_items missing BIBFRAME rows. Nothing to do.")
            return 0

        logger.info("Found %d catalog_items without a BIBFRAME instance.", len(missing))
        for ci in missing:
            logger.info("  - id=%d title=%r item_type=%s", ci.id, ci.title, ci.item_type)

        if dry_run:
            logger.info("Dry run: would have synced %d items.", len(missing))
            return 0

        synced = 0
        failed = []
        for ci in missing:
            result = await CatalogBibframeSync.create_from_catalog(db, ci)
            if result is None:
                failed.append(ci.id)
                logger.error("Sync returned None for catalog_item id=%d -- see service logs", ci.id)
            else:
                synced += 1
                logger.info("Synced catalog_item id=%d -> bibframe_item id=%d", ci.id, result.id)

        await db.commit()
        logger.info("Backfill complete: %d synced, %d failed.", synced, len(failed))
        if failed:
            logger.warning("Failed catalog_item ids: %s", failed)
        return len(failed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Report the gap without writing")
    args = parser.parse_args()
    failures = asyncio.run(backfill(dry_run=args.dry_run))
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
