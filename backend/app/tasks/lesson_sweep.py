# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Cron entrypoint for the nightly stub-lesson sweep (Wave 1 / W1-B).

Wired into ``app.core.scheduler.init_scheduler()`` to run daily at
02:00 UTC. The actual sweep policy + email-cap discipline lives in
``app.services.lesson_sweep_service`` -- this module is the
session-owning wrapper APScheduler calls.

Manual invocation::

    python -m app.tasks.lesson_sweep
"""
from __future__ import annotations

import asyncio
import logging

from ..core.database import AsyncSessionLocal
from ..services.lesson_sweep_service import perform_sweep

logger = logging.getLogger(__name__)


async def sweep_empty_lessons_job() -> None:
    """Scheduler-callable wrapper that owns its own DB session."""
    async with AsyncSessionLocal() as db:
        result = await perform_sweep(db)
        logger.info(
            "lesson_sweep run finished: status=%s deleted=%s",
            result.status,
            result.deleted_count,
        )


def run() -> None:
    """Synchronous entry for ``python -m app.tasks.lesson_sweep``."""
    asyncio.run(sweep_empty_lessons_job())


if __name__ == "__main__":
    run()
