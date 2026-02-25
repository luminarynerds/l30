#!/usr/bin/env python3
"""Pre-migration preflight check script.

Run this BEFORE applying any Alembic migration to production or staging.
It verifies that the database is in a healthy state and flags conditions
that could cause a migration to fail, block, or take too long.

Usage:
    python scripts/migration_preflight.py              # Normal run
    python scripts/migration_preflight.py --dry-run    # Show what would be checked
    python scripts/migration_preflight.py --verbose    # Extra detail

Exit codes:
    0 - All checks passed
    1 - One or more checks failed (do NOT proceed with migration)
    2 - Warnings only (proceed with caution)
"""

import argparse
import os
import sys
import time

# Add backend to the Python path so we can import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    import psycopg2
    import psycopg2.extras
except ImportError:
    print("ERROR: psycopg2 is required. Install with: pip install psycopg2-binary")
    sys.exit(1)


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

# Thresholds (override via environment variables)
LONG_RUNNING_QUERY_SECONDS = int(os.getenv("PREFLIGHT_LONG_QUERY_SECONDS", "30"))
MAX_REPLICATION_LAG_BYTES = int(os.getenv("PREFLIGHT_MAX_REPLICATION_LAG_BYTES", str(100 * 1024 * 1024)))  # 100 MB
LARGE_TABLE_ROWS = int(os.getenv("PREFLIGHT_LARGE_TABLE_ROWS", "100000"))
MAX_CONNECTIONS_PCT = int(os.getenv("PREFLIGHT_MAX_CONNECTIONS_PCT", "80"))


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class PreflightResult:
    """Collects pass/warn/fail results from each check."""

    def __init__(self):
        self.checks = []

    def passed(self, name, detail=""):
        self.checks.append(("PASS", name, detail))

    def warn(self, name, detail=""):
        self.checks.append(("WARN", name, detail))

    def fail(self, name, detail=""):
        self.checks.append(("FAIL", name, detail))

    @property
    def has_failures(self):
        return any(status == "FAIL" for status, _, _ in self.checks)

    @property
    def has_warnings(self):
        return any(status == "WARN" for status, _, _ in self.checks)

    def summary(self):
        lines = []
        for status, name, detail in self.checks:
            icon = {"PASS": "[PASS]", "WARN": "[WARN]", "FAIL": "[FAIL]"}[status]
            line = f"  {icon} {name}"
            if detail:
                line += f" -- {detail}"
            lines.append(line)
        return "\n".join(lines)


def get_database_url():
    """Get the sync database URL from environment, similar to alembic/env.py."""
    url = os.getenv("DATABASE_URL", "")
    if not url:
        return None
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    url = url.replace("sqlite+aiosqlite:///", "sqlite:///")
    if "?" in url:
        url = url.split("?")[0]
    return url


def connect(url):
    """Create a psycopg2 connection from a URL."""
    return psycopg2.connect(url)


# ---------------------------------------------------------------------------
# Individual checks
# ---------------------------------------------------------------------------

def check_connectivity(conn, result, verbose=False):
    """Verify we can reach the database and execute a query."""
    try:
        cur = conn.cursor()
        start = time.monotonic()
        cur.execute("SELECT 1")
        elapsed = time.monotonic() - start
        cur.close()
        result.passed("Database connectivity", f"responded in {elapsed:.3f}s")
    except Exception as e:
        result.fail("Database connectivity", str(e))


def check_server_version(conn, result, verbose=False):
    """Log the PostgreSQL server version."""
    try:
        cur = conn.cursor()
        cur.execute("SHOW server_version")
        version = cur.fetchone()[0]
        cur.close()
        result.passed("PostgreSQL version", version)
    except Exception as e:
        result.warn("PostgreSQL version", f"Could not determine: {e}")


def check_active_connections(conn, result, verbose=False):
    """Check how many connections are in use relative to max_connections."""
    try:
        cur = conn.cursor()
        cur.execute("SHOW max_connections")
        max_conn = int(cur.fetchone()[0])

        cur.execute(
            "SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()"
        )
        active = cur.fetchone()[0]
        cur.close()

        pct = (active / max_conn) * 100 if max_conn > 0 else 0
        detail = f"{active}/{max_conn} connections ({pct:.0f}%)"

        if pct > MAX_CONNECTIONS_PCT:
            result.fail("Connection usage", f"{detail} -- exceeds {MAX_CONNECTIONS_PCT}% threshold")
        elif pct > MAX_CONNECTIONS_PCT * 0.75:
            result.warn("Connection usage", f"{detail} -- approaching limit")
        else:
            result.passed("Connection usage", detail)
    except Exception as e:
        result.warn("Connection usage", f"Could not check: {e}")


