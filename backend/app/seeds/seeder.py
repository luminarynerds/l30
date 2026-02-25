"""
Centralized seeding orchestrator for database initialization.

This module provides a unified interface to run all seed scripts in the correct order.
It handles:
- Idempotent operations (safe to run multiple times)
- Proper sequencing of seed dependencies
- Error handling and logging
- Integration with application startup
"""

import logging
from enum import Enum
from typing import Callable, List, Tuple

from sqlalchemy.ext.asyncio import AsyncSession

from app.seeds.bootstrap_library_system import LibrarySystemBootstrap
from app.seeds.seed_event_data import seed_events_and_related_data
from app.seeds.seed_staff_knowledge_base import seed_staff_knowledge_base

logger = logging.getLogger(__name__)


class SeedPriority(int, Enum):
    """Priority levels for seed execution order."""
    CRITICAL = 1  # Must run first (system bootstrap)
    IMPORTANT = 2  # Core data structures
    NORMAL = 3  # Standard data


class SeedTask:
    """Represents a single seed task."""

    def __init__(
        self,
        name: str,
        priority: SeedPriority,
        func: Callable,
        description: str = "",
        required: bool = True,
    ):
        """
        Initialize a seed task.

        Args:
            name: Unique identifier for this seed task
            priority: Execution order (lower numbers run first)
            func: Async function to execute
            description: Human-readable description
            required: If True, failure stops all subsequent seeds
        """
        self.name = name
        self.priority = priority
        self.func = func
        self.description = description
        self.required = required


class DatabaseSeeder:
    """Orchestrates database seeding operations."""

    def __init__(self, session: AsyncSession, dry_run: bool = False, verbose: bool = False):
        """
        Initialize the seeder.

        Args:
            session: AsyncSession for database operations
            dry_run: If True, log operations but don't commit
            verbose: If True, log detailed information
        """
        self.session = session
        self.dry_run = dry_run
        self.verbose = verbose
        self.tasks: List[SeedTask] = []
        self.results: dict = {}

    def register_task(
        self,
        name: str,
        priority: SeedPriority,
        func: Callable,
        description: str = "",
        required: bool = True,
    ) -> None:
        """
        Register a seed task.

        Args:
            name: Unique identifier
            priority: Execution priority
            func: Async function to execute
            description: Task description
            required: Whether task failure stops seeding
        """
        task = SeedTask(name, priority, func, description, required)
        self.tasks.append(task)

    async def run(self) -> bool:
        """
        Execute all registered seed tasks in priority order.

        Returns:
            True if all required tasks succeed, False otherwise
        """
        if not self.tasks:
            logger.info("No seed tasks registered")
            return True

        # Sort by priority
        sorted_tasks = sorted(self.tasks, key=lambda t: t.priority.value)

        logger.info("=" * 70)
        logger.info("DATABASE SEEDING")
        logger.info("=" * 70)
        if self.dry_run:
            logger.warning("DRY RUN MODE - Changes will not be committed")
        logger.info(f"Executing {len(sorted_tasks)} seed tasks in priority order")
        logger.info("=" * 70)

        success = True

        for task in sorted_tasks:
            try:
                logger.info(f"\n[{task.priority.name}] Running: {task.name}")
                if task.description:
                    logger.info(f"  Description: {task.description}")

                result = await task.func()
                self.results[task.name] = {"success": result, "error": None}

                if result:
                    logger.info(f"  Status: SUCCESS")
                else:
                    logger.error(f"  Status: FAILED")
                    if task.required:
                        success = False
                        logger.error(f"  {task.name} is required - stopping seed execution")
                        break

            except Exception as e:
                logger.error(f"  Status: ERROR", exc_info=True)
                self.results[task.name] = {"success": False, "error": str(e)}

                if task.required:
                    success = False
                    logger.error(f"  {task.name} is required - stopping seed execution")
                    break

        # Commit or rollback
        if success and not self.dry_run:
            try:
                await self.session.commit()
                logger.info("\n" + "=" * 70)
                logger.info("All seed tasks completed successfully - Database committed")
                logger.info("=" * 70)
            except Exception as e:
                logger.error(f"Error committing seed data: {e}", exc_info=True)
                await self.session.rollback()
                success = False
        elif self.dry_run:
            await self.session.rollback()
            logger.info("\n" + "=" * 70)
            logger.info("DRY RUN COMPLETE - All changes rolled back")
            logger.info("=" * 70)

        return success


async def seed_bootstrap_library_system(
    session: AsyncSession,
    dry_run: bool = False,
    verbose: bool = False
) -> bool:
    """
    Seed the bootstrap library system.

    Args:
        session: Database session
        dry_run: If True, don't commit changes
        verbose: If True, log detailed information

    Returns:
        True if successful, False otherwise
    """
    seeder = LibrarySystemBootstrap(session, dry_run=dry_run, verbose=verbose)
    return await seeder.run()


async def initialize_database(
    session: AsyncSession,
    dry_run: bool = False,
    verbose: bool = False
) -> bool:
    """
    Initialize the database with all required seed data.

    This is the main entry point for database seeding. It ensures all data is
    created in the correct order with proper error handling.

    Args:
        session: Database session
        dry_run: If True, simulate but don't commit
        verbose: If True, enable detailed logging

    Returns:
        True if successful, False otherwise
    """
    seeder = DatabaseSeeder(session, dry_run=dry_run, verbose=verbose)

    # Register all seed tasks in order of priority
    seeder.register_task(
        name="bootstrap_library_system",
        priority=SeedPriority.CRITICAL,
        func=lambda: seed_bootstrap_library_system(session, dry_run, verbose),
        description="Create main library system, regions, and branches",
        required=True,
    )

    seeder.register_task(
        name="seed_events",
        priority=SeedPriority.IMPORTANT,
        func=lambda: seed_events_and_related_data(session),
        description="Create comprehensive event seed data with registrations, reviews, and attendance info",
        required=False,
    )

    seeder.register_task(
        name="seed_staff_knowledge_base",
        priority=SeedPriority.NORMAL,
        func=lambda: seed_staff_knowledge_base(session),
        description="Populate staff knowledge base with articles, decision trees, videos, and Q&A",
        required=False,
    )

    # Execute all tasks
    return await seeder.run()
