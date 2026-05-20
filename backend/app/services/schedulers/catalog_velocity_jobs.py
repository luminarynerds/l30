# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Nightly refresh of the catalog_circulation_velocity_mv materialized view.

The MV is defined in alembic ``catalog_velocity_mv_001`` and powers the
``/admin/reports/collection-velocity`` weed / buy-more / cold-spend
report. We refresh it once per night, *after* the data-retention sweep
(03:00 UTC) so any rows expired in the previous step are reflected.

REFRESH MATERIALIZED VIEW CONCURRENTLY requires the unique index on
``catalog_item_id`` (also created by the migration). Concurrency is
important here: a non-concurrent refresh takes an ACCESS EXCLUSIVE
lock that blocks any staff who happens to be reading the report at
the refresh moment.
"""

from __future__ import annotations

from sqlalchemy import text

from ...core.database import AsyncSessionLocal
from ...core.logging import get_logger
from ...models.job_failure import JobSeverity
from ..job_failure_service import JobExecutionContext

logger = get_logger(__name__)


async def refresh_catalog_velocity_mv() -> None:
    """Refresh catalog_circulation_velocity_mv concurrently + log row count.

    Wrapped in ``JobExecutionContext`` so failures surface in the
    job-failure dashboard (same pattern as other nightly jobs in this
    package). Each invocation opens its own ``AsyncSessionLocal`` --
    refreshing a materialized view inside another transaction is a
    common foot-gun (Postgres errors with ``REFRESH MATERIALIZED VIEW
    CONCURRENTLY cannot run inside a transaction block`` only when
    used with ``CONCURRENTLY`` in some drivers; sqlalchemy's autobegin
    is the part to watch).
    """
    async with JobExecutionContext(
        job_id="refresh_catalog_velocity_mv",
        job_name="Refresh catalog_circulation_velocity_mv",
        severity=JobSeverity.LOW,
    ) as ctx:
        logger.info("catalog_velocity_mv refresh starting")
        async with AsyncSessionLocal() as db:
            await db.execute(
                text(
                    "REFRESH MATERIALIZED VIEW CONCURRENTLY "
                    "catalog_circulation_velocity_mv"
                )
            )
            await db.commit()

            count_result = await db.execute(
                text("SELECT COUNT(*) FROM catalog_circulation_velocity_mv")
            )
            row_count = int(count_result.scalar() or 0)
            ctx.add_metric("rows", row_count)
            ctx.items_processed = row_count
            ctx.items_succeeded = row_count
            logger.info(
                "catalog_velocity_mv refresh complete: %d rows", row_count
            )
