"""
Indie Author Lending API Endpoints

Provides endpoints for:
- Ebook borrowing
- Active borrow management
- Returns and ratings
- Waitlist management
- File downloads (with HTTP 206 Partial Content support)
"""
import asyncio
import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import FileResponse, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from datetime import datetime, timedelta, timezone as tz

from ....services.watermark_service import WatermarkService
from ....utils.patron_hash import generate_patron_hash

from ....core.database import get_db
from ....models.user import User, UserRole
from ....models.indie_author import (
    IndieEbook, IndieEbookBorrow, IndieEbookWaitlist,
    EbookSubmissionStatus, EbookFormat, BorrowStatus
)
from ....schemas.indie_author import (
    BorrowRequest, BorrowResponse, ActiveBorrowResponse,
    ReturnRequest, WaitlistResponse, ReviewDeleteRequest, ReviewRestoreRequest
)
from ....services.indie_ebook_service import get_file_service, get_lending_service, MAX_INDIE_CONCURRENT_BORROWS
from ....utils.range_response import create_range_response
from ....utils.ebook_checkout_log import log_ebook_event
from ....models.reading_status import ReadingStatus, ShelfStatus
from ....services.reading_status_service import ReadingStatusService
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/lending", tags=["indie-lending"])


# ============================================================================
# Lending Endpoints
# ============================================================================

@router.get("/borrow", response_model=dict)
async def get_borrow_info(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get information about borrowing ebooks from the indie catalog."""
    return {
        "borrow_period_days": 21,
        "max_concurrent_borrows": MAX_INDIE_CONCURRENT_BORROWS,
        "requires_approval": False,
        "formats_supported": ["epub", "pdf", "mobi"],
        "lending_service": "IndieLibrary"
    }


@router.post("/borrow", response_model=BorrowResponse)
async def borrow_ebook(
    borrow_request: BorrowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Borrow an ebook from the indie catalog.

    Accepts either ``ebook_id`` (direct indie ebook PK) **or**
    ``catalog_item_id`` (the general-catalog PK linked to an indie ebook).
    At least one must be provided.
    """
    if not borrow_request.ebook_id and not borrow_request.catalog_item_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either ebook_id or catalog_item_id is required",
        )

    if borrow_request.ebook_id:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.id == borrow_request.ebook_id,
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            )
        )
    else:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.catalog_item_id == borrow_request.catalog_item_id,
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            )
        )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    lending_service = get_lending_service()

    # Capture values before borrow (service may leave session dirty on post-commit side effects)
    ebook_title = ebook.title
    author_pen_name = ebook.author.pen_name
    user_id = current_user.id

    try:
        borrow = await lending_service.borrow_ebook(ebook, user_id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        await log_ebook_event(db, user_id, "indie", "borrow", ebook_title, author_pen_name, source_ref_id=borrow.id)
    except Exception:
        logger.warning("Failed to log ebook borrow event for user %s", user_id)

    # Auto-add to reading shelf as "currently_reading" (only if shelf feature enabled)
    if ebook.catalog_item_id:
        try:
            from ...services.organization_features_service import OrganizationFeaturesService
            if await OrganizationFeaturesService.is_feature_enabled(db, "reading_shelf_enabled"):
                existing_status = await db.execute(
                    select(ReadingStatus.id).where(
                        ReadingStatus.user_id == current_user.id,
                        ReadingStatus.catalog_item_id == ebook.catalog_item_id,
                    )
                )
                if not existing_status.scalar_one_or_none():
                    _status, _milestone = await ReadingStatusService.set_status(
                        db, current_user.id, ebook.catalog_item_id, ShelfStatus.currently_reading
                    )
                    logger.info(
                        "Auto-added indie ebook borrow to reading shelf for user %s, catalog_item %s",
                        current_user.id, ebook.catalog_item_id,
                    )
        except Exception:
            logger.exception(
                "Failed to auto-add indie ebook borrow to reading shelf for user %s",
                current_user.id,
            )

    return BorrowResponse(
        id=borrow.id,
        ebook_id=ebook.id,
        ebook_title=ebook.title,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        access_token=borrow.access_token,
        download_url=f"/api/v1/indie/download/{borrow.access_token}",
        status=borrow.status
    )


@router.get("/borrows/active", response_model=list[ActiveBorrowResponse])
async def get_active_borrows(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's active ebook borrows."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.user_id == current_user.id,
            IndieEbookBorrow.status == BorrowStatus.ACTIVE
        )
        .order_by(IndieEbookBorrow.due_at.asc())
    )
    borrows = result.scalars().all()

    return [
        ActiveBorrowResponse(
            id=b.id,
            ebook_id=b.ebook.id,
            ebook_title=b.ebook.title,
            ebook_cover_url=b.ebook.cover_url,
            author_pen_name=b.ebook.author.pen_name,
            borrowed_at=b.borrowed_at,
            due_at=b.due_at,
            access_token=b.access_token,
            status=b.status,
            download_count=b.download_count,
            max_downloads=b.max_downloads
        )
        for b in borrows
    ]


