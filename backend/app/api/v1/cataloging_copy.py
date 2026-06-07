"""Copy-catalog by ISBN: run marcforge, preview, then commit into the catalog."""
from __future__ import annotations
import json
import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from marcforge.core.orchestrator import run_pipeline

from ...core.cache import get_redis, invalidate_catalog_cache
from ...core.database import get_db
from ...models.catalog import CatalogItem, CatalogingStatus
from ...models.inventory import ItemCopy
from ...models.user import User
from ...schemas.catalog import CatalogItemCreate
from ...services.marcforge_integration.marc_mapping import marc_to_catalog_fields
from ...services.marcforge_integration.runner import (
    PREVIEW_TTL_SECONDS,
    build_config,
    build_preview_payload,
    marcxml_to_record,
    record_to_marcxml,
)
from ...services.reports.cache_invalidator import invalidate_collection_reports
from .catalog.crud import _sync_to_bibframe_background
from .catalog.helpers import apply_cataloging_workflow_stamps, check_for_duplicates
from .dependencies import require_staff
from .feature_guards import require_marcforge_copy_import_enabled

router = APIRouter(
    prefix="/cataloging/copy",
    tags=["cataloging"],
    dependencies=[Depends(require_marcforge_copy_import_enabled)],
)

_PREVIEW_KEY = "marcforge:preview:{pid}"


class PreviewRequest(BaseModel):
    isbn: str = Field(..., min_length=10, max_length=20)


class CommitRequest(BaseModel):
    preview_id: str
    barcode: str | None = None
    location: str | None = None
    call_number: str | None = None
    item_type: str | None = None


@router.post("/preview")
async def preview(body: PreviewRequest, current_user: User = Depends(require_staff)):
    redis = await get_redis()
    if redis is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="Preview store unavailable")
    cfg = build_config(redis)
    ctx = await run_pipeline(body.isbn, cfg)
    if ctx.record is None:
        return {"found": False}
    rec = ctx.record
    review = ctx.report.get("review", {})
    payload = build_preview_payload(
        rec.marc,
        decision=review.get("decision", "human_review"),
        confidence=review.get("confidence", 0.0),
        flags=list(rec.flags),
        subjects=review.get("subjects", []),
    )
    preview_id = uuid.uuid4().hex
    try:
        await redis.setex(
            _PREVIEW_KEY.format(pid=preview_id), PREVIEW_TTL_SECONDS,
            json.dumps({"isbn": rec.isbn13, "marcxml": record_to_marcxml(rec.marc)}),
        )
    except Exception:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="Preview store unavailable")
    return {"found": True, "preview_id": preview_id, **payload}


@router.post("/commit", status_code=status.HTTP_201_CREATED)
async def commit(body: CommitRequest, background_tasks: BackgroundTasks,
                 db: AsyncSession = Depends(get_db),
                 current_user: User = Depends(require_staff)):
    if not body.barcode:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="A barcode is required to add the first copy")
    redis = await get_redis()
    raw = None
    if redis is not None:
        try:
            raw = await redis.get(_PREVIEW_KEY.format(pid=body.preview_id))
        except Exception:
            raw = None
    if raw is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="Preview expired or not found; re-run the search")
    stored = json.loads(raw)
    rec = marcxml_to_record(stored["marcxml"])
    fields = marc_to_catalog_fields(rec)

    dups = await check_for_duplicates(db=db, isbn=fields.get("isbn"))
    exact = [d for d in dups if d.match_type == "isbn"]
    if exact:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"message": "An item with this ISBN already exists",
                    "existing_id": exact[0].id})

    if body.call_number:
        fields["call_number"] = body.call_number
    if body.item_type:
        fields["item_type"] = body.item_type
    fields["cataloging_status"] = CatalogingStatus.CATALOGED.value

    # Barcode uniqueness up front -> a friendly 409 instead of a mid-transaction 500.
    existing = await db.execute(
        select(ItemCopy.id).where(ItemCopy.barcode == body.barcode))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail={"message": "Barcode already in use",
                                    "barcode": body.barcode})

    data = CatalogItemCreate(**fields).model_dump()
    apply_cataloging_workflow_stamps(data, existing_item=None, actor_id=current_user.id)

    # Single transaction: the item + first copy commit together, so a copy failure
    # never leaves an orphan CatalogItem.
    item = CatalogItem(**data)
    db.add(item)
    await db.flush()  # assign item.id without committing
    copy = ItemCopy(catalog_item_id=item.id, barcode=body.barcode,
                    location=body.location, copy_number=1)
    db.add(copy)
    await db.commit()
    await db.refresh(item)
    await db.refresh(copy)

    await invalidate_catalog_cache()
    await invalidate_collection_reports()
    background_tasks.add_task(_sync_to_bibframe_background, item.id)
    return {
        "catalog_item": {"id": item.id, "title": item.title, "author": item.author,
                         "isbn": item.isbn, "call_number": item.call_number},
        "copy": {"id": copy.id, "barcode": copy.barcode, "location": copy.location},
    }
