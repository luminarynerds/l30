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

@router.get("/notices/overdue", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/notices/overdue", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_overdue_notice(
    request: Request,
    notice_data: PrintNoticeOverdueCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create an overdue notice for a patron."""
    service = PrintNoticeService(db)

    try:
        notice = await service.queue_overdue_notice(
            patron_id=notice_data.patron_id,
            checkout_ids=notice_data.checkout_ids,
            created_by_id=staff_user.id,
        )
        return PrintNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/notices/fine", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/notices/fine", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_fine_notice(
    request: Request,
    notice_data: PrintNoticeFineCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a fine notice for a patron."""
    service = PrintNoticeService(db)

    try:
        notice = await service.queue_fine_notice(
            patron_id=notice_data.patron_id,
            fine_ids=notice_data.fine_ids,
            created_by_id=staff_user.id,
        )
        return PrintNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/notices/hold-ready", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/notices/hold-ready", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_hold_ready_notice(
    request: Request,
    notice_data: PrintNoticeHoldReadyCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a hold ready notice for a patron."""
    service = PrintNoticeService(db)

    try:
        notice = await service.queue_hold_ready_notice(
            patron_id=notice_data.patron_id,
            hold_id=notice_data.hold_id,
            created_by_id=staff_user.id,
        )
        return PrintNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/notices/account-expiring", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/notices/account-expiring", response_model=PrintNoticeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_account_expiring_notice(
    request: Request,
    notice_data: PrintNoticeAccountExpiringCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create an account expiring notice for a patron."""
    service = PrintNoticeService(db)

    try:
        notice = await service.queue_account_expiring_notice(
            patron_id=notice_data.patron_id,
            expiration_date=notice_data.expiration_date,
            created_by_id=staff_user.id,
        )
        return PrintNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/notices", response_model=PrintNoticeListResponse)
async def list_notices(
    patron_id: Optional[int] = Query(None),
    status: Optional[PrintNoticeStatus] = Query(None),
    notice_type: Optional[PrintNoticeType] = Query(None),
    batch_id: Optional[int] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List print notices with optional filtering."""
    service = PrintNoticeService(db)

    notices = await service.list_notices(
        patron_id=patron_id,
        status=status,
        notice_type=notice_type,
        batch_id=batch_id,
        limit=limit,
        offset=offset,
    )

    # Get total count
    count_query = select(func.count(PrintNotice.id))
    if patron_id:
        count_query = count_query.where(PrintNotice.patron_id == patron_id)
    if status:
        count_query = count_query.where(PrintNotice.status == status)
    if notice_type:
        count_query = count_query.where(PrintNotice.notice_type == notice_type)
    if batch_id:
        count_query = count_query.where(PrintNotice.batch_id == batch_id)

    result = await db.execute(count_query)
    total = result.scalar() or 0

    return PrintNoticeListResponse(
        items=[PrintNoticeResponse.model_validate(n) for n in notices],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/notices/{notice_id}", response_model=PrintNoticeResponse)
async def get_notice(
    notice_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific print notice."""
    service = PrintNoticeService(db)
    notice = await service.get_notice(notice_id)

    if not notice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")

    return PrintNoticeResponse.model_validate(notice)


@router.get("/notices/{notice_id}/pdf")
async def get_notice_pdf(
    notice_id: int,
    request: Request,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Download the PDF for a specific notice.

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
    notice = await service.get_notice(notice_id)

    if not notice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")

    if not notice.pdf_file_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="PDF not yet generated")

    # Return range-aware response with streaming support
    return await create_range_response(
        request=request,
        file_path=notice.pdf_file_path,
        media_type="application/pdf",
        filename=f"notice_{notice_id}.pdf",
        include_etag=True
    )


