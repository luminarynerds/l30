"""
Knowledge Pipeline API - Admin/staff endpoints for the unified knowledge ingestion system.

Endpoints:
  POST /knowledge-pipeline/ingest/manual        - staff creates a knowledge entry manually
  POST /knowledge-pipeline/ingest/document      - staff triggers Q&A extraction from a document (background)
  POST /knowledge-pipeline/generate-synthetic   - admin triggers synthetic Q&A generation (background)
  GET  /knowledge-pipeline/conflicts            - staff scans for conflicting entries
  PUT  /knowledge-pipeline/entries/{entry_id}   - staff updates an entry with version tracking
  GET  /knowledge-pipeline/entries/{entry_id}/history - staff views version history
  GET  /knowledge-pipeline/stats                - staff views pipeline statistics
"""

import logging
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.knowledge_base import KnowledgeEntry
from ...models.knowledge_version import KnowledgeVersion
from ...models.user import User
from ...services.conflict_detection_service import ConflictDetectionService
from ...services.knowledge_pipeline_service import KnowledgePipelineService
from ...services.synthetic_generation_service import SyntheticGenerationService
from .dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/knowledge-pipeline", tags=["knowledge-pipeline"])


# ============================================================================
# Request / Response Schemas
# ============================================================================


class ManualIngestRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1, max_length=50)
    tags: Optional[str] = Field(None, max_length=500)
    persona_domain: Optional[str] = Field(None, max_length=50)
    location_id: Optional[int] = None
    expires_at: Optional[datetime] = None
    entry_metadata: Optional[dict[str, Any]] = None


class DocumentIngestRequest(BaseModel):
    document_id: int
    category: str = Field(default="faq", max_length=50)
    persona_domain: Optional[str] = Field(None, max_length=50)
    location_id: Optional[int] = None


class SyntheticGenerateRequest(BaseModel):
    persona_domain: Optional[str] = Field(None, max_length=50)
    limit: int = Field(default=50, ge=1, le=200)


class EntryUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    content: Optional[str] = Field(None, min_length=1)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    tags: Optional[str] = Field(None, max_length=500)
    review_status: Optional[str] = Field(None, pattern=r"^(pending|approved|rejected)$")
    persona_domain: Optional[str] = Field(None, max_length=50)
    change_reason: Optional[str] = Field(None, max_length=500)


class KnowledgeEntryResponse(BaseModel):
    id: int
    title: str
    content: str
    category: str
    tags: Optional[str]
    persona_domain: Optional[str]
    location_id: Optional[int]
    source_type: Optional[str]
    review_status: str
    version: int
    added_by_id: Optional[int]
    added_by_name: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeVersionResponse(BaseModel):
    id: int
    knowledge_entry_id: int
    version_number: int
    title: str
    content: str
    category: Optional[str]
    persona_domain: Optional[str]
    changed_by_id: Optional[int]
    changed_by_name: Optional[str]
    change_reason: Optional[str]
    previous_content: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class ConflictPairResponse(BaseModel):
    entry_a_id: int
    entry_a_title: str
    entry_b_id: int
    entry_b_title: str
    similarity: float
    domain: Optional[str]


class PipelineStatsResponse(BaseModel):
    total_entries: int
    by_source: dict[str, int]
    by_status: dict[str, int]
    by_domain: dict[str, int]


# ============================================================================
# Background task helpers
# ============================================================================


async def _bg_ingest_document(document_id: int, category: str, persona_domain: Optional[str], location_id: Optional[int]) -> None:
    """Run document ingestion in the background with its own DB session."""
    from app.core.database import AsyncSessionLocal  # noqa: PLC0415
    async with AsyncSessionLocal() as db:
        try:
            svc = KnowledgePipelineService()
            entries = await svc.ingest_document(
                db,
                document_id,
                category=category,
                persona_domain=persona_domain,
                location_id=location_id,
            )
            await db.commit()
            logger.info("Document %s ingested: %d entries created", document_id, len(entries))
        except Exception:
            await db.rollback()
            logger.exception("Background document ingestion failed for document %s", document_id)


async def _bg_generate_synthetic(persona_domain: Optional[str], limit: int) -> None:
    """Run synthetic generation in the background with its own DB session."""
    from app.core.database import AsyncSessionLocal  # noqa: PLC0415
    async with AsyncSessionLocal() as db:
        try:
            svc = SyntheticGenerationService()
            entries = await svc.generate_batch(db, persona_domain=persona_domain, limit=limit)
            logger.info("Synthetic generation complete: %d entries created", len(entries))
        except Exception:
            await db.rollback()
            logger.exception("Background synthetic generation failed")


