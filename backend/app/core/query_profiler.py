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

    def __init__(
        self,
        slow_query_threshold_ms: float = 500,
        enable_statement_logging: bool = False,
    ):
        self.slow_query_threshold_ms = slow_query_threshold_ms
        self.enable_statement_logging = enable_statement_logging
        self._query_start_time: Optional[float] = None

    def setup_engine_profiling(self, engine: Engine) -> None:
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
        logger.debug("Database connection established")

    def _on_checkout(self, dbapi_conn: Any, connection_record: Any, connection_proxy: Any) -> None:
        pass  # Could add connection-level timing here

    def _on_checkin(self, dbapi_conn: Any, connection_record: Any) -> None:
        pass

    @staticmethod
    def _extract_table_names(statement: str) -> list[str]:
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
    global _profiler

    if _profiler is None:
        _profiler = QueryProfiler()

    return _profiler


def setup_query_profiling(
    engine: Engine,
    slow_query_threshold_ms: float = 500,
    enable_statement_logging: bool = False,
) -> QueryProfiler:
    global _profiler

    _profiler = QueryProfiler(
        slow_query_threshold_ms=slow_query_threshold_ms,
        enable_statement_logging=enable_statement_logging,
    )
    _profiler.setup_engine_profiling(engine)

    return _profiler
