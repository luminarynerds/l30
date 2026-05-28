# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from __future__ import annotations

from app.core.logging import get_logger
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings

logger = get_logger(__name__)


def should_queue_for_oclc(oclc_enabled: bool, record_valid: bool) -> bool:
    return oclc_enabled and record_valid


def build_queue_entry(ebook_id: int, marc_binary: bytes) -> dict:
    return {
        "ebook_id": ebook_id,
        "marc_record_binary": marc_binary,
        "status": "pending",
    }


async def enqueue_for_oclc(db: AsyncSession, ebook_id: int, marc_binary: bytes) -> bool:
    settings = get_settings()
    if not settings.oclc_enabled:
        return False

    try:
        await db.execute(
            text("""
                INSERT INTO oclc_queue (ebook_id, marc_record_binary, status, queued_at)
                VALUES (:ebook_id, :marc_binary, 'pending', :now)
                ON CONFLICT (ebook_id) DO UPDATE SET
                    marc_record_binary = :marc_binary,
                    status = 'pending',
                    queued_at = :now,
                    retry_count = 0,
                    error_message = NULL
            """),
            {
                "ebook_id": ebook_id,
                "marc_binary": marc_binary,
                "now": datetime.now(timezone.utc),
            },
        )
        logger.info("Queued ebook %d for OCLC submission", ebook_id)
        return True
    except SQLAlchemyError as e:
        logger.error("Failed to queue ebook %d for OCLC: %s", ebook_id, e)
        return False


async def get_pending_count(db: AsyncSession) -> int:
    result = await db.execute(
        text("SELECT COUNT(*) FROM oclc_queue WHERE status = 'pending'")
    )
    return result.scalar() or 0