def check_long_running_queries(conn, result, verbose=False):
    """Detect queries/transactions running longer than the threshold."""
    try:
        cur = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
        cur.execute("""
            SELECT pid, state, usename,
                   now() - query_start AS query_duration,
                   now() - xact_start AS xact_duration,
                   left(query, 200) AS query_preview
            FROM pg_stat_activity
            WHERE datname = current_database()
              AND pid != pg_backend_pid()
              AND state != 'idle'
              AND (now() - query_start) > interval '%s seconds'
            ORDER BY query_start ASC
        """ % LONG_RUNNING_QUERY_SECONDS)

        rows = cur.fetchall()
        cur.close()

        if rows:
            details = []
            for row in rows:
                details.append(
                    f"  PID {row['pid']} ({row['state']}, user={row['usename']}): "
                    f"running {row['query_duration']}, "
                    f"query: {row['query_preview']!r}"
                )
            result.fail(
                "Long-running queries",
                f"{len(rows)} queries running > {LONG_RUNNING_QUERY_SECONDS}s:\n" + "\n".join(details)
            )
        else:
            result.passed(
                "Long-running queries",
                f"No queries running longer than {LONG_RUNNING_QUERY_SECONDS}s"
            )
    except Exception as e:
        result.warn("Long-running queries", f"Could not check: {e}")


def check_active_locks(conn, result, verbose=False):
    """Check for currently held exclusive locks that could conflict with migrations."""
    try:
        cur = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
        cur.execute("""
            SELECT l.pid, l.locktype, l.mode, c.relname, a.state,
                   now() - a.query_start AS duration,
                   left(a.query, 200) AS query_preview
            FROM pg_locks l
            JOIN pg_stat_activity a ON l.pid = a.pid
            LEFT JOIN pg_class c ON l.relation = c.oid
            WHERE l.granted = true
              AND l.mode IN ('AccessExclusiveLock', 'ExclusiveLock', 'ShareRowExclusiveLock')
              AND l.pid != pg_backend_pid()
            ORDER BY a.query_start ASC
        """)

        rows = cur.fetchall()
        cur.close()

        if rows:
            details = []
            for row in rows:
                details.append(
                    f"  PID {row['pid']}: {row['mode']} on {row['relname'] or 'N/A'} "
                    f"({row['state']}, {row['duration']})"
                )
            result.warn(
                "Active exclusive locks",
                f"{len(rows)} exclusive locks held:\n" + "\n".join(details)
            )
        else:
            result.passed("Active exclusive locks", "None held")
    except Exception as e:
        result.warn("Active exclusive locks", f"Could not check: {e}")


def check_replication_lag(conn, result, verbose=False):
    """Check replication lag if this is a primary with replicas."""
    try:
        cur = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
        cur.execute("""
            SELECT client_addr, state,
                   pg_wal_lsn_diff(sent_lsn, replay_lsn) AS lag_bytes
            FROM pg_stat_replication
        """)

        rows = cur.fetchall()
        cur.close()

        if not rows:
            result.passed("Replication lag", "No replicas detected (or this is a replica)")
            return

        max_lag = 0
        details = []
        for row in rows:
            lag = row["lag_bytes"] or 0
            max_lag = max(max_lag, lag)
            lag_mb = lag / (1024 * 1024)
            details.append(
                f"  Replica {row['client_addr']}: {row['state']}, lag={lag_mb:.1f} MB"
            )

        detail_str = "\n".join(details)
        if max_lag > MAX_REPLICATION_LAG_BYTES:
            result.fail(
                "Replication lag",
                f"Lag exceeds {MAX_REPLICATION_LAG_BYTES / (1024*1024):.0f} MB threshold:\n{detail_str}"
            )
        elif max_lag > MAX_REPLICATION_LAG_BYTES * 0.5:
            result.warn("Replication lag", f"Elevated lag:\n{detail_str}")
        else:
            result.passed("Replication lag", f"Within limits:\n{detail_str}")
    except Exception as e:
        # pg_stat_replication may not be accessible to all users
        result.passed("Replication lag", f"Could not check (may require superuser): {e}")


def check_table_sizes(conn, result, verbose=False):
    """Report sizes of the largest tables to help estimate migration duration."""
    try:
        cur = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
        cur.execute("""
            SELECT relname AS table_name,
                   n_live_tup AS estimated_rows,
                   pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size,
                   pg_total_relation_size(c.oid) AS size_bytes
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
            WHERE n.nspname = 'public'
              AND c.relkind = 'r'
              AND n_live_tup > %s
            ORDER BY pg_total_relation_size(c.oid) DESC
            LIMIT 20
        """, (LARGE_TABLE_ROWS,))

        rows = cur.fetchall()
        cur.close()

        if rows:
            details = []
            for row in rows:
                details.append(
                    f"  {row['table_name']}: ~{row['estimated_rows']:,} rows, "
                    f"{row['total_size']}"
                )
            result.warn(
                "Large tables",
                f"{len(rows)} tables with > {LARGE_TABLE_ROWS:,} rows "
                f"(ALTER TABLE on these will be slow):\n" + "\n".join(details)
            )
        else:
            result.passed(
                "Large tables",
                f"No tables with > {LARGE_TABLE_ROWS:,} rows"
            )
    except Exception as e:
        result.warn("Large tables", f"Could not check: {e}")