# ============================================================================
# Endpoints
# ============================================================================


@router.post("/ingest/manual", response_model=KnowledgeEntryResponse, status_code=status.HTTP_201_CREATED)
async def ingest_manual(
    payload: ManualIngestRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> KnowledgeEntry:
    """Create a manually-authored knowledge entry (auto-approved with embedding)."""
    svc = KnowledgePipelineService()
    entry = await svc.ingest_manual(
        db,
        title=payload.title,
        content=payload.content,
        category=payload.category,
        added_by_id=current_user.id,
        added_by_name=getattr(current_user, "display_name", None) or current_user.username,
        tags=payload.tags,
        persona_domain=payload.persona_domain,
        location_id=payload.location_id,
        expires_at=payload.expires_at,
        entry_metadata=payload.entry_metadata,
    )
    await db.commit()
    await db.refresh(entry)
    return entry


@router.post("/ingest/document", status_code=status.HTTP_202_ACCEPTED)
async def ingest_document(
    payload: DocumentIngestRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_staff),
) -> dict[str, Any]:
    """Trigger Q&A extraction from an uploaded document (runs in background)."""
    background_tasks.add_task(
        _bg_ingest_document,
        payload.document_id,
        payload.category,
        payload.persona_domain,
        payload.location_id,
    )
    return {"status": "accepted", "message": f"Document {payload.document_id} queued for ingestion"}


@router.post("/generate-synthetic", status_code=status.HTTP_202_ACCEPTED)
async def generate_synthetic(
    payload: SyntheticGenerateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
) -> dict[str, Any]:
    """Trigger synthetic Q&A generation from approved entries (admin only, runs in background)."""
    background_tasks.add_task(
        _bg_generate_synthetic,
        payload.persona_domain,
        payload.limit,
    )
    return {"status": "accepted", "message": "Synthetic generation queued"}


@router.get("/conflicts", response_model=list[ConflictPairResponse])
async def scan_conflicts(
    persona_domain: Optional[str] = Query(None, description="Filter by persona domain"),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    """Scan approved entries for semantic conflicts (similarity >= 0.92)."""
    svc = ConflictDetectionService()
    conflicts = await svc.scan_all(db, persona_domain=persona_domain)
    return conflicts


@router.put("/entries/{entry_id}", response_model=KnowledgeEntryResponse)
async def update_entry(
    entry_id: int,
    payload: EntryUpdateRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> KnowledgeEntry:
    """Update a knowledge entry with full version tracking and optional re-embedding."""
    svc = KnowledgePipelineService()
    entry = await svc.update_entry(
        db,
        entry_id,
        title=payload.title,
        content=payload.content,
        category=payload.category,
        tags=payload.tags,
        review_status=payload.review_status,
        persona_domain=payload.persona_domain,
        changed_by_id=current_user.id,
        changed_by_name=getattr(current_user, "display_name", None) or current_user.username,
        change_reason=payload.change_reason,
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Entry {entry_id} not found")
    await db.commit()
    await db.refresh(entry)
    return entry


@router.get("/entries/{entry_id}/history", response_model=list[KnowledgeVersionResponse])
async def get_entry_history(
    entry_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> list[KnowledgeVersion]:
    """Return all versions of a knowledge entry, ordered by version number descending."""
    result = await db.execute(
        select(KnowledgeVersion)
        .where(KnowledgeVersion.knowledge_entry_id == entry_id)
        .order_by(KnowledgeVersion.version_number.desc())
    )
    versions = result.scalars().all()
    if not versions:
        # Confirm the entry exists before returning empty list
        entry_exists = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(KnowledgeEntry.id == entry_id)
        )
        if not entry_exists:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Entry {entry_id} not found")
    return list(versions)


@router.get("/stats", response_model=PipelineStatsResponse)
async def get_stats(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Return pipeline statistics: counts by source type, review status, and persona domain."""
    total = await db.scalar(select(func.count(KnowledgeEntry.id))) or 0

    source_rows = await db.execute(
        select(KnowledgeEntry.source_type, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.source_type)
    )
    by_source = {(row[0] or "unknown"): row[1] for row in source_rows}

    status_rows = await db.execute(
        select(KnowledgeEntry.review_status, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.review_status)
    )
    by_status = {(row[0] or "unknown"): row[1] for row in status_rows}

    domain_rows = await db.execute(
        select(KnowledgeEntry.persona_domain, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.persona_domain)
    )
    by_domain = {(row[0] or "unset"): row[1] for row in domain_rows}

    return {
        "total_entries": total,
        "by_source": by_source,
        "by_status": by_status,
        "by_domain": by_domain,
    }
