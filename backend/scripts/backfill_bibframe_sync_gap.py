# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""One-time backfill: BIBFRAME rows for catalog_items created during the
sync-broken window (2026-04-30 deployment through PRs #239+#241 merge).

The BIBFRAME dual-write was 100% non-functional during this window. The
original 2026-04-30 migration populated everything that existed at backfill
time; this script catches up catalog_items created or first-touched after.

Resilient: each catalog_item runs in its own DB session. A failure on one
item rolls back only that item, the rest continue.

Idempotent on two layers:
- "Already has a BIBFRAME instance" (via catalog_item_id back-ref) -> skip.
- "Has a barcode that already has a BIBFRAME item" -> skip (covers the
  earlier-broken-sync partial-row case where a Work+Instance got committed
  but the Item creation failed and left dangling rows).
"""

import argparse
import asyncio
import logging
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy import select

from app.core.database import get_async_session
from app.models.bibframe import BibframeInstance, BibframeItem
from app.models.catalog import CatalogItem
from app.services.catalog_bibframe_sync import CatalogBibframeSync

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("backfill_bibframe_sync_gap")


async def find_gap():
    """Return catalog_items that have no bibframe_instance.catalog_item_id ref."""
    async with get_async_session() as db:
        subq = select(BibframeInstance.catalog_item_id).where(
            BibframeInstance.catalog_item_id.is_not(None)
        )
        result = await db.execute(
            select(CatalogItem)
            .where(CatalogItem.id.notin_(subq))
            .order_by(CatalogItem.id)
        )
        return result.scalars().all()


async def existing_bibframe_barcodes() -> set[str]:
    """Set of barcodes that already have a bibframe_item.

    Catches the partial-row case: prior broken syncs sometimes committed Work
    or Instance but not Item, leaving the catalog_item without a back-ref but
    leaving a bibframe_item row with its barcode taken.
    """
    async with get_async_session() as db:
        result = await db.execute(
            select(BibframeItem.barcode).where(BibframeItem.barcode.is_not(None))
        )
        return {row for row in result.scalars().all() if row}


async def sync_one(catalog_item_id: int) -> tuple[str, str | None]:
    """Run create_from_catalog for one catalog_item in its own session.

    Returns (status, detail) where status is one of:
      synced   - new BibframeItem created
      none     - sync returned None (service logged why)
      error    - exception raised (detail is the message)
    """
    async with get_async_session() as db:
        try:
            ci_result = await db.execute(
                select(CatalogItem).where(CatalogItem.id == catalog_item_id)
            )
            ci = ci_result.scalar_one_or_none()
            if ci is None:
                return ("error", "catalog_item disappeared between gap-scan and sync")

            result = await CatalogBibframeSync.create_from_catalog(db, ci)
            if result is None:
                await db.rollback()
                return ("none", None)

            await db.commit()
            return ("synced", str(result.id))
        except Exception as e:
            await db.rollback()
            return ("error", f"{type(e).__name__}: {e}")


async def backfill(dry_run: bool) -> int:
    missing = await find_gap()
    if not missing:
        logger.info("No catalog_items missing BIBFRAME rows. Nothing to do.")
        return 0

    logger.info("Found %d catalog_items without a BIBFRAME instance.", len(missing))
    for ci in missing:
        logger.info("  - id=%d title=%r item_type=%s barcode=%s", ci.id, ci.title, ci.item_type, ci.barcode)

    if dry_run:
        logger.info("Dry run: would have processed %d items.", len(missing))
        return 0

    taken_barcodes = await existing_bibframe_barcodes()

    synced = 0
    skipped_dup_barcode = 0
    sync_returned_none: list[int] = []
    errors: dict[int, str] = {}

    for ci in missing:
        if ci.barcode and ci.barcode in taken_barcodes:
            logger.info(
                "Skipping catalog_item id=%d barcode=%s (a bibframe_item already owns this barcode)",
                ci.id,
                ci.barcode,
            )
            skipped_dup_barcode += 1
            continue

        status, detail = await sync_one(ci.id)
        if status == "synced":
            synced += 1
            if ci.barcode:
                taken_barcodes.add(ci.barcode)
            logger.info("Synced catalog_item id=%d -> bibframe_item id=%s", ci.id, detail)
        elif status == "none":
            sync_returned_none.append(ci.id)
            logger.error("Sync returned None for catalog_item id=%d -- see service logs", ci.id)
        else:
            errors[ci.id] = detail or ""
            logger.error("Sync errored for catalog_item id=%d: %s", ci.id, detail)

    failed_total = len(sync_returned_none) + len(errors)
    logger.info(
        "Backfill complete: %d synced, %d skipped (dup barcode), %d failed (none-return), %d failed (error).",
        synced,
        skipped_dup_barcode,
        len(sync_returned_none),
        len(errors),
    )
    if sync_returned_none:
        logger.warning("Sync-returned-None ids: %s", sync_returned_none)
    if errors:
        logger.warning("Errored ids and reasons:")
        for cid, reason in errors.items():
            logger.warning("  id=%d -- %s", cid, reason)
    return failed_total


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Report the gap without writing")
    args = parser.parse_args()
    failures = asyncio.run(backfill(dry_run=args.dry_run))
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
