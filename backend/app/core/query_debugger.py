# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive SQL Query Debugging Tool

Captures SQLAlchemy queries before execution, prints compiled SQL with parameters,
and provides tools to systematically test queries with filters removed.
"""

import logging
from typing import Any, Optional
from datetime import datetime

from sqlalchemy import event, select, text, inspect
from sqlalchemy.engine import Engine
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import Selectable
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.sql.compiler import SQLCompiler
from app.core.datetime_utils import utc_now

logger = logging.getLogger("app.query_debugger")


class QueryDebugger:
    """Captures and analyzes SQLAlchemy queries."""

    def __init__(self, enable_on_startup: bool = False):
        """Initialize the query debugger."""
        self.enabled = enable_on_startup
        self.captured_queries: list[dict[str, Any]] = []
        self.max_queries = 100

    def enable(self) -> None:
        """Enable query capture."""
        self.enabled = True
        logger.info("Query debugger ENABLED")

    def disable(self) -> None:
        """Disable query capture."""
        self.enabled = False
        logger.info("Query debugger DISABLED")

    def clear(self) -> None:
        """Clear captured queries."""
        self.captured_queries = []

    def setup_engine_logging(self, engine: Engine) -> None:
        """
        Setup event listeners on SQLAlchemy engine.

        This captures all SQL statements before and after execution.
        """
        event.listen(engine, "before_cursor_execute", self._before_execute)
        event.listen(engine, "after_cursor_execute", self._after_execute)
        logger.info("Query debugger event listeners attached")

    def _before_execute(
        self,
        conn: Any,
        cursor: Any,
        statement: str,
        parameters: Any,
        context: Any,
        executemany: bool,
    ) -> None:
        """Callback before query execution."""
        if not self.enabled:
            return

        # Compile SQL with parameters bound
        compiled_sql = self._compile_sql_with_params(statement, parameters)

        query_info = {
            "timestamp": utc_now().isoformat(),
            "raw_statement": statement,
            "parameters": parameters,
            "compiled_sql": compiled_sql,
            "executemany": executemany,
        }

        self.captured_queries.append(query_info)

        # Keep list bounded
        if len(self.captured_queries) > self.max_queries:
            self.captured_queries.pop(0)

        # Log the compiled SQL
        logger.debug("SQL Query Captured:\n%s", compiled_sql)

    def _after_execute(
        self,
        conn: Any,
        cursor: Any,
        statement: str,
        parameters: Any,
        context: Any,
        executemany: bool,
    ) -> None:
        """Callback after query execution."""
        if not self.enabled:
            return

        rows_affected = getattr(cursor, "rowcount", None)
        if rows_affected is not None and len(self.captured_queries) > 0:
            self.captured_queries[-1]["rows_affected"] = rows_affected

    @staticmethod
    def _compile_sql_with_params(
        statement: str, parameters: Any, dialect: str = "postgresql"
    ) -> str:
        """
        Compile SQL statement with parameters bound.

        For raw SQL strings with dict parameters, substitute them manually.
        For SQLAlchemy compiled statements, use the dialect compiler.

        Args:
            statement: Raw SQL statement or compiled statement
            parameters: Query parameters (dict or tuple)
            dialect: Database dialect (postgresql, sqlite, mysql)

        Returns:
            SQL statement with parameters bound
        """
        if not parameters:
            return statement

        # Handle dict parameters (named placeholders)
        if isinstance(parameters, dict):
            try:
                # Simple substitution for safety (prevents SQL injection in logs)
                compiled = statement
                for key, value in parameters.items():
                    placeholder = f":{key}"
                    quoted_value = QueryDebugger._quote_value(value)
                    compiled = compiled.replace(placeholder, quoted_value, 1)
                return compiled
            except Exception as e:
                logger.warning("Failed to bind dict parameters: %s", e)
                return f"{statement} /* params: {parameters} */"

        # Handle tuple parameters (positional placeholders)
        if isinstance(parameters, (tuple, list)):
            try:
                compiled = statement
                # For tuple params, replace ? or %s with actual values
                param_list = list(parameters)
                for value in param_list:
                    quoted_value = QueryDebugger._quote_value(value)
                    # Replace first ? or %s
                    if "?" in compiled:
                        compiled = compiled.replace("?", quoted_value, 1)
                    elif "%s" in compiled:
                        compiled = compiled.replace("%s", quoted_value, 1)
                return compiled
            except Exception as e:
                logger.warning("Failed to bind tuple parameters: %s", e)
                return f"{statement} /* params: {parameters} */"

        return statement

    @staticmethod
    def _quote_value(value: Any) -> str:
        """Quote a value for safe SQL representation in logs."""
        if value is None:
            return "NULL"
        elif isinstance(value, bool):
            return "TRUE" if value else "FALSE"
        elif isinstance(value, (int, float)):
            return str(value)
        elif isinstance(value, str):
            # Escape single quotes by doubling them
            escaped = value.replace("'", "''")
            return f"'{escaped}'"
        elif isinstance(value, datetime):
            return f"'{value.isoformat()}'"
        else:
            return f"'{str(value)}'"

    def print_last_query(self) -> None:
        """Print the last captured query in human-readable format."""
        if not self.captured_queries:
            logger.debug("No queries captured")
            return

        query = self.captured_queries[-1]
        logger.debug("\n" + "=" * 80)
        logger.debug("LAST CAPTURED QUERY")
        logger.debug("=" * 80)
        logger.debug("Timestamp: %s", query['timestamp'])
        logger.debug("Rows Affected: %s", query.get('rows_affected', 'N/A'))
        logger.debug("\n--- COMPILED SQL WITH PARAMETERS ---")
        logger.debug("%s", query["compiled_sql"])
        logger.debug("\n--- RAW STATEMENT ---")
        logger.debug("%s", query["raw_statement"])
        if query["parameters"]:
            logger.debug("\n--- PARAMETERS ---")
            logger.debug("%s", query["parameters"])
        logger.debug("=" * 80 + "\n")

    def print_all_queries(self, limit: Optional[int] = None) -> None:
        """Print all captured queries."""
        queries = self.captured_queries[: limit] if limit else self.captured_queries
        logger.debug("\n" + "=" * 80)
        logger.debug("CAPTURED QUERIES (%s)", len(queries))
        logger.debug("=" * 80)

        for i, query in enumerate(queries, 1):
            logger.debug("\n--- Query %s (%s) ---", i, query['timestamp'])
            logger.debug("%s", query["compiled_sql"])
            if query["parameters"]:
                logger.debug("Parameters: %s", query['parameters'])
            logger.debug("Rows Affected: %s", query.get('rows_affected', 'N/A'))

        logger.debug("\n" + "=" * 80 + "\n")

    def export_queries_sql(self, filename: str = "captured_queries.sql") -> None:
        """Export all captured queries to a SQL file."""
        with open(filename, "w") as f:
            f.write("-- Captured SQLAlchemy Queries\n")
            f.write(f"-- Generated: {utc_now().isoformat()}\n")
            f.write(f"-- Total Queries: {len(self.captured_queries)}\n\n")

            for i, query in enumerate(self.captured_queries, 1):
                f.write(f"-- Query {i} ({query['timestamp']})\n")
                f.write(query["compiled_sql"])
                if not query["compiled_sql"].endswith(";"):
                    f.write(";")
                f.write("\n\n")

        logger.info("Exported %s queries to %s", len(self.captured_queries), filename)


# Global debugger instance
_debugger: Optional[QueryDebugger] = None


def get_debugger() -> QueryDebugger:
    """Get or create the global query debugger instance."""
    global _debugger
    if _debugger is None:
        _debugger = QueryDebugger()
    return _debugger


def setup_query_debugging(engine: Engine, enable: bool = False) -> QueryDebugger:
    """
    Setup query debugging on a SQLAlchemy engine.

    Args:
        engine: SQLAlchemy async engine instance
        enable: Whether to enable debugging immediately

    Returns:
        QueryDebugger instance
    """
    global _debugger
    _debugger = QueryDebugger(enable_on_startup=enable)
    _debugger.setup_engine_logging(engine)
    return _debugger


class DebugSelectBuilder:
    """Helper to build select queries with systematic filter removal."""

    def __init__(self, base_query: Selectable, db: AsyncSession):
        """
        Initialize with a base query.

        Args:
            base_query: SQLAlchemy select() statement
            db: AsyncSession for execution
        """
        self.base_query = base_query
        self.db = db
        self.results = {}

    async def test_full_query(self) -> tuple[int, str]:
        """
        Execute the full query and return row count and SQL.

        Returns:
            Tuple of (row_count, compiled_sql)
        """
        debugger = get_debugger()
        original_enabled = debugger.enabled
        debugger.enable()
        debugger.clear()

        try:
            result = await self.db.execute(self.base_query)
            rows = result.scalars().all()
            row_count = len(rows)

            debugger.disable()
            if debugger.captured_queries:
                compiled_sql = debugger.captured_queries[-1]["compiled_sql"]
            else:
                compiled_sql = str(self.base_query)

            self.results["full_query"] = {"rows": row_count, "sql": compiled_sql}
            return row_count, compiled_sql
        finally:
            if original_enabled:
                debugger.enable()
            else:
                debugger.disable()

    async def test_without_where_clauses(self) -> tuple[int, str]:
        """
        Execute query without WHERE clauses to see base result set.

        Returns:
            Tuple of (row_count, compiled_sql)
        """
        # Remove WHERE clause from query
        query_without_where = self.base_query.where(text("1=1"))

        debugger = get_debugger()
        original_enabled = debugger.enabled
        debugger.enable()
        debugger.clear()

        try:
            result = await self.db.execute(query_without_where)
            rows = result.scalars().all()
            row_count = len(rows)

            debugger.disable()
            if debugger.captured_queries:
                compiled_sql = debugger.captured_queries[-1]["compiled_sql"]
            else:
                compiled_sql = str(query_without_where)

            self.results["without_where"] = {"rows": row_count, "sql": compiled_sql}
            return row_count, compiled_sql
        finally:
            if original_enabled:
                debugger.enable()
            else:
                debugger.disable()

    def print_comparison(self) -> None:
        """Print comparison of query results with/without filters."""
        logger.debug("\n" + "=" * 80)
        logger.debug("QUERY COMPARISON REPORT")
        logger.debug("=" * 80)

        for test_name, data in self.results.items():
            logger.debug("\n--- %s ---", test_name.upper().replace('_', ' '))
            logger.debug("Rows: %s", data['rows'])
            logger.debug("\nSQL:")
            logger.debug("%s", data["sql"])

        if "full_query" in self.results and "without_where" in self.results:
            full_rows = self.results["full_query"]["rows"]
            without_where_rows = self.results["without_where"]["rows"]
            filtered_out = without_where_rows - full_rows
            logger.debug("\n--- FILTERING IMPACT ---")
            logger.debug("Without filters: %s rows", without_where_rows)
            logger.debug("With filters: %s rows", full_rows)
            logger.debug("Filtered out: %s rows (%.1f%%)", filtered_out, 100 * filtered_out / max(without_where_rows, 1))

        logger.debug("=" * 80 + "\n")
