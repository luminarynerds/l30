# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Scheduled blog post publisher.

Promotes blog posts in `scheduled` status to `published` when their
`scheduled_at` has elapsed. Runs as a per-minute APScheduler job so a
scheduled post fires on time even when there is no anonymous traffic — the
prior inline-in-list_posts implementation depended on someone hitting the
public blog for promotion to happen.
"""
import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.blog import BlogPost, BlogPostStatus

logger = logging.getLogger(__name__)


async def publish_scheduled_blog_posts(
    db: AsyncSession | None = None,
) -> dict:
    """Promote any scheduled posts whose time has arrived.

    Returns a small counters dict for logging. `db` is optional for tests; the
    scheduler-wired wrapper opens its own session.
    """
    if db is not None:
        return await _run(db)

    async with AsyncSessionLocal() as owned_db:
        return await _run(owned_db)


async def _run(db: AsyncSession) -> dict:
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(BlogPost)
        .where(
            BlogPost.status == BlogPostStatus.scheduled,
            BlogPost.scheduled_at <= now,
        )
        .with_for_update(skip_locked=True)
    )
    rows = list(result.scalars().all())
    promoted = 0
    for post in rows:
        post.status = BlogPostStatus.published
        if not post.published_at:
            post.published_at = post.scheduled_at or now
        promoted += 1
    if promoted:
        await db.commit()
        logger.info("Promoted %d scheduled blog post(s)", promoted)
    return {"considered": len(rows), "promoted": promoted}
