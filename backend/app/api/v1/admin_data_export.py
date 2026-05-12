# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Admin endpoints for library-system data extraction (offboarding).

Lets a library admin download a portable archive of their data — the
"leaving L30" flow. Read-only by design: nothing here mutates data.

The actual wipe of a library system's data is deliberately NOT in this
module. Deletion is an ops-team operation, requested via support after a
successful export has been verified. The frontend surfaces this clearly.
"""

import logging
import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import inspect as sa_inspect, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.multi_branch import Branch, LibrarySystem, Region
from ...models.user import User
from ...services import operations_audit_service as ops_audit
from ...models.operations_audit_log import OperationType
from .dependencies import require_admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/data-export", tags=["admin-data-export"])


# --- Schemas ---

class TableCount(BaseModel):
    table: str
    rows: int


class ExportManifest(BaseModel):
    library_system_id: int
    library_system_name: str
    library_system_code: str
    generated_at: datetime
    counts: list[TableCount]
    notes: list[str]


class LibrarySystemSummary(BaseModel):
    id: int
    code: str
    name: str
    legal_name: Optional[str]
    email: Optional[str]
    website: Optional[str]
    is_active: bool


class LibrarySystemExport(BaseModel):
    """Top-level JSON dump for a single library system.

    This is the scaffold shape. Collection-heavy sections (items, patrons,
    circulation) are returned as row counts with follow-up endpoints that
    stream CSV/NDJSON — too large for one JSON response.
    """
    generated_at: datetime
    schema_version: str
    library_system: LibrarySystemSummary
    regions: list[dict]
    branches: list[dict]
    manifest: ExportManifest
    wipe_instructions: str


# --- Helpers ---

# Tables scoped by library_system_id that a leaving library would expect
# to receive. Kept explicit so the manifest is predictable and reviewable.
# Extend as more tables gain library_system_id.
_SCOPED_TABLES: list[tuple[str, str]] = [
    ("users", "users"),
    ("regions", "regions"),
    ("branches", "branches"),
    ("consortium_members", "consortium_members"),
    ("billing_records", "billing_records"),
]

_WIPE_INSTRUCTIONS = (
    "To permanently delete this library system's data from L30 after a "
    "verified export: email support@l30.org from an admin account with "
    "the downloaded archive's manifest hash. Deletion is irreversible and "
    "is scheduled for a 7-day cooling-off period."
)


# --- SQL identifier safety -----------------------------------------------
#
# Table names cannot be parameterized by the DB driver -- they have to be
# interpolated as identifiers. Defense in depth so that even if the list of
# tables is widened to include user-influenced values later, the surface is
# hard to abuse:
#
#   1. Regex format check  -- reject anything outside [A-Za-z_][A-Za-z0-9_]*
#   2. Allowlist check     -- value must appear in the live DB schema, fetched
#                             via SQLAlchemy inspect() and cached per process
#   3. Identifier quoting  -- wrap the validated name in double quotes when
#                             building the SQL string
#
# Fields the export must never emit (auth secrets, tokens). String names so
# the comparison happens against SQLAlchemy column names.
_EXCLUDE_FIELDS: frozenset[str] = frozenset({
    "password",
    "password_hash",
    "token",
    "secret",
    "api_key",
    "refresh_token",
})

_TABLE_NAME_PATTERN = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")

# Lazily populated cache of valid table names from the live DB schema.
_known_tables_cache: Optional[frozenset[str]] = None


async def _get_known_tables(db: AsyncSession) -> frozenset[str]:
    """Return the set of real table names in the connected database.

    Cached per process. The schema does not change at runtime, so a single
    lookup is sufficient. Forcing a refresh requires a process restart, which
    matches our deploy model.
    """
    global _known_tables_cache
    if _known_tables_cache is None:
        names = await db.run_sync(
            lambda conn: sa_inspect(conn).get_table_names()
        )
        _known_tables_cache = frozenset(names)
    return _known_tables_cache


async def _safe_table_identifier(db: AsyncSession, table: str) -> str:
    """Validate ``table`` against the live schema and return a quoted identifier.

    Raises HTTPException(400) if the value fails any check. The returned
    string is safe to interpolate into a SQL statement.
    """
    if not isinstance(table, str) or not _TABLE_NAME_PATTERN.match(table):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid table identifier",
        )
    if table not in await _get_known_tables(db):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unknown table identifier",
        )
    # PostgreSQL quoted identifiers; embedded quotes are rejected by the
    # regex above so this concatenation is safe.
    return f'"{table}"'


async def _load_system(db: AsyncSession, library_system_id: int) -> LibrarySystem:
    result = await db.execute(
        select(LibrarySystem).where(LibrarySystem.id == library_system_id)
    )
    system = result.scalar_one_or_none()
    if system is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Library system not found",
        )
    return system


async def _build_manifest(db: AsyncSession, system: LibrarySystem) -> ExportManifest:
    counts: list[TableCount] = []
    for label, table in _SCOPED_TABLES:
        try:
            quoted = await _safe_table_identifier(db, table)
            row = await db.execute(
                text(
                    f"SELECT COUNT(*) FROM {quoted} "
                    "WHERE library_system_id = :lsid"
                ),
                {"lsid": system.id},
            )
            counts.append(TableCount(table=label, rows=int(row.scalar() or 0)))
        except HTTPException:
            # A bad identifier is a programmer error, not a runtime data
            # problem -- surface it in the manifest as -1 like other failures.
            logger.warning("manifest count refused unsafe table %s", table)
            counts.append(TableCount(table=label, rows=-1))
        except Exception as exc:
            logger.warning("manifest count failed for %s: %s", table, exc)
            counts.append(TableCount(table=label, rows=-1))

    notes = [
        "Counts reflect rows scoped by library_system_id only.",
        "Items, catalog records, and circulation history stream via /bundle (not yet implemented).",
    ]
    return ExportManifest(
        library_system_id=system.id,
        library_system_name=system.name,
        library_system_code=system.code,
        generated_at=datetime.now(timezone.utc),
        counts=counts,
        notes=notes,
    )


# --- Endpoints ---

@router.get("/manifest", response_model=ExportManifest)
async def get_export_manifest(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Preview what a full export of the caller's library system will contain."""
    if current_user.library_system_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current user is not attached to a library system",
        )
    system = await _load_system(db, current_user.library_system_id)
    return await _build_manifest(db, system)


