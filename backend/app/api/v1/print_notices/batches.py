from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....utils.range_response import create_range_response
from ....models.print_notice import *
from ....models.user import AddressStatus, NoticePreference, User, UserRole
from ....schemas.print_notice import *
from ....services.address_service import validate_address
from ....services.print_notice_service import PrintNoticeService
from ..dependencies import require_staff

router = APIRouter()

# =============================================================================

@router.post("/batches", response_model=PrintNoticeBatchResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_batch(
    request: Request,
    batch_data: PrintNoticeBatchCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new print notice batch."""
    service = PrintNoticeService(db)

    batch = await service.create_batch(
        name=batch_data.name,
        notice_types=batch_data.notice_types,
        created_by_id=staff_user.id,
        auto_close_hours=batch_data.auto_close_hours,
    )

    return PrintNoticeBatchResponse.model_validate(batch)


@router.get("/batches", response_model=PrintNoticeBatchListResponse)
async def list_batches(
    status: Optional[PrintNoticeBatchStatus] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List print notice batches."""
    service = PrintNoticeService(db)

    batches = await service.list_batches(
        status=status,
        limit=limit,
        offset=offset,
    )

    # Get total count
    count_query = select(func.count(PrintNoticeBatch.id))
    if status:
        count_query = count_query.where(PrintNoticeBatch.status == status)

    result = await db.execute(count_query)
    total = result.scalar() or 0

    return PrintNoticeBatchListResponse(
        items=[PrintNoticeBatchResponse.model_validate(b) for b in batches],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/batches/{batch_id}", response_model=PrintNoticeBatchDetailResponse)
async def get_batch(
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific batch with its notices."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)

    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    return PrintNoticeBatchDetailResponse(
        **PrintNoticeBatchResponse.model_validate(batch).model_dump(),
        notices=[PrintNoticeResponse.model_validate(n) for n in batch.notices],
    )


@router.get("/batches/{batch_id}/add-notices", response_model=PrintNoticeBatchResponse)
@limiter.limit("30/minute")
async def check_batch_can_add_notices(
    batch_id: int,
    request: Request,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check if notices can be added to a batch."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return PrintNoticeBatchResponse.model_validate(batch)


@router.post("/batches/{batch_id}/add-notices", response_model=PrintNoticeBatchResponse)
@limiter.limit("30/minute")
async def add_notices_to_batch(
    request: Request,
    batch_id: int,
    add_data: PrintNoticeBatchAddNotices,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add notices to an existing batch."""
    service = PrintNoticeService(db)

    try:
        batch = await service.add_notices_to_batch(batch_id, add_data.notice_ids)
        return PrintNoticeBatchResponse.model_validate(batch)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/add-pending")
@limiter.limit("10/minute")
async def check_pending_notices(
    batch_id: int,
    request: Request,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check pending notices available to add."""
    service = PrintNoticeService(db)
    pending = await service.get_pending_notices()
    return {"pending_count": len(pending), "batch_id": batch_id}


@router.post("/batches/{batch_id}/add-pending")
@limiter.limit("10/minute")
async def add_all_pending_to_batch(
    request: Request,
    batch_id: int,
    notice_types: Optional[str] = Query(None, description="Comma-separated notice types"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add all pending notices to a batch."""
    service = PrintNoticeService(db)

    # Parse notice types
    types = None
    if notice_types:
        types = [PrintNoticeType(t.strip()) for t in notice_types.split(",")]

    pending = await service.get_pending_notices(notice_types=types)

    if not pending:
        return {"message": "No pending notices to add", "added_count": 0}

    try:
        batch = await service.add_notices_to_batch(
            batch_id, [n.id for n in pending]
        )
        return {
            "message": f"Added {len(pending)} notices to batch",
            "added_count": len(pending),
            "batch": PrintNoticeBatchResponse.model_validate(batch),
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/merge")
@limiter.limit("10/minute")
async def check_batch_merge_status(
    batch_id: int,
    request: Request,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check if batch notices can be merged."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"batch_id": batch_id, "notice_count": len(batch.notices)}


@router.post("/batches/{batch_id}/merge", response_model=BatchMergeResult)
@limiter.limit("10/minute")
async def merge_batch_notices(
    request: Request,
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Merge multiple notices for the same patron into a single mailing.

    This reduces postage costs by combining notices addressed to the same patron.
    """
    service = PrintNoticeService(db)

    try:
        result = await service.merge_notices_for_batch(batch_id)
        return BatchMergeResult(
            merged_count=result["merged_count"],
            total_savings=result["total_savings"],
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/close", response_model=PrintNoticeBatchResponse)
async def check_batch_closeable(
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check if a batch can be closed."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return PrintNoticeBatchResponse.model_validate(batch)


@router.post("/batches/{batch_id}/close", response_model=PrintNoticeBatchResponse)
@limiter.limit("10/minute")
async def close_batch(
    request: Request,
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Close a batch (no more notices can be added)."""
    service = PrintNoticeService(db)

    try:
        batch = await service.close_batch(batch_id, closed_by_id=staff_user.id)
        return PrintNoticeBatchResponse.model_validate(batch)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/generate-pdfs")
async def check_batch_pdf_status(
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check the PDF generation status for a batch."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"batch_id": batch_id, "status": batch.status, "notice_count": len(batch.notices)}


@router.post("/batches/{batch_id}/generate-pdfs", response_model=BatchPDFGenerationResult)
@limiter.limit("5/minute")
async def generate_batch_pdfs(
    request: Request,
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate PDFs for all notices in a batch.

    This should be called after the batch is closed and before printing.
    """
    service = PrintNoticeService(db)

    try:
        result = await service.generate_batch_pdfs(batch_id)
        return BatchPDFGenerationResult(
            generated_count=result["generated_count"],
            total_pages=result["total_pages"],
            manifest_path=result["manifest_path"],
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/manifest")
async def get_batch_manifest(
    batch_id: int,
    request: Request,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Download the manifest PDF for a batch.

    Supports HTTP 206 Partial Content for resumable downloads:
    - Use Range header to request specific byte ranges
    - Example: Range: bytes=0-1023 (first 1KB)
    - Example: Range: bytes=1024- (from 1KB to end)

    Returns:
    - 200 OK: Full file content (no Range header)
    - 206 Partial Content: Requested byte range(s)
    - 304 Not Modified: If ETag matches (cache hit)
    - 416 Range Not Satisfiable: Invalid range requested
    """
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)

    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    if not batch.manifest_pdf_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Manifest not yet generated")

    # Return range-aware response with streaming support
    return await create_range_response(
        request=request,
        file_path=batch.manifest_pdf_path,
        media_type="application/pdf",
        filename=f"manifest_{batch.batch_number}.pdf",
        include_etag=True
    )


@router.get("/batches/{batch_id}/mark-printed", response_model=PrintNoticeBatchResponse)
async def check_batch_print_status(
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check if a batch can be marked as printed."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return PrintNoticeBatchResponse.model_validate(batch)


@router.post("/batches/{batch_id}/mark-printed", response_model=PrintNoticeBatchResponse)
@limiter.limit("10/minute")
async def mark_batch_printed(
    request: Request,
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a batch as printed."""
    service = PrintNoticeService(db)

    try:
        batch = await service.mark_batch_printed(batch_id, printed_by_id=staff_user.id)
        return PrintNoticeBatchResponse.model_validate(batch)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/batches/{batch_id}/mark-mailed", response_model=PrintNoticeBatchResponse)
async def check_batch_mail_status(
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check if a batch can be marked as mailed."""
    service = PrintNoticeService(db)
    batch = await service.get_batch(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return PrintNoticeBatchResponse.model_validate(batch)


@router.post("/batches/{batch_id}/mark-mailed", response_model=PrintNoticeBatchResponse)
@limiter.limit("10/minute")
async def mark_batch_mailed(
    request: Request,
    batch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Mark a batch as mailed.

    This creates historical records for all notices in the batch.
    """
    service = PrintNoticeService(db)

    try:
        batch = await service.mark_batch_mailed(batch_id, mailed_by_id=staff_user.id)
        return PrintNoticeBatchResponse.model_validate(batch)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


