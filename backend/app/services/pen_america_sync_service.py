"""PEN America data sync service for the Book Ban Tracker feature."""
import logging
from datetime import timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ban_tracker import BanReport, BanSource
from .ban_tracker_service import BanTrackerService

logger = logging.getLogger(__name__)


class PenAmericaSyncService:
    """Syncs ban data from PEN America's public dataset into BanReport records."""

    @staticmethod
    async def sync(db: AsyncSession) -> dict:
        """
        Main entry point for a full PEN America sync run.

        Fetches the remote dataset, deduplicates against existing records,
        inserts new BanReports, and runs catalog matching on each insertion.

        Returns a stats dict: {new_reports, duplicates_skipped, matches_found, errors}.
        """
        stats = {
            "new_reports": 0,
            "duplicates_skipped": 0,
            "matches_found": 0,
            "errors": 0,
        }

        raw_records = await PenAmericaSyncService._fetch_data()
        if not raw_records:
            logger.info("PEN America sync: no records to process.")
            return stats

        new_records = await PenAmericaSyncService._deduplicate(db, raw_records)
        stats["duplicates_skipped"] = len(raw_records) - len(new_records)

        for record_dict in new_records:
            try:
                report = await PenAmericaSyncService._process_record(db, record_dict)
                stats["new_reports"] += 1
                if report.catalog_match_id is not None:
                    stats["matches_found"] += 1
            except Exception as exc:  # noqa: BLE001
                stats["errors"] += 1
                logger.error(
                    "PEN America sync: error processing record '%s': %s",
                    record_dict.get("title", "<unknown>"),
                    exc,
                )

        logger.info(
            "PEN America sync complete: %d new, %d skipped, %d matched, %d errors",
            stats["new_reports"],
            stats["duplicates_skipped"],
            stats["matches_found"],
            stats["errors"],
        )
        return stats

    @staticmethod
    async def _fetch_data() -> list[dict]:
        """
        Retrieve the raw dataset from PEN America.

        TODO: Configure with the actual data source URL and parsing logic once
        PEN America's machine-readable export format is confirmed.  Their public
        index lives at https://pen.org/banned-book-list/ but a stable CSV/JSON
        endpoint is needed for automated ingestion.

        Returns an empty list until this is configured.
        """
        logger.info("PEN America sync: fetch not yet configured.")
        return []

    @staticmethod
    async def _deduplicate(db: AsyncSession, records: list[dict]) -> list[dict]:
        """
        Filter out records that already exist in the database.

        Deduplication key: (isbn + state + district) when isbn is present,
        otherwise (title + author + state + district).

        Returns only the records that are not yet persisted.
        """
        new_records: list[dict] = []

        for record in records:
            isbn = record.get("isbn") or None
            title = record.get("title", "")
            author = record.get("author", "")
            state = record.get("state") or None
            district = record.get("district") or None

            if isbn:
                existing_result = await db.execute(
                    select(BanReport.id).where(
                        BanReport.isbn == isbn,
                        BanReport.state == state,
                        BanReport.district == district,
                    )
                )
            else:
                existing_result = await db.execute(
                    select(BanReport.id).where(
                        BanReport.title == title,
                        BanReport.author == author,
                        BanReport.state == state,
                        BanReport.district == district,
                    )
                )

            if existing_result.scalar_one_or_none() is None:
                new_records.append(record)

        return new_records

    @staticmethod
    async def _process_record(db: AsyncSession, record_dict: dict) -> BanReport:
        """
        Persist a single record as a BanReport and run catalog matching.

        The source field is always set to PEN_AMERICA regardless of what the
        caller supplies, to ensure provenance is correctly tracked.
        """
        record_dict = dict(record_dict)
        record_dict["source"] = BanSource.PEN_AMERICA

        report = await BanTrackerService.create_report(db, record_dict)
        return report

    @staticmethod
    async def get_sync_status(db: AsyncSession) -> dict:
        """
        Return the last sync time and a summary count for PEN America records.

        Last sync time is approximated from the most recently created
        PEN_AMERICA-sourced BanReport.
        """
        result = await db.execute(
            select(BanReport.created_at)
            .where(BanReport.source == BanSource.PEN_AMERICA)
            .order_by(BanReport.created_at.desc())
            .limit(1)
        )
        last_created_at = result.scalar_one_or_none()

        count_result = await db.execute(
            select(BanReport.id).where(BanReport.source == BanSource.PEN_AMERICA)
        )
        total = len(count_result.scalars().all())

        return {
            "last_sync_time": last_created_at.isoformat() if last_created_at else None,
            "total_pen_america_records": total,
            "fetch_configured": False,
        }
