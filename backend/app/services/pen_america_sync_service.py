# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""PEN America data sync service for the Book Ban Tracker feature.

Supports two ingestion modes:
1. CSV upload — admin uploads a CSV/spreadsheet exported from PEN America's index
2. Automated fetch — pulls from PEN America's public Google Sheets export (if available)
"""
import csv
import io
import logging
from datetime import date, datetime, timezone
from typing import Optional

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ban_tracker import BanReport, BanSource, BanType
from .ban_tracker_service import BanTrackerService

logger = logging.getLogger(__name__)

# PEN America publishes their index via Google Sheets.  This URL exports it as CSV.
# If PEN America changes their sheet ID, update this URL.
_PEN_AMERICA_SHEET_CSV = (
    "https://docs.google.com/spreadsheets/d/"
    "1hTs_PB7KuTMBtNMESFEGuK-0abzhNxVv4O7-o2aFAe0/export?format=csv"
)

# Common column name mappings (PEN America has used several header variations)
_COLUMN_ALIASES = {
    "title": ["title", "book title", "book_title"],
    "author": ["author", "author(s)", "authors", "author_name"],
    "isbn": ["isbn", "isbn-13", "isbn13"],
    "state": ["state", "state_code", "st"],
    "district": ["district", "school district", "district_name"],
    "institution": ["institution", "school", "library", "institution_name"],
    "ban_type": ["type of ban", "ban type", "ban_type", "type", "action"],
    "date_reported": ["date of challenge/removal", "date", "date_reported", "date reported"],
    "reason": ["reason", "reason for ban", "rationale", "reason_category"],
}


def _normalize_header(header: str) -> str:
    """Lowercase and strip a CSV header for matching."""
    return header.strip().lower().replace("\ufeff", "")


def _map_columns(headers: list[str]) -> dict[str, int]:
    """Map normalized field names to column indices using alias lookup."""
    mapping: dict[str, int] = {}
    normalized = [_normalize_header(h) for h in headers]

    for field, aliases in _COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in normalized:
                mapping[field] = normalized.index(alias)
                break

    return mapping


def _parse_ban_type(raw: str) -> BanType:
    """Parse a ban type string into the BanType enum."""
    raw_upper = raw.strip().upper()
    if "BAN" in raw_upper and "CHALLENGE" not in raw_upper:
        return BanType.BANNED
    if "RESTRICT" in raw_upper:
        return BanType.RESTRICTED
    if "PEND" in raw_upper:
        return BanType.PENDING
    return BanType.CHALLENGED


def _parse_date(raw: str) -> Optional[date]:
    """Try common date formats and return a date or None."""
    raw = raw.strip()
    if not raw:
        return None
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%m-%d-%Y", "%B %d, %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(raw, fmt).date()
        except ValueError:
            continue
    return None


def _categorize_reason(raw: str) -> str:
    """Map free-text reasons into standard categories."""
    raw_lower = raw.lower()
    if any(kw in raw_lower for kw in ("sexual", "sex", "explicit", "pornograph")):
        return "sexual_content"
    if any(kw in raw_lower for kw in ("lgbtq", "gay", "lesbian", "trans", "queer", "gender identity", "homosexual")):
        return "lgbtq"
    if any(kw in raw_lower for kw in ("race", "racial", "racism", "crt", "critical race")):
        return "race"
    if any(kw in raw_lower for kw in ("violen", "profanity", "language", "profane")):
        return "violence_profanity"
    if any(kw in raw_lower for kw in ("religion", "religious", "witchcraft", "occult")):
        return "religion"
    if any(kw in raw_lower for kw in ("drug", "alcohol", "substance")):
        return "drugs_alcohol"
    return "other"


# US state name -> code lookup
_STATE_NAME_TO_CODE = {
    "alabama": "AL", "alaska": "AK", "arizona": "AZ", "arkansas": "AR",
    "california": "CA", "colorado": "CO", "connecticut": "CT", "delaware": "DE",
    "florida": "FL", "georgia": "GA", "hawaii": "HI", "idaho": "ID",
    "illinois": "IL", "indiana": "IN", "iowa": "IA", "kansas": "KS",
    "kentucky": "KY", "louisiana": "LA", "maine": "ME", "maryland": "MD",
    "massachusetts": "MA", "michigan": "MI", "minnesota": "MN", "mississippi": "MS",
    "missouri": "MO", "montana": "MT", "nebraska": "NE", "nevada": "NV",
    "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY",
    "north carolina": "NC", "north dakota": "ND", "ohio": "OH", "oklahoma": "OK",
    "oregon": "OR", "pennsylvania": "PA", "rhode island": "RI", "south carolina": "SC",
    "south dakota": "SD", "tennessee": "TN", "texas": "TX", "utah": "UT",
    "vermont": "VT", "virginia": "VA", "washington": "WA", "west virginia": "WV",
    "wisconsin": "WI", "wyoming": "WY",
}
_VALID_STATE_CODES = set(_STATE_NAME_TO_CODE.values())


def _normalize_state(raw: str) -> Optional[str]:
    """Convert a state name or code to a 2-letter code."""
    raw = raw.strip()
    if not raw:
        return None
    upper = raw.upper()
    if upper in _VALID_STATE_CODES:
        return upper
    code = _STATE_NAME_TO_CODE.get(raw.lower())
    return code


def parse_csv_records(csv_text: str) -> list[dict]:
    """Parse CSV text into a list of record dicts suitable for BanReport creation."""
    reader = csv.reader(io.StringIO(csv_text))

    try:
        headers = next(reader)
    except StopIteration:
        return []

    col_map = _map_columns(headers)

    if "title" not in col_map:
        logger.error("CSV missing required 'title' column. Headers: %s", headers)
        return []

    records: list[dict] = []
    for row_num, row in enumerate(reader, start=2):
        if not any(cell.strip() for cell in row):
            continue  # skip blank rows

        title = row[col_map["title"]].strip() if "title" in col_map and col_map["title"] < len(row) else ""
        if not title:
            continue

        author = row[col_map["author"]].strip() if "author" in col_map and col_map["author"] < len(row) else "Unknown"

        record: dict = {
            "title": title,
            "author": author,
            "source": BanSource.PEN_AMERICA,
        }

        if "isbn" in col_map and col_map["isbn"] < len(row):
            isbn = row[col_map["isbn"]].strip().replace("-", "")
            if isbn and isbn.isdigit() and len(isbn) in (10, 13):
                record["isbn"] = isbn

        if "state" in col_map and col_map["state"] < len(row):
            state = _normalize_state(row[col_map["state"]])
            if state:
                record["state"] = state

        if "district" in col_map and col_map["district"] < len(row):
            district = row[col_map["district"]].strip()
            if district:
                record["district"] = district

        if "institution" in col_map and col_map["institution"] < len(row):
            institution = row[col_map["institution"]].strip()
            if institution:
                record["institution"] = institution

        if "ban_type" in col_map and col_map["ban_type"] < len(row):
            record["ban_type"] = _parse_ban_type(row[col_map["ban_type"]])
        else:
            record["ban_type"] = BanType.CHALLENGED

        if "date_reported" in col_map and col_map["date_reported"] < len(row):
            parsed_date = _parse_date(row[col_map["date_reported"]])
            if parsed_date:
                record["date_reported"] = parsed_date

        if "reason" in col_map and col_map["reason"] < len(row):
            reason_raw = row[col_map["reason"]].strip()
            if reason_raw:
                record["reason"] = reason_raw
                record["reason_category"] = _categorize_reason(reason_raw)

        records.append(record)

    logger.info("Parsed %d records from CSV (%d columns mapped)", len(records), len(col_map))
    return records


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
    async def sync_from_csv(db: AsyncSession, csv_text: str) -> dict:
        """
        Import ban reports from a CSV string (admin upload).

        Parses the CSV, deduplicates, and inserts new records.
        """
        stats = {
            "new_reports": 0,
            "duplicates_skipped": 0,
            "matches_found": 0,
            "errors": 0,
            "total_parsed": 0,
        }

        raw_records = parse_csv_records(csv_text)
        stats["total_parsed"] = len(raw_records)

        if not raw_records:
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
                    "CSV import: error processing record '%s': %s",
                    record_dict.get("title", "<unknown>"),
                    exc,
                )

        logger.info(
            "CSV import complete: %d parsed, %d new, %d skipped, %d matched, %d errors",
            stats["total_parsed"],
            stats["new_reports"],
            stats["duplicates_skipped"],
            stats["matches_found"],
            stats["errors"],
        )
        return stats

    @staticmethod
    async def _fetch_data() -> list[dict]:
        """
        Retrieve the raw dataset from PEN America's public Google Sheets export.

        Falls back to an empty list if the sheet is unavailable or has moved.
        """
        try:
            async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
                response = await client.get(_PEN_AMERICA_SHEET_CSV)
                response.raise_for_status()
                csv_text = response.text
        except httpx.HTTPStatusError as exc:
            logger.error(
                "PEN America fetch HTTP error %s: %s",
                exc.response.status_code,
                exc.response.text[:200],
            )
            return []
        except httpx.RequestError as exc:
            logger.error("PEN America fetch request error: %s", exc)
            return []

        records = parse_csv_records(csv_text)
        logger.info("PEN America fetch: parsed %d records from remote sheet", len(records))
        return records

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
            "fetch_configured": True,
        }
