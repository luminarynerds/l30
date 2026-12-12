# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""add missing FK indexes staged in backend/docs/missing_fk_indexes.sql

Revision ID: add_missing_fk_indexes_001
Revises: le_audit_restrict_001
Create Date: 2026-12-12

Postgres does not auto-index foreign keys. The staged SQL file enumerates
~678 FK columns across the schema that lack an index; queries that join
through those FKs seq-scan the child table. This migration runs each
statement with CREATE INDEX CONCURRENTLY IF NOT EXISTS so the build
does not block writes, and continues past statements whose target table
is absent in a given environment (documented schema drift between models
and the raw-SQL init path).

Downgrade is intentionally a no-op: removing performance-only indexes
is never required to roll back a schema change.
"""
from __future__ import annotations

import logging
import re
from pathlib import Path

from alembic import op


revision = "add_missing_fk_indexes_001"
down_revision = "le_audit_restrict_001"
branch_labels = None
depends_on = None

_log = logging.getLogger("alembic.runtime.migration")

_SQL_FILE = (
    Path(__file__).resolve().parent.parent.parent / "docs" / "missing_fk_indexes.sql"
)
_STMT_RE = re.compile(
    r"^\s*CREATE\s+INDEX\s+IF\s+NOT\s+EXISTS\b",
    re.IGNORECASE,
)


def _load_statements() -> list[str]:
    stmts: list[str] = []
    for raw in _SQL_FILE.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith("--"):
            continue
        if not _STMT_RE.match(line):
            continue
        # Strip inline "-- comment"
        stmt = line.split("--", 1)[0].rstrip().rstrip(";")
        # Rewrite to CONCURRENTLY to avoid write locks on large tables.
        stmt = _STMT_RE.sub("CREATE INDEX CONCURRENTLY IF NOT EXISTS", stmt, count=1)
        stmts.append(stmt)
    return stmts


def upgrade() -> None:
    statements = _load_statements()
    _log.info("add_missing_fk_indexes_001: %d statements to run", len(statements))

    skipped: list[str] = []
    with op.get_context().autocommit_block():
        bind = op.get_bind()
        for stmt in statements:
            try:
                bind.exec_driver_sql(stmt)
            except Exception as exc:  # noqa: BLE001 - per-statement isolation
                skipped.append(f"{stmt} -- {exc.__class__.__name__}: {exc}")

    if skipped:
        _log.warning(
            "add_missing_fk_indexes_001: skipped %d statements (table/column missing "
            "in this environment -- see backend/docs/missing_fk_indexes.sql for the "
            "canonical list):\n%s",
            len(skipped),
            "\n".join(skipped[:20]),
        )


def downgrade() -> None:
    # Performance-only indexes; nothing to reverse.
    pass
