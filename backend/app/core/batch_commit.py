"""
Batch commit utility for background jobs.

Provides chunked commits with rollback scope tracking so that a single
database error doesn't silently roll back an entire batch of thousands
of processed items.

Usage:
    from ..core.batch_commit import BatchCommitter

    committer = BatchCommitter(db, chunk_size=100, job_name="daily_fine_calculation")
    for checkout in overdue_checkouts:
        process(checkout)
        await committer.mark_processed()
    await committer.finalize()
    # committer.stats -> {"committed": 950, "rolled_back": 50, "chunks": 10}
"""

from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from .logging import get_logger

logger = get_logger(__name__)


class BatchCommitter:
    """
    Commits database work in chunks so that a failure in one chunk
    doesn't roll back the entire batch.

    This addresses Monitoring Checklist Item #4: batch commit failures
    silently rolling back unknown quantities of work.
    """

    def __init__(
        self,
        db: AsyncSession,
        chunk_size: int = 100,
        job_name: str = "unknown_job",
    ):
        self.db = db
        self.chunk_size = chunk_size
        self.job_name = job_name

        self._pending = 0
        self.stats = {
            "committed": 0,
            "rolled_back": 0,
            "commit_errors": 0,
            "chunks_committed": 0,
        }

    async def mark_processed(self) -> None:
        """
        Mark one item as processed. Commits when chunk_size is reached.
        """
        self._pending += 1
        if self._pending >= self.chunk_size:
            await self._commit_chunk()

    async def _commit_chunk(self) -> None:
        """Attempt to commit the current chunk."""
        if self._pending == 0:
            return

        chunk_size = self._pending
        try:
            await self.db.commit()
            self.stats["committed"] += chunk_size
            self.stats["chunks_committed"] += 1
            self._pending = 0
        except Exception as e:
            logger.error(
                f"Batch commit failed for {self.job_name}, "
                f"rolling back {chunk_size} items in this chunk",
                extra={
                    "job_name": self.job_name,
                    "chunk_size": chunk_size,
                    "total_committed_so_far": self.stats["committed"],
                    "error": str(e),
                    "error_type": type(e).__name__,
                },
                exc_info=True,
            )
            await self.db.rollback()
            self.stats["rolled_back"] += chunk_size
            self.stats["commit_errors"] += 1
            self._pending = 0

    async def finalize(self) -> dict:
        """
        Commit any remaining items and return stats.
        Always call this at the end of your batch loop.
        """
        await self._commit_chunk()

        if self.stats["rolled_back"] > 0:
            logger.warning(
                f"Batch job {self.job_name} completed with rollbacks",
                extra=self.stats,
            )
        else:
            logger.info(
                f"Batch job {self.job_name} committed all items",
                extra=self.stats,
            )

        return self.stats
