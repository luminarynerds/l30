# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Job retry and failure handling for scheduled jobs."""

from ..core.config import get_settings
from ..core.logging import get_logger
from ..models.job_failure import JobSeverity
from .job_failure_service import (
    JobExecutionContext,
    cleanup_old_job_logs,
    process_retry_queue,
)

settings = get_settings()
logger = get_logger(__name__)


async def process_failed_job_retries() -> None:
    async with JobExecutionContext(
        job_id="failed_job_retries",
        job_name="Failed Job Retry Processing",
        severity=JobSeverity.MEDIUM,
    ) as ctx:
        try:
            stats = await process_retry_queue()
            ctx.add_metric("processed", stats["processed"])
            ctx.add_metric("retried", stats["retried"])
            ctx.add_metric("abandoned", stats["abandoned"])
            ctx.items_processed = stats["processed"]
            ctx.items_succeeded = stats["retried"]
            ctx.items_failed = stats["errors"]
        except Exception as e:
            logger.error(f"Error processing retry queue: {e}", exc_info=True)
            raise


async def cleanup_job_logs() -> None:
    async with JobExecutionContext(
        job_id="job_log_cleanup",
        job_name="Job Log Cleanup",
        severity=JobSeverity.LOW,
    ) as ctx:
        try:
            stats = await cleanup_old_job_logs(days=settings.job_log_retention_days)
            ctx.add_metric("execution_logs_deleted", stats["execution_logs_deleted"])
            ctx.add_metric("failed_records_deleted", stats["failed_records_deleted"])
            ctx.items_processed = stats["execution_logs_deleted"] + stats["failed_records_deleted"]
            ctx.items_succeeded = ctx.items_processed
        except Exception as e:
            logger.error(f"Error cleaning up job logs: {e}", exc_info=True)
            raise
