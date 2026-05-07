# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed Helpers - Utilities for safe, idempotent database seeding.

This module provides helper functions to make seed scripts more robust
and protect against accidental data loss.
"""
import os
import sys
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text


async def safe_upsert(
    session: AsyncSession,
    table: str,
    data: dict,
    conflict_column: str = "id",
    update_on_conflict: bool = False
) -> bool:
    """
    Safely insert or update a record using PostgreSQL's ON CONFLICT.

    Args:
        session: Database session
        table: Table name
        data: Dictionary of column: value pairs
        conflict_column: Column to check for conflicts (usually 'id' or unique column)
        update_on_conflict: If True, update existing record; if False, skip

    Returns:
        True if record was inserted/updated, False if skipped
    """
    columns = list(data.keys())
    placeholders = [f":{col}" for col in columns]

    if update_on_conflict:
        # Build SET clause for update, excluding conflict column
        update_cols = [c for c in columns if c != conflict_column]
        update_clause = ", ".join([f"{c} = EXCLUDED.{c}" for c in update_cols])
        conflict_action = f"UPDATE SET {update_clause}"
    else:
        conflict_action = "NOTHING"

    query = f"""
        INSERT INTO {table} ({', '.join(columns)})
        VALUES ({', '.join(placeholders)})
        ON CONFLICT ({conflict_column}) DO {conflict_action}
    """

    result = await session.execute(text(query), data)
    return result.rowcount > 0


async def check_environment_safety():
    """
    Check if we're running in a safe environment for seeding.

    Returns True if safe to proceed, raises SystemExit if not.
    """
    env = os.getenv("ENVIRONMENT", "development")

    if env == "production":
        # In production, require explicit confirmation
        confirm = os.getenv("SEED_PRODUCTION_CONFIRMED", "").lower()
        if confirm != "true":
            print("=" * 70)
            print("SAFETY CHECK: Production environment detected!")
            print("=" * 70)
            print()
            print("Running seed scripts in production can overwrite data.")
            print()
            print("To proceed, either:")
            print("  1. Set SEED_PRODUCTION_CONFIRMED=true environment variable")
            print("  2. Use verify_seed_data.py --fix for safe restoration")
            print()
            raise SystemExit(1)

    return True


async def verify_database_state(session: AsyncSession) -> dict:
    """
    Get current database state for comparison before/after seeding.

    Returns dict with table counts.
    """
    tables = [
        "catalog_items", "events", "announcements", "staff_bios",
        "courses", "users", "ai_tools"
    ]

    state = {}
    for table in tables:
        try:
            result = await session.execute(text(f"SELECT COUNT(*) FROM {table}"))
            state[table] = result.scalar() or 0
        except Exception:
            state[table] = -1  # Table doesn't exist

    return state


def print_seed_summary(before: dict, after: dict):
    """Print a summary of what changed during seeding."""
    print()
    print("=" * 70)
    print("Seeding Summary")
    print("=" * 70)
    print(f"{'Table':<25} {'Before':<10} {'After':<10} {'Added':<10}")
    print("-" * 55)

    for table in before:
        before_count = before.get(table, 0)
        after_count = after.get(table, 0)
        added = after_count - before_count if before_count >= 0 and after_count >= 0 else "N/A"

        if before_count < 0:
            before_str = "N/A"
        else:
            before_str = str(before_count)

        if after_count < 0:
            after_str = "N/A"
        else:
            after_str = str(after_count)

        print(f"{table:<25} {before_str:<10} {after_str:<10} {added:<10}")

    print("=" * 70)


async def warn_if_data_exists(session: AsyncSession, tables: list[str]) -> bool:
    """
    Warn if any of the specified tables already have data.

    Returns True if data exists, False otherwise.
    """
    has_data = False

    for table in tables:
        try:
            result = await session.execute(text(f"SELECT COUNT(*) FROM {table}"))
            count = result.scalar() or 0
            if count > 0:
                has_data = True
        except Exception:
            pass  # Table doesn't exist

    if has_data:
        print()
        print("Note: Some tables already contain data. Using idempotent insert (ON CONFLICT DO NOTHING).")
        print("Existing records will not be modified.")
        print()

    return has_data
