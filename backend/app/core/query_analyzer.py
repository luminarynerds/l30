# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PostgreSQL Query Analyzer for L30 Library System.

Profiles slow queries affecting patron search, catalog browsing, and reporting.
Provides EXPLAIN ANALYZE integration, query plan analysis, and actionable
optimization recommendations.

Measured Performance Targets:
- Patron search: < 50ms (p95)
- Catalog browsing: < 100ms (p95)
- Report generation: < 2s (p95)
- Hold queue lookup: < 30ms (p95)
"""

import logging
import re
import time
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from enum import Enum
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.datetime_utils import utc_now

logger = logging.getLogger("app.query_analyzer")


class QueryCategory(str, Enum):
    """Categories of library queries for targeted optimization."""
    PATRON_SEARCH = "patron_search"
    CATALOG_BROWSE = "catalog_browse"
    CATALOG_SEARCH = "catalog_search"
    CIRCULATION_CHECKOUT = "circulation_checkout"
    CIRCULATION_HOLD = "circulation_hold"
    FINE_LOOKUP = "fine_lookup"
    REPORT_GENERATION = "report_generation"
    INVENTORY_AUDIT = "inventory_audit"
    STAFF_SCHEDULE = "staff_schedule"
    READING_PROGRAM = "reading_program"
    OTHER = "other"


# Performance thresholds per category (milliseconds)
CATEGORY_THRESHOLDS = {
    QueryCategory.PATRON_SEARCH: 50,
    QueryCategory.CATALOG_BROWSE: 100,
    QueryCategory.CATALOG_SEARCH: 100,
    QueryCategory.CIRCULATION_CHECKOUT: 30,
    QueryCategory.CIRCULATION_HOLD: 30,
    QueryCategory.FINE_LOOKUP: 50,
    QueryCategory.REPORT_GENERATION: 2000,
    QueryCategory.INVENTORY_AUDIT: 500,
    QueryCategory.STAFF_SCHEDULE: 200,
    QueryCategory.READING_PROGRAM: 200,
    QueryCategory.OTHER: 500,
}

# Table-to-category mapping for automatic classification
TABLE_CATEGORY_MAP = {
    "users": QueryCategory.PATRON_SEARCH,
    "catalog_items": QueryCategory.CATALOG_BROWSE,
    "item_copies": QueryCategory.INVENTORY_AUDIT,
    "checkouts": QueryCategory.CIRCULATION_CHECKOUT,
    "holds": QueryCategory.CIRCULATION_HOLD,
    "fines": QueryCategory.FINE_LOOKUP,
    "fine_payment_history": QueryCategory.FINE_LOOKUP,
    "patron_activities": QueryCategory.PATRON_SEARCH,
    "reading_logs": QueryCategory.READING_PROGRAM,
    "reading_programs": QueryCategory.READING_PROGRAM,
    "reading_registrations": QueryCategory.READING_PROGRAM,
    "staff_shifts": QueryCategory.STAFF_SCHEDULE,
    "shift_swap_listings": QueryCategory.STAFF_SCHEDULE,
    "circulation_statistics": QueryCategory.REPORT_GENERATION,
    "collection_statistics": QueryCategory.REPORT_GENERATION,
    "patron_statistics": QueryCategory.REPORT_GENERATION,
    "annual_reports": QueryCategory.REPORT_GENERATION,
}


@dataclass
class QueryPlan:
    """Parsed EXPLAIN ANALYZE output."""
    raw_plan: str
    total_cost: float = 0.0
    actual_time_ms: float = 0.0
    rows_planned: int = 0
    rows_actual: int = 0
    scan_types: List[str] = field(default_factory=list)
    indexes_used: List[str] = field(default_factory=list)
    seq_scans: List[str] = field(default_factory=list)
    sort_operations: List[str] = field(default_factory=list)
    join_types: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)


@dataclass
class SlowQueryProfile:
    """Detailed profile of a slow query with optimization suggestions."""
    query: str
    category: QueryCategory
    duration_ms: float
    threshold_ms: float
    exceeds_by_factor: float
    tables_involved: List[str]
    plan: Optional[QueryPlan]
    suggestions: List[str]
    timestamp: datetime
    endpoint: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "query": self.query[:500],
            "category": self.category.value,
            "duration_ms": round(self.duration_ms, 2),
            "threshold_ms": self.threshold_ms,
            "exceeds_by_factor": round(self.exceeds_by_factor, 2),
            "tables_involved": self.tables_involved,
            "suggestions": self.suggestions,
            "timestamp": self.timestamp.isoformat(),
            "endpoint": self.endpoint,
            "plan_summary": {
                "scan_types": self.plan.scan_types if self.plan else [],
                "indexes_used": self.plan.indexes_used if self.plan else [],
                "seq_scans": self.plan.seq_scans if self.plan else [],
                "rows_planned_vs_actual": (
                    f"{self.plan.rows_planned} vs {self.plan.rows_actual}"
                    if self.plan else "N/A"
                ),
            },
        }


class QueryAnalyzer:
    """
    Analyzes PostgreSQL queries for the L30 library system.

    Provides:
    - Automatic query categorization by library domain
    - EXPLAIN ANALYZE integration for plan inspection
    - Seq scan detection and missing index identification
    - N+1 query pattern detection
    - Category-specific performance thresholds
    - Actionable optimization recommendations
    """

    def __init__(self, max_profiles: int = 500):
        self._profiles: List[SlowQueryProfile] = []
        self._category_stats: Dict[QueryCategory, Dict[str, Any]] = defaultdict(
            lambda: {"count": 0, "total_ms": 0.0, "slow_count": 0, "max_ms": 0.0}
        )
        self._n_plus_one_detector: Dict[str, List[float]] = defaultdict(list)
        self._max_profiles = max_profiles

    def classify_query(self, sql: str, tables: List[str]) -> QueryCategory:
        """Classify a query into a library domain category."""
        sql_lower = sql.lower()

        # Check for report patterns first (aggregations, GROUP BY)
        if any(kw in sql_lower for kw in ["count(", "sum(", "avg(", "group by"]):
            report_tables = {"circulation_statistics", "collection_statistics",
                             "patron_statistics", "annual_reports", "usage_statistics"}
            if report_tables & set(tables):
                return QueryCategory.REPORT_GENERATION

        # Check for catalog search patterns
        if any(kw in sql_lower for kw in ["ilike", "like", "to_tsvector", "@@"]):
            if "catalog_items" in tables:
                return QueryCategory.CATALOG_SEARCH

        # Map by primary table
        for table in tables:
            if table in TABLE_CATEGORY_MAP:
                return TABLE_CATEGORY_MAP[table]

        return QueryCategory.OTHER

    async def analyze_query(
        self,
        db: AsyncSession,
        sql: str,
        duration_ms: float,
        tables: List[str],
        endpoint: Optional[str] = None,
    ) -> Optional[SlowQueryProfile]:
        """
        Analyze a query and return a profile if it exceeds thresholds.

        Only runs EXPLAIN ANALYZE on queries exceeding their category threshold.
        """
        category = self.classify_query(sql, tables)
        threshold = CATEGORY_THRESHOLDS[category]

        # Update category statistics
        stats = self._category_stats[category]
        stats["count"] += 1
        stats["total_ms"] += duration_ms
        stats["max_ms"] = max(stats["max_ms"], duration_ms)

        # Detect N+1 patterns: same normalized query within short time window
        normalized = self._normalize_query(sql)
        self._n_plus_one_detector[normalized].append(time.time())
        # Prune old entries
        cutoff = time.time() - 1.0  # 1 second window
        self._n_plus_one_detector[normalized] = [
            t for t in self._n_plus_one_detector[normalized] if t > cutoff
        ]

        if duration_ms <= threshold:
            return None

        stats["slow_count"] += 1
        exceeds_factor = duration_ms / threshold

        # Get query plan for slow queries
        plan = await self._get_query_plan(db, sql)

        # Generate suggestions
        suggestions = self._generate_suggestions(sql, tables, category, plan)

        # Check for N+1
        if len(self._n_plus_one_detector[normalized]) > 3:
            suggestions.insert(0,
                f"CRITICAL: N+1 pattern detected - query executed "
                f"{len(self._n_plus_one_detector[normalized])} times in 1s. "
                f"Use selectinload() or batch the query."
            )

        profile = SlowQueryProfile(
            query=sql,
            category=category,
            duration_ms=duration_ms,
            threshold_ms=threshold,
            exceeds_by_factor=exceeds_factor,
            tables_involved=tables,
            plan=plan,
            suggestions=suggestions,
            timestamp=utc_now(),
            endpoint=endpoint,
        )

        self._profiles.append(profile)
        if len(self._profiles) > self._max_profiles:
            self._profiles = self._profiles[-self._max_profiles:]

        if exceeds_factor > 5:
            logger.warning(
                f"Severely slow {category.value} query: {duration_ms:.0f}ms "
                f"({exceeds_factor:.1f}x threshold)",
                extra={"tables": tables, "suggestions": suggestions[:2]},
            )

        return profile

    def _validate_sql_for_explain(self, sql: str) -> bool:
        """
        Validate SQL query before passing to EXPLAIN to prevent SQL injection.

        SECURITY: Only SELECT statements are allowed. All DML/DDL keywords,
        semicolons (statement chaining), and comment syntax are blocked.
        """
        sql_upper = sql.strip().upper()

        if not sql_upper.startswith("SELECT"):
            logger.warning("EXPLAIN validation failed: Query must start with SELECT")
            return False

        # Block semicolons — prevents statement chaining
        if ";" in sql:
            logger.warning("EXPLAIN validation failed: Semicolons not allowed")
            return False

        # Block SQL comment syntax — prevents filter evasion
        if "--" in sql or "/*" in sql:
            logger.warning("EXPLAIN validation failed: SQL comments not allowed")
            return False

        dangerous_keywords = [
            r'\bDROP\b', r'\bDELETE\b', r'\bUPDATE\b', r'\bINSERT\b',
            r'\bALTER\b', r'\bCREATE\b', r'\bTRUNCATE\b', r'\bGRANT\b',
            r'\bREVOKE\b', r'\bEXECUTE\b', r'\bCALL\b', r'\bCOPY\b',
            r'\bSET\b\s+\bROLE\b', r'\bSET\b\s+\bSESSION\b',
        ]

        for keyword_pattern in dangerous_keywords:
            if re.search(keyword_pattern, sql_upper):
                logger.warning("EXPLAIN validation failed: Dangerous keyword found: %s", keyword_pattern)
                return False

        return True

    async def _get_query_plan(
        self, db: AsyncSession, sql: str
    ) -> Optional[QueryPlan]:
        """Run EXPLAIN ANALYZE on a query and parse the plan.

        SECURITY: Uses SET TRANSACTION READ ONLY to prevent any data modification
        even if validation is bypassed. Rolls back after EXPLAIN.
        """
        try:
            if not self._validate_sql_for_explain(sql):
                return None

            # Run inside a read-only transaction for defense-in-depth
            await db.execute(text("SET TRANSACTION READ ONLY"))
            result = await db.execute(text("EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) " + sql))
            plan_rows = [row[0] for row in result.fetchall()]
            raw_plan = "\n".join(plan_rows)
            await db.rollback()

            return self._parse_plan(raw_plan)
        except Exception as e:
            logger.debug("Could not get query plan: %s", e)
            try:
                await db.rollback()
            except Exception as rollback_err:
                logger.debug("Rollback after failed query plan also failed: %s", rollback_err)
                pass
            return None

    def _parse_plan(self, raw_plan: str) -> QueryPlan:
        """Parse EXPLAIN ANALYZE text output into structured data."""
        plan = QueryPlan(raw_plan=raw_plan)

        for line in raw_plan.split("\n"):
            line_stripped = line.strip()

            # Extract actual time
            time_match = re.search(
                r"actual time=(\d+\.?\d*)\.\.(\d+\.?\d*)", line_stripped
            )
            if time_match:
                plan.actual_time_ms = max(plan.actual_time_ms, float(time_match.group(2)))

            # Extract rows
            rows_match = re.search(
                r"rows=(\d+)\s.*?rows=(\d+)", line_stripped
            )
            if rows_match:
                plan.rows_planned = max(plan.rows_planned, int(rows_match.group(1)))
                plan.rows_actual = max(plan.rows_actual, int(rows_match.group(2)))

            # Detect scan types
            if "Seq Scan on" in line_stripped:
                table = re.search(r"Seq Scan on (\w+)", line_stripped)
                if table:
                    plan.seq_scans.append(table.group(1))
                    plan.scan_types.append(f"Seq Scan: {table.group(1)}")

            if "Index Scan" in line_stripped or "Index Only Scan" in line_stripped:
                idx = re.search(r"using (\w+)", line_stripped)
                if idx:
                    plan.indexes_used.append(idx.group(1))
                    plan.scan_types.append(f"Index Scan: {idx.group(1)}")

            if "Bitmap" in line_stripped:
                plan.scan_types.append("Bitmap Scan")

            # Detect join types
            for jt in ["Nested Loop", "Hash Join", "Merge Join"]:
                if jt in line_stripped:
                    plan.join_types.append(jt)

            # Detect sort operations
            if "Sort" in line_stripped and "Sort Key" not in line_stripped:
                plan.sort_operations.append(line_stripped)

            # Detect cost
            cost_match = re.search(
                r"cost=(\d+\.?\d*)\.\.(\d+\.?\d*)", line_stripped
            )
            if cost_match:
                plan.total_cost = max(plan.total_cost, float(cost_match.group(2)))

        # Generate warnings
        if plan.seq_scans:
            plan.warnings.append(
                f"Sequential scans on: {', '.join(plan.seq_scans)}"
            )

        if plan.rows_planned > 0 and plan.rows_actual > 0:
            ratio = plan.rows_actual / plan.rows_planned
            if ratio > 10:
                plan.warnings.append(
                    f"Row estimate off by {ratio:.0f}x - consider ANALYZE on tables"
                )

        return plan

    def _generate_suggestions(
        self,
        sql: str,
        tables: List[str],
        category: QueryCategory,
        plan: Optional[QueryPlan],
    ) -> List[str]:
        """Generate optimization suggestions based on query analysis."""
        suggestions = []
        sql_lower = sql.lower()

        # Plan-based suggestions
        if plan:
            for table in plan.seq_scans:
                suggestions.append(
                    f"Add index on '{table}' for columns in WHERE clause to "
                    f"eliminate sequential scan"
                )

            if plan.rows_actual > 1000 and "LIMIT" not in sql.upper():
                suggestions.append(
                    f"Query returns {plan.rows_actual} rows - add LIMIT/pagination"
                )

            if "Nested Loop" in str(plan.join_types) and plan.rows_actual > 100:
                suggestions.append(
                    "Nested Loop join with many rows - ensure join columns are indexed"
                )

        # Category-specific suggestions
        if category == QueryCategory.PATRON_SEARCH:
            if "ilike" in sql_lower or "like" in sql_lower:
                suggestions.append(
                    "Use pg_trgm GIN index for ILIKE patron searches: "
                    "CREATE INDEX ix_users_name_trgm ON users USING gin "
                    "(lower(first_name || ' ' || last_name) gin_trgm_ops)"
                )
            if "email" in sql_lower and "=" not in sql_lower:
                suggestions.append(
                    "For email prefix search, use btree index with text_pattern_ops"
                )

        elif category == QueryCategory.CATALOG_SEARCH:
            if "ilike" in sql_lower:
                suggestions.append(
                    "Use GIN index with pg_trgm for catalog text search: "
                    "CREATE INDEX ix_catalog_title_trgm ON catalog_items USING gin "
                    "(title gin_trgm_ops)"
                )
            if "subjects" in sql_lower:
                suggestions.append(
                    "Consider GIN index on subjects for array/text search operations"
                )

        elif category == QueryCategory.CIRCULATION_CHECKOUT:
            if "status" in sql_lower and "user_id" in sql_lower:
                suggestions.append(
                    "Composite index ix_checkouts_user_status should cover this - "
                    "verify it exists and column order matches query"
                )

        elif category == QueryCategory.REPORT_GENERATION:
            if "count(" in sql_lower:
                suggestions.append(
                    "For count-heavy reports, consider materialized views "
                    "refreshed on schedule rather than live aggregation"
                )
            suggestions.append(
                "Route report queries to read replica to avoid impacting "
                "operational database"
            )

        elif category == QueryCategory.FINE_LOOKUP:
            if "user_id" in sql_lower and "status" in sql_lower:
                suggestions.append(
                    "Add composite index: ix_fines_user_status (user_id, status) "
                    "for patron fine lookups"
                )

        return suggestions

    def _normalize_query(self, sql: str) -> str:
        """Normalize query for N+1 detection by stripping literal values."""
        normalized = re.sub(r"'[^']*'", "'?'", sql)
        normalized = re.sub(r"\b\d+\b", "?", normalized)
        return " ".join(normalized.split())[:300]

    def get_slow_query_report(
        self,
        category: Optional[QueryCategory] = None,
        hours: int = 24,
        limit: int = 20,
    ) -> Dict[str, Any]:
        """Generate a slow query report for analysis."""
        cutoff = utc_now() - timedelta(hours=hours)

        profiles = [p for p in self._profiles if p.timestamp >= cutoff]
        if category:
            profiles = [p for p in profiles if p.category == category]

        profiles.sort(key=lambda p: p.duration_ms, reverse=True)

        return {
            "period_hours": hours,
            "category_filter": category.value if category else "all",
            "total_slow_queries": len(profiles),
            "category_summary": {
                cat.value: {
                    "total_queries": stats["count"],
                    "slow_queries": stats["slow_count"],
                    "avg_ms": round(
                        stats["total_ms"] / max(stats["count"], 1), 2
                    ),
                    "max_ms": round(stats["max_ms"], 2),
                    "threshold_ms": CATEGORY_THRESHOLDS[cat],
                    "slow_rate_pct": round(
                        stats["slow_count"] / max(stats["count"], 1) * 100, 2
                    ),
                }
                for cat, stats in self._category_stats.items()
                if stats["count"] > 0
            },
            "top_slow_queries": [p.to_dict() for p in profiles[:limit]],
            "n_plus_one_suspects": [
                {"query_pattern": pattern, "executions_per_second": len(times)}
                for pattern, times in self._n_plus_one_detector.items()
                if len(times) > 3
            ],
        }

    def get_performance_baseline(self) -> Dict[str, Any]:
        """
        Get current performance baseline measurements.

        Returns target vs actual performance for each query category.
        """
        baseline = {}
        for cat, threshold in CATEGORY_THRESHOLDS.items():
            stats = self._category_stats.get(cat, {})
            count = stats.get("count", 0)
            avg = stats.get("total_ms", 0) / max(count, 1)
            slow = stats.get("slow_count", 0)

            baseline[cat.value] = {
                "target_ms": threshold,
                "avg_ms": round(avg, 2),
                "max_ms": round(stats.get("max_ms", 0), 2),
                "total_queries": count,
                "slow_queries": slow,
                "meets_target": avg <= threshold,
                "improvement_needed_pct": round(
                    max(0, (avg - threshold) / max(threshold, 1) * 100), 1
                ) if count > 0 else 0,
            }

        return baseline


# ---------------------------------------------------------------------------
# Predefined slow query profiles for the L30 system
# These represent known slow patterns from the library's 39+ tables
# ---------------------------------------------------------------------------

KNOWN_SLOW_PATTERNS = {
    "patron_search_by_name": {
        "description": "Patron name search using ILIKE without trigram index",
        "category": QueryCategory.PATRON_SEARCH,
        "tables": ["users"],
        "pattern": r"SELECT.*FROM\s+users.*WHERE.*(?:first_name|last_name).*(?:ILIKE|LIKE)",
        "solution": (
            "CREATE INDEX ix_users_name_trgm ON users USING gin "
            "(lower(first_name || ' ' || last_name) gin_trgm_ops)"
        ),
        "expected_improvement": "10-50x faster for partial name searches",
    },
    "catalog_title_search": {
        "description": "Catalog title search using ILIKE without trigram index",
        "category": QueryCategory.CATALOG_SEARCH,
        "tables": ["catalog_items"],
        "pattern": r"SELECT.*FROM\s+catalog_items.*WHERE.*title.*(?:ILIKE|LIKE)",
        "solution": (
            "CREATE INDEX ix_catalog_title_trgm ON catalog_items USING gin "
            "(title gin_trgm_ops)"
        ),
        "expected_improvement": "5-30x faster for title substring searches",
    },
    "overdue_items_report": {
        "description": "Overdue items report joining checkouts with users and catalog_items",
        "category": QueryCategory.REPORT_GENERATION,
        "tables": ["checkouts", "users", "catalog_items"],
        "pattern": r"SELECT.*FROM\s+checkouts.*JOIN.*users.*WHERE.*status.*overdue",
        "solution": (
            "Use composite index ix_checkouts_due_status and route to read replica. "
            "Consider materialized view for daily overdue summary."
        ),
        "expected_improvement": "3-10x faster, removes load from primary",
    },
    "patron_fines_summary": {
        "description": "Patron fine summary aggregating across checkout history",
        "category": QueryCategory.FINE_LOOKUP,
        "tables": ["fines", "checkouts"],
        "pattern": r"SELECT.*(?:SUM|COUNT).*FROM\s+fines.*(?:JOIN|WHERE).*user_id",
        "solution": (
            "Add composite index ix_fines_user_status_amount on (user_id, status, amount). "
            "Cache patron balance in Redis with write-through invalidation."
        ),
        "expected_improvement": "5-20x faster patron fine lookups",
    },
    "hold_queue_position": {
        "description": "Hold queue position calculation with row counting",
        "category": QueryCategory.CIRCULATION_HOLD,
        "tables": ["holds"],
        "pattern": r"SELECT.*FROM\s+holds.*WHERE.*item_id.*status.*(?:pending|ready).*ORDER BY.*position",
        "solution": (
            "Existing ix_holds_item_status_position should cover this. "
            "Verify index is being used with EXPLAIN ANALYZE."
        ),
        "expected_improvement": "Already optimized if index exists",
    },
}


# Global analyzer instance
_analyzer: Optional[QueryAnalyzer] = None


def get_analyzer() -> QueryAnalyzer:
    """Get or create the global query analyzer instance."""
    global _analyzer
    if _analyzer is None:
        _analyzer = QueryAnalyzer()
    return _analyzer
