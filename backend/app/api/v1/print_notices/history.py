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

@router.get("/history", response_model=PrintNoticeHistoryListResponse)
async def get_notice_history(
    patron_id: Optional[int] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get notice history for a patron or all patrons."""
    service = PrintNoticeService(db)

    history = await service.get_notice_history(
        patron_id=patron_id,
        limit=limit,
        offset=offset,
    )

    # Get total count
    count_query = select(func.count(PrintNoticeHistory.id))
    if patron_id:
        count_query = count_query.where(PrintNoticeHistory.patron_id == patron_id)

    result = await db.execute(count_query)
    total = result.scalar() or 0

    return PrintNoticeHistoryListResponse(
        items=[PrintNoticeHistoryResponse.model_validate(h) for h in history],
        total=total,
        limit=limit,
        offset=offset,
    )


