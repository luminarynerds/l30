# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Database query profiling and monitoring integration with SQLAlchemy.

Provides hooks to track query execution, timing, and detect slow queries.
Integrates with the performance monitoring system.
"""

import logging
import re
import time
from contextlib import contextmanager
from typing import Any, Callable, Generator, Optional

from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.pool import Pool

from .performance_monitoring import get_monitor

logger = logging.getLogger("app")


class QueryProfiler:
    """Profiles database queries and integrates with performance monitoring."""

    def __init__(
        self,
        slow_query_threshold_ms: float = 500,
        enable_statement_logging: bool = False,
    ):
        """
        Initialize query profiler.

        Args:
            slow_query_threshold_ms: Threshold for slow query detection
            enable_statement_logging: Log all SQL statements (verbose)
        """
        self.slow_query_threshold_ms = slow_query_threshold_ms
        self.enable_statement_logging = enable_statement_logging
        self._query_start_time: Optional[float] = None

    def setup_engine_profiling(self, engine: Engine) -> None:
        """
        Setup query profiling on a SQLAlchemy engine.

        This should be called once when the engine is created.

        Args:
            engine: SQLAlchemy async engine instance
        """
        # Profile before cursor execute
        event.listen(engine, "before_cursor_execute", self._before_cursor_execute)

        # Profile after cursor execute
        event.listen(engine, "after_cursor_execute", self._after_cursor_execute)

        # Monitor connection pool
        event.listen(Pool, "connect", self._on_connect)
        event.listen(Pool, "checkout", self._on_checkout)
        event.listen(Pool, "checkin", self._on_checkin)

        logger.info(
            "Query profiling enabled",
            extra={
                'slow_query_threshold_ms': self.slow_query_threshold_ms,
                'statement_logging': self.enable_statement_logging,
            }
        )

    def _before_cursor_execute(
        self,
        conn: Any,
        cursor: Any,
        statement: str,
        parameters: Any,
        context: Any,
        executemany: bool,
    ) -> None:
        """Callback before query execution."""
        self._query_start_time = time.perf_counter()

        if self.enable_statement_logging:
            logger.debug(
                "SQL statement executing",
                extra={
                    'statement': statement[:200],
                    'parameters': str(parameters)[:200] if parameters else None,
                }
            )

    def _after_cursor_execute(
        self,
        conn: Any,
        cursor: Any,
        statement: str,
        parameters: Any,
        context: Any,
        executemany: bool,
    ) -> None:
        """Callback after query execution."""
        if self._query_start_time is None:
            return

        duration_ms = (time.perf_counter() - self._query_start_time) * 1000

        # Extract metadata from query
        table_names = self._extract_table_names(statement)
        rows_affected = getattr(cursor, 'rowcount', None)

        # Record metrics
        monitor = get_monitor()
        monitor.record_query(
            query=statement,
            duration_ms=duration_ms,
            rows_affected=rows_affected,
            indices_used=[],  # SQLAlchemy doesn't expose this easily
            table_names=table_names,
        )

        self._query_start_time = None

    def _on_connect(self, dbapi_conn: Any, connection_record: Any) -> None:
        """Handle new database connection."""
        logger.debug("Database connection established")

    def _on_checkout(self, dbapi_conn: Any, connection_record: Any, connection_proxy: Any) -> None:
        """Handle connection checkout from pool."""
        pass  # Could add connection-level timing here

    def _on_checkin(self, dbapi_conn: Any, connection_record: Any) -> None:
        """Handle connection return to pool."""
        pass

    @staticmethod
    def _extract_table_names(statement: str) -> list[str]:
        """
        Extract table names from SQL statement.

        This is a simple regex-based approach. For production,
        consider using sqlparse for more robust parsing.

        Args:
            statement: SQL statement string

        Returns:
            List of table names found in the statement
        """
        tables = []

        # Pattern for common SQL statements
        # Matches: FROM table, JOIN table, INTO table, UPDATE table, etc.
        patterns = [
            r'(?:FROM|JOIN|INNER JOIN|LEFT JOIN|RIGHT JOIN|FULL JOIN)\s+([a-z_][a-z0-9_]*)',
            r'(?:INTO|UPDATE|DELETE FROM)\s+([a-z_][a-z0-9_]*)',
        ]

        for pattern in patterns:
            matches = re.findall(pattern, statement, re.IGNORECASE)
            tables.extend(matches)

        # Remove duplicates and return
        return list(set(tables))

    @contextmanager
    def profile_query(
        self,
        query_name: str,
    ) -> Generator[None, None, None]:
        """
        Context manager to profile a custom query/operation.

        Usage:
            with profiler.profile_query("custom_operation"):
                # Your code here
                pass

        Args:
            query_name: Name of the query/operation being profiled
        """
        start_time = time.perf_counter()

        try:
            yield
        finally:
            duration_ms = (time.perf_counter() - start_time) * 1000

            monitor = get_monitor()
            monitor.record_query(
                query=query_name,
                duration_ms=duration_ms,
                table_names=[],
            )


# Global profiler instance
_profiler: Optional[QueryProfiler] = None


def get_profiler() -> QueryProfiler:
    """Get or create the global query profiler instance."""
    global _profiler

    if _profiler is None:
        _profiler = QueryProfiler()

    return _profiler


def setup_query_profiling(
    engine: Engine,
    slow_query_threshold_ms: float = 500,
    enable_statement_logging: bool = False,
) -> QueryProfiler:
    """
    Setup query profiling on a SQLAlchemy engine.

    Call this during application initialization.

    Args:
        engine: SQLAlchemy engine instance
        slow_query_threshold_ms: Threshold for slow query detection
        enable_statement_logging: Log all SQL statements

    Returns:
        QueryProfiler instance
    """
    global _profiler

    _profiler = QueryProfiler(
        slow_query_threshold_ms=slow_query_threshold_ms,
        enable_statement_logging=enable_statement_logging,
    )
    _profiler.setup_engine_profiling(engine)

    return _profiler