@router.post("/borrows/{borrow_id}/return", response_model=ActiveBorrowResponse)
async def return_ebook(
    borrow_id: int,
    return_data: ReturnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Return a borrowed ebook."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.id == borrow_id,
            IndieEbookBorrow.user_id == current_user.id
        )
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail=error_detail("BORROW_NOT_FOUND"))

    lending_service = get_lending_service()

    try:
        borrow = await lending_service.return_ebook(borrow, return_data.rating, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    await log_ebook_event(db, current_user.id, "indie", "return", borrow.ebook.title, borrow.ebook.author.pen_name, source_ref_id=borrow.id)

    return ActiveBorrowResponse(
        id=borrow.id,
        ebook_id=borrow.ebook.id,
        ebook_title=borrow.ebook.title,
        ebook_cover_url=borrow.ebook.cover_url,
        author_pen_name=borrow.ebook.author.pen_name,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        access_token=borrow.access_token,
        status=borrow.status,
        download_count=borrow.download_count,
        max_downloads=borrow.max_downloads
    )


# ============================================================================
# Waitlist Endpoints
# ============================================================================

@router.post("/waitlist/{ebook_id}", response_model=WaitlistResponse)
async def join_waitlist(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Join waitlist for an ebook that's fully borrowed."""
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    # Check if already on waitlist
    existing = await db.execute(
        select(IndieEbookWaitlist).where(
            IndieEbookWaitlist.ebook_id == ebook_id,
            IndieEbookWaitlist.user_id == current_user.id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=error_detail("ALREADY_ON_WAITLIST"))

    lending_service = get_lending_service()
    entry = await lending_service.join_waitlist(ebook_id, current_user.id, db)

    # Estimate wait time based on average borrow duration
    estimated_days = entry.position * ebook.borrow_duration_days // ebook.total_copies

    return WaitlistResponse(
        ebook_id=ebook_id,
        ebook_title=ebook.title,
        position=entry.position,
        estimated_wait_days=estimated_days,
        created_at=entry.created_at
    )


# ============================================================================
# Download Endpoint
# ============================================================================

@router.get("/download/{access_token}")
async def download_ebook(
    access_token: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Download borrowed ebook file.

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
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook))
        .where(
            IndieEbookBorrow.access_token == access_token,
            IndieEbookBorrow.user_id == current_user.id,
        )
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail=error_detail("INVALID_ACCESS_TOKEN"))

    if not borrow.is_active():
        raise HTTPException(status_code=403, detail=error_detail("BORROW_EXPIRED"))

    if borrow.download_count >= borrow.max_downloads:
        raise HTTPException(status_code=403, detail=error_detail("DOWNLOAD_LIMIT_REACHED"))

    ebook = borrow.ebook
    if not ebook.file_path:
        raise HTTPException(status_code=404, detail=error_detail("FILE_NOT_FOUND"))

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)

    if not file_path:
        raise HTTPException(status_code=404, detail=error_detail("FILE_NOT_ON_SERVER"))

    # Determine content type
    content_types = {
        EbookFormat.PDF: "application/pdf",
        EbookFormat.EPUB: "application/epub+zip",
        EbookFormat.MOBI: "application/x-mobipocket-ebook",
        EbookFormat.AZW3: "application/vnd.amazon.ebook",
    }
    content_type = content_types.get(ebook.file_format, "application/octet-stream")
    safe_filename = f"{ebook.title.replace('/', '_')}.{ebook.file_format}"

    # Only increment download count on initial request (not range requests)
    range_header = request.headers.get("range")
    if not range_header:
        borrow.download_count += 1
        await log_ebook_event(db, current_user.id, "indie", "download", ebook.title, source_ref_id=borrow.id)

        # Apply social DRM watermark on first full download
        try:
            file_bytes = await asyncio.to_thread(lambda: file_path.read_bytes())

            watermark_svc = WatermarkService()
            watermarked_bytes, watermark_id = await watermark_svc.apply_and_record(
                file_bytes=file_bytes,
                file_format=str(ebook.file_format) if ebook.file_format else "epub",
                borrow_id=borrow.id,
                user_id=current_user.id,
                ebook_id=ebook.id,
                patron_hash=generate_patron_hash(current_user.id),
                db=db,
            )

            await db.commit()

            # Return watermarked file directly
            return Response(
                content=watermarked_bytes,
                media_type=content_type,
                headers={
                    "Content-Disposition": f'attachment; filename="{safe_filename}"',
                    "Content-Length": str(len(watermarked_bytes)),
                },
            )
        except Exception:
            logger.exception("Watermark failed for borrow %d, serving unwatermarked file", borrow.id)
            await db.commit()

    # Fallback: range requests or watermark failure — serve from disk
    return await create_range_response(
        request=request,
        file_path=str(file_path),
        media_type=content_type,
        filename=safe_filename,
        include_etag=True
    )