@router.post("/library-system", response_model=LibrarySystemExport)
async def export_library_system(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Generate a JSON export of the caller's library system metadata.

    Scaffold: returns the system record, regions, branches, and a manifest.
    Heavy sections (items, patrons, circulation) are exposed via follow-up
    streaming endpoints (to be added).
    """
    if current_user.library_system_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current user is not attached to a library system",
        )

    system = await _load_system(db, current_user.library_system_id)

    regions = (await db.execute(
        select(Region).where(Region.library_system_id == system.id)
    )).scalars().all()
    branches = (await db.execute(
        select(Branch).where(Branch.library_system_id == system.id)
    )).scalars().all()

    manifest = await _build_manifest(db, system)

    await ops_audit.log_system_operation(
        db,
        operation_type=OperationType.SYSTEM_BULK_OPERATION,
        reason="library_system_data_export",
        details={
            "library_system_id": system.id,
            "library_system_code": system.code,
            "initiated_by_user_id": current_user.id,
            "manifest_counts": [c.model_dump() for c in manifest.counts],
        },
    )
    await db.flush()

    def _row_to_dict(row) -> dict:
        return {
            c.name: getattr(row, c.name)
            for c in row.__table__.columns
            if c.name not in _EXCLUDE_FIELDS
        }

    return LibrarySystemExport(
        generated_at=datetime.now(timezone.utc),
        schema_version="1.0",
        library_system=LibrarySystemSummary(
            id=system.id,
            code=system.code,
            name=system.name,
            legal_name=system.legal_name,
            email=system.email,
            website=system.website,
            is_active=system.is_active,
        ),
        regions=[_row_to_dict(r) for r in regions],
        branches=[_row_to_dict(b) for b in branches],
        manifest=manifest,
        wipe_instructions=_WIPE_INSTRUCTIONS,
    )


# --- Manual data-retention trigger ---------------------------------------
#
# The retention sweep (event-registration / attendance PII anonymization +
# the rest of the daily 3 AM jobs) runs automatically. This endpoint lets
# an admin force a run on demand — useful after changing retention env
# vars, or to test the policy on staging without waiting for the cron.
# Note: retention runs use their own DB session via AsyncSessionLocal so
# the caller's request session is untouched.

retention_router = APIRouter(prefix="/admin/retention", tags=["admin-retention"])


class RetentionRunResponse(BaseModel):
    started_at: datetime
    completed_at: datetime
    results: dict


@retention_router.post("/run-now", response_model=RetentionRunResponse)
async def trigger_retention_run_now(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Run the daily data-retention sweep synchronously and return its summary.

    Restricted to admins. The job is idempotent — re-running won't
    re-anonymize rows that already carry the @anonymized.invalid marker.

    The retention sweep runs in its own database session so it can manage
    its own commit/rollback lifecycle (each sub-job commits independently).
    """
    from ...core.database import AsyncSessionLocal
    from ...services.data_retention_service import run_all_retention_jobs

    started = datetime.now(timezone.utc)
    logger.info(
        "Manual retention run triggered by user_id=%s", current_user.id
    )

    async with AsyncSessionLocal() as session:
        results = await run_all_retention_jobs(session)

    completed = datetime.now(timezone.utc)

    # Best-effort audit on the request session.
    try:
        await ops_audit.log_system_operation(
            db,
            operation_type=OperationType.SYSTEM_BULK_OPERATION,
            reason="manual_retention_run",
            details={
                "initiated_by_user_id": current_user.id,
                "results": {
                    k: (v if isinstance(v, (int, dict)) else str(v))
                    for k, v in results.items()
                },
            },
            staff=current_user,
        )
        await db.flush()
    except Exception as exc:  # pragma: no cover - audit is best-effort here
        logger.warning("Manual retention audit log failed: %s", exc)

    return RetentionRunResponse(
        started_at=started,
        completed_at=completed,
        results=results,
    )
