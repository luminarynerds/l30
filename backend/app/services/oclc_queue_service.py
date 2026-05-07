# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""OCLC submission queue service.

Spec Section 6.1: Validated MARC records queued for batch OCLC submission.
Toggle-able via OCLC_ENABLED config (off until membership established).
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings

logger = logging.getLogger(__name__)


def should_queue_for_oclc(oclc_enabled: bool, record_valid: bool) -> bool:
    """Check if a record should be queued for OCLC submission."""
    return oclc_enabled and record_valid


def build_queue_entry(ebook_id: int, marc_binary: bytes) -> dict:
    """Build a queue entry dict for insertion."""
    return {
        "ebook_id": ebook_id,
        "marc_record_binary": marc_binary,
        "status": "pending",
    }


async def enqueue_for_oclc(db: AsyncSession, ebook_id: int, marc_binary: bytes) -> bool:
    """
    Add a validated MARC record to the OCLC submission queue.
    Returns True if queued, False if OCLC is disabled or already queued.
    """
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
    except Exception as e:
        logger.error("Failed to queue ebook %d for OCLC: %s", ebook_id, e)
        return False


async def get_pending_count(db: AsyncSession) -> int:
    """Get count of pending OCLC submissions."""
    result = await db.execute(
        text("SELECT COUNT(*) FROM oclc_queue WHERE status = 'pending'")
    )
    return result.scalar() or 0