# ============================================================================
# Review Management Endpoints
# ============================================================================


@router.delete("/borrows/{borrow_id}/review", status_code=204)
async def delete_review(
    borrow_id: int,
    delete_data: ReviewDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a review from a borrow (author within 24h or staff always)."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail=error_detail("BORROW_NOT_FOUND"))

    # Check if review exists
    if not borrow.rating and not borrow.review_text:
        raise HTTPException(status_code=404, detail=error_detail("NO_REVIEW"))

    # Check authorization
    is_author = borrow.user_id == current_user.id
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]

    if is_author and borrow.review_submitted_at:
        # Author can only delete within 24 hours
        time_elapsed = datetime.now(tz.utc) - borrow.review_submitted_at
        if time_elapsed > timedelta(hours=24):
            raise HTTPException(
                status_code=403,
                detail=error_detail("REVIEW_DELETE_WINDOW_EXPIRED")
            )
    elif not is_staff:
        raise HTTPException(status_code=403, detail=error_detail("NOT_AUTHORIZED_DELETE_REVIEW"))

    # Soft delete the review
    borrow.is_review_deleted = True
    borrow.review_deleted_at = datetime.now(tz.utc)
    borrow.review_deleted_by_id = current_user.id
    borrow.deletion_reason = delete_data.reason if delete_data else None

    await db.commit()
    return None


@router.post("/borrows/{borrow_id}/review/restore", status_code=200)
async def restore_review(
    borrow_id: int,
    restore_data: ReviewRestoreRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Restore a deleted review (staff only)."""
    # Check staff permission
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))

    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail=error_detail("BORROW_NOT_FOUND"))

    if not borrow.is_review_deleted:
        raise HTTPException(status_code=400, detail=error_detail("REVIEW_NOT_DELETED"))

    # Restore the review
    borrow.is_review_deleted = False
    borrow.review_deleted_at = None
    borrow.review_deleted_by_id = None
    borrow.deletion_reason = None

    await db.commit()

    return {
        "message": "Review restored successfully",
        "borrow_id": borrow.id
    }



