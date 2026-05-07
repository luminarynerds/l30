# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Scheduled jobs for the Release Tracker feature.

Handles automatic ingestion of new book releases from external sources
(Google Books API) for all tracked authors.
"""

from app.core.database import AsyncSessionLocal
from app.core.logging import get_logger

logger = get_logger(__name__)


async def process_release_ingestion() -> None:
    """Ingest new book releases for all tracked authors.

    Runs daily at 4:30 AM and:
    1. Iterates all active TrackerAuthor records
    2. Skips authors scanned within their scan_frequency_days window
    3. Fetches new books from Google Books API
    4. Deduplicates against existing TrackerBook records
    5. Stores new releases and updates stale data

    Creates its own database session, calls ReleaseIngestionService.process_all_authors(),
    logs the results, and handles any errors gracefully.
    """
    logger.info("Starting release ingestion job")
    try:
        async with AsyncSessionLocal() as db:
            from app.services.release_ingestion import ReleaseIngestionService

            service = ReleaseIngestionService(db)
            stats = await service.process_all_authors(force=False)

            logger.info(
                "Release ingestion job completed",
                extra={
                    "authors_scanned": stats.authors_scanned,
                    "books_found": stats.books_found,
                    "books_added": stats.books_added,
                    "books_updated": stats.books_updated,
                    "duplicates_skipped": stats.duplicates_skipped,
                    "errors": stats.errors,
                },
            )
    except Exception as e:
        logger.error(
            f"Release ingestion job failed: {e}",
            exc_info=True,
        )
        raise
