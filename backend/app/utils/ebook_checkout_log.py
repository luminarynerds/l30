# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Helper to write ebook checkout log entries."""
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from ..models.ebook_checkout_log import EbookCheckoutLog

logger = logging.getLogger(__name__)


async def log_ebook_event(
    db: AsyncSession,
    user_id: int,
    source: str,
    action: str,
    ebook_title: str,
    ebook_author: str = "",
    source_ref_id: int | None = None,
    metadata: dict | None = None,
) -> None:
    """Append a single ebook circulation event to the log.

    This is fire-and-forget — callers should not await the commit,
    the log entry piggybacks on the caller's transaction.
    """
    entry = EbookCheckoutLog(
        user_id=user_id,
        source=source,
        action=action,
        ebook_title=ebook_title,
        ebook_author=ebook_author,
        source_ref_id=source_ref_id,
        metadata_=metadata,
    )
    db.add(entry)
    logger.debug("ebook_log: user=%s source=%s action=%s title=%s", user_id, source, action, ebook_title)
