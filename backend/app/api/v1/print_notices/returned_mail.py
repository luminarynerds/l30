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

@router.get("/notices/{notice_id}/returned", response_model=PrintNoticeResponse)
@limiter.limit("30/minute")
@router.post("/notices/{notice_id}/returned", response_model=PrintNoticeResponse)
@limiter.limit("30/minute")
async def mark_notice_returned(
    request: Request,
    notice_id: int,
    return_data: ReturnedMailRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Mark a notice as returned mail.

    Optionally updates the patron's address status to indicate bad address.
    """
    service = PrintNoticeService(db)

    try:
        notice = await service.mark_notice_returned(
            notice_id,
            return_reason=return_data.return_reason,
            update_patron_address=return_data.update_patron_address,
        )
        return PrintNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/notices/bulk-returned")
@limiter.limit("10/minute")
@router.post("/notices/bulk-returned")
@limiter.limit("10/minute")
async def mark_notices_bulk_returned(
    request: Request,
    return_data: ReturnedMailBulkRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark multiple notices as returned mail."""
    service = PrintNoticeService(db)

    processed = 0
    failed = []

    for notice_id in return_data.notice_ids:
        try:
            await service.mark_notice_returned(
                notice_id,
                return_reason=return_data.return_reason,
                update_patron_address=return_data.update_patron_addresses,
            )
            processed += 1
        except Exception as e:
            failed.append({"notice_id": notice_id, "error": str(e)})

    return {
        "processed_count": processed,
        "failed_count": len(failed),
        "failed": failed,
    }


