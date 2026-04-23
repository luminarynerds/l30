"""Admin endpoints for library-system data extraction (offboarding).

Lets a library admin download a portable archive of their data — the
"leaving L30" flow. Read-only by design: nothing here mutates data.

The actual wipe of a library system's data is deliberately NOT in this
module. Deletion is an ops-team operation, requested via support after a
successful export has been verified. The frontend surfaces this clearly.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select, text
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
            row = await db.execute(
                text(f"SELECT COUNT(*) FROM {table} WHERE library_system_id = :lsid"),
                {"lsid": system.id},
            )
            counts.append(TableCount(table=label, rows=int(row.scalar() or 0)))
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

    _EXCLUDE_FIELDS = {password, password_hash, token, secret, api_key, refresh_token}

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