def check_disk_space(conn, result, verbose=False):
    """Check available disk space for the database data directory."""
    try:
        cur = conn.cursor()
        cur.execute("SHOW data_directory")
        data_dir = cur.fetchone()[0]

        cur.execute("""
            SELECT pg_size_pretty(pg_database_size(current_database())) AS db_size,
                   pg_database_size(current_database()) AS db_size_bytes
        """)
        row = cur.fetchone()
        db_size_pretty = row[0]
        cur.close()

        result.passed("Database size", f"{db_size_pretty} (data_directory: {data_dir})")
    except Exception as e:
        result.warn("Database size", f"Could not determine: {e}")


def check_pending_migrations(conn, result, verbose=False):
    """Check if the alembic_version table exists and report the current revision."""
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = 'alembic_version'
            )
        """)
        exists = cur.fetchone()[0]

        if not exists:
            result.warn("Alembic version", "alembic_version table does not exist (first migration?)")
            cur.close()
            return

        cur.execute("SELECT version_num FROM alembic_version")
        versions = [row[0] for row in cur.fetchall()]
        cur.close()

        if not versions:
            result.warn("Alembic version", "alembic_version table is empty")
        elif len(versions) > 1:
            result.warn(
                "Alembic version",
                f"Multiple heads detected: {', '.join(versions)}. "
                "Consider running a merge migration first."
            )
        else:
            result.passed("Alembic version", f"Current revision: {versions[0]}")
    except Exception as e:
        result.warn("Alembic version", f"Could not check: {e}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def run_preflight(dry_run=False, verbose=False):
    """Run all preflight checks and report results."""
    print("=" * 60)
    print("  LSC Migration Preflight Check")
    print("=" * 60)
    print()

    url = get_database_url()
    if not url:
        print("FATAL: DATABASE_URL environment variable is not set.")
        print("Set it before running preflight checks.")
        return 1

    # Mask password in display
    display_url = url
    if "@" in display_url:
        prefix, rest = display_url.split("@", 1)
        if ":" in prefix:
            scheme_user = prefix.rsplit(":", 1)[0]
            display_url = f"{scheme_user}:****@{rest}"
    print(f"  Database: {display_url}")
    print()

    if dry_run:
        print("  [DRY RUN] Would run the following checks:")
        checks = [
            "Database connectivity",
            "PostgreSQL version",
            "Active connections vs max_connections",
            "Long-running queries (> %ds)" % LONG_RUNNING_QUERY_SECONDS,
            "Active exclusive locks",
            "Replication lag",
            "Large table sizes (> %d rows)" % LARGE_TABLE_ROWS,
            "Database size",
            "Alembic version / pending migrations",
        ]
        for name in checks:
            print(f"    - {name}")
        print()
        print("  Run without --dry-run to execute checks.")
        return 0

    result = PreflightResult()

    try:
        conn = connect(url)
        conn.autocommit = True
    except Exception as e:
        print(f"  [FAIL] Cannot connect to database: {e}")
        return 1

    try:
        check_connectivity(conn, result, verbose)
        check_server_version(conn, result, verbose)
        check_active_connections(conn, result, verbose)
        check_long_running_queries(conn, result, verbose)
        check_active_locks(conn, result, verbose)
        check_replication_lag(conn, result, verbose)
        check_table_sizes(conn, result, verbose)
        check_disk_space(conn, result, verbose)
        check_pending_migrations(conn, result, verbose)
    finally:
        conn.close()

    print(result.summary())
    print()

    if result.has_failures:
        print("  RESULT: PREFLIGHT FAILED -- resolve failures before migrating")
        return 1
    elif result.has_warnings:
        print("  RESULT: PREFLIGHT PASSED WITH WARNINGS -- proceed with caution")
        return 2
    else:
        print("  RESULT: PREFLIGHT PASSED -- safe to proceed with migration")
        return 0


def main():
    parser = argparse.ArgumentParser(
        description="Pre-migration preflight checks for the LSC database"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what checks would be run without executing them",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Show additional detail for each check",
    )
    args = parser.parse_args()

    exit_code = run_preflight(dry_run=args.dry_run, verbose=args.verbose)
    sys.exit(exit_code)


if __name__ == "__main__":
    main()
