# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Job Registry and Base Classes

Provides the base infrastructure for managing and executing scheduled jobs.

Classes:
- ScheduledJob: Base class for all scheduled job implementations
- JobExecutor: Wrapper that executes jobs with consistent error handling
- JobRegistry: Central registry for job metadata and configuration
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..core.logging import get_logger

logger = get_logger(__name__)


class ScheduledJob(ABC):
    """
    Base class for all scheduled job implementations.

    Provides a consistent interface for domain-specific job logic with:
    - Consistent error handling and logging
    - Context awareness (DB session, user info, etc.)
    - Retry and failure tracking
    """

    def __init__(self, job_id: str, job_name: str):
        """Initialize the scheduled job.

        Args:
            job_id: Unique identifier for this job
            job_name: Human-readable name
        """
        self.job_id = job_id
        self.job_name = job_name
        self.last_run: Optional[datetime] = None
        self.last_error: Optional[str] = None
        self.execution_count = 0

    @abstractmethod
    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        """Execute the job logic.

        Args:
            db: AsyncSession for database access

        Returns:
            Tuple of (success: bool, error_message: Optional[str])
        """
        pass

    async def pre_execute(self, db: AsyncSession) -> bool:
        """Hook called before job execution. Override if needed.

        Args:
            db: AsyncSession for database access

        Returns:
            True to proceed with execution, False to skip
        """
        return True

    async def post_execute(
        self,
        db: AsyncSession,
        success: bool,
        error: Optional[str] = None,
    ) -> None:
        """Hook called after job execution. Override if needed.

        Args:
            db: AsyncSession for database access
            success: Whether execution was successful
            error: Error message if execution failed
        """
        pass

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(id={self.job_id}, name={self.job_name})"


class JobExecutor:
    """
    Executes scheduled jobs with consistent error handling and logging.

    Features:
    - Automatic error handling and logging
    - Execution timing and metrics
    - Failure tracking for monitoring
    - Database session management
    """

    def __init__(self, db_session_factory):
        """Initialize the executor.

        Args:
            db_session_factory: Callable that creates AsyncSession instances
        """
        self.db_session_factory = db_session_factory

    async def execute(self, job: ScheduledJob) -> tuple[bool, Optional[str]]:
        """Execute a scheduled job with error handling.

        Args:
            job: ScheduledJob instance to execute

        Returns:
            Tuple of (success: bool, error_message: Optional[str])
        """
        start_time = datetime.now(timezone.utc)

        try:
            async with self.db_session_factory() as db:
                # Pre-execution hook
                should_proceed = await job.pre_execute(db)
                if not should_proceed:
                    logger.info(f"Skipping job {job.job_id}: pre-execution check failed")
                    return (True, None)

                # Execute job
                success, error = await job.execute(db)

                # Post-execution hook
                await job.post_execute(db, success, error)

                # Update job metrics
                job.last_run = start_time
                job.execution_count += 1
                if not success:
                    job.last_error = error

                duration = (datetime.now(timezone.utc) - start_time).total_seconds()

                if success:
                    logger.info(
                        f"Job {job.job_id} completed successfully in {duration:.2f}s",
                        extra={
                            "job_id": job.job_id,
                            "duration": duration,
                            "execution_count": job.execution_count,
                        },
                    )
                else:
                    logger.warning(
                        f"Job {job.job_id} failed after {duration:.2f}s: {error}",
                        extra={
                            "job_id": job.job_id,
                            "duration": duration,
                            "error": error,
                        },
                    )

                return (success, error)

        except Exception as e:
            duration = (datetime.now(timezone.utc) - start_time).total_seconds()
            error_msg = f"Executor error: {str(e)}"
            logger.error(
                f"Job {job.job_id} execution error after {duration:.2f}s: {e}",
                exc_info=True,
                extra={
                    "job_id": job.job_id,
                    "duration": duration,
                    "error_type": type(e).__name__,
                },
            )
            job.last_error = error_msg
            return (False, error_msg)


@dataclass
class JobMetadata:
    """Metadata about a registered job."""

    job_id: str
    job_class: type[ScheduledJob]
    job_name: str
    description: str
    category: str
    cron_expression: str
    enabled: bool = True
    max_instances: int = 1


class JobRegistry:
    """
    Central registry for all scheduled jobs in the system.

    Provides:
    - Job discovery and introspection
    - Metadata management
    - Job factory patterns
    """

    def __init__(self):
        """Initialize the job registry."""
        self.jobs: dict[str, JobMetadata] = {}
        self.instances: dict[str, ScheduledJob] = {}

    def register(self, metadata: JobMetadata, job_instance: Optional[ScheduledJob] = None) -> None:
        """Register a job in the registry.

        Args:
            metadata: JobMetadata with job information
            job_instance: Optional pre-instantiated job
        """
        self.jobs[metadata.job_id] = metadata
        if job_instance:
            self.instances[metadata.job_id] = job_instance
        logger.debug(f"Registered job: {metadata.job_id}")

    def get(self, job_id: str) -> Optional[JobMetadata]:
        """Get metadata for a job.

        Args:
            job_id: ID of job to retrieve

        Returns:
            JobMetadata or None if not found
        """
        return self.jobs.get(job_id)

    def get_instance(self, job_id: str) -> Optional[ScheduledJob]:
        """Get a registered job instance.

        Args:
            job_id: ID of job to retrieve

        Returns:
            ScheduledJob instance or None if not found
        """
        return self.instances.get(job_id)

    def list_by_category(self, category: str) -> list[JobMetadata]:
        """List all jobs in a category.

        Args:
            category: Job category to filter by

        Returns:
            List of JobMetadata for jobs in this category
        """
        return [m for m in self.jobs.values() if m.category == category]

    def list_enabled(self) -> list[JobMetadata]:
        """List all enabled jobs.

        Returns:
            List of enabled JobMetadata
        """
        return [m for m in self.jobs.values() if m.enabled]

    def __len__(self) -> int:
        """Return number of registered jobs."""
        return len(self.jobs)

    def __repr__(self) -> str:
        return f"JobRegistry({len(self.jobs)} jobs)"


# Global job registry instance
_job_registry: Optional[JobRegistry] = None


def get_job_registry() -> JobRegistry:
    """Get the global job registry instance.

    Returns:
        JobRegistry instance
    """
    global _job_registry
    if _job_registry is None:
        _job_registry = JobRegistry()
    return _job_registry
