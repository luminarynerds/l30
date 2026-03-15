import logging
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.book_drop import *
from ....models.user import User
from ....models.catalog import CatalogItem
from ....models.inventory import ItemCopy
from ....schemas.book_drop import *
from ....services.book_drop_service import BookDropService
from ....services.batch_checkin_service import BatchCheckInService
from ....services.sip2_service import SIP2Service
from ..auth import get_current_user
from ..dependencies import require_staff, require_admin

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/sessions/{session_id}/results", response_model=list[CheckInResultResponse])
async def get_session_results(
    session_id: int,
    status_filter: Optional[CheckInResultStatus] = Query(None, alias="status"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get check-in results for a session."""
    service = BookDropService(db)
    results = await service.get_session_results(
        session_id=session_id,
        status_filter=status_filter,
        limit=limit,
        offset=offset
    )

    # Build response
    response = []
    for r in results:
        response.append(CheckInResultResponse(
            id=r.id,
            barcode=r.barcode,
            status=r.status,
            item_copy_id=r.item_copy_id,
            checkout_id=r.checkout_id,
            sort_destination=r.sort_destination,
            sort_bin=r.sort_bin,
            hold_id=r.hold_id,
            destination_branch=r.destination_branch,
            checked_in_at=r.checked_in_at,
            effective_checkin_time=r.effective_checkin_time,
            was_overdue=r.was_overdue,
            overdue_days=r.overdue_days,
            fine_amount=r.fine_amount or Decimal(0),
            fine_waived_by_backdate=r.fine_waived_by_backdate,
            condition_checked=r.condition_checked,
            condition_status=r.condition_status,
            exception_type=r.exception_type,
            exception_message=r.exception_message
        ))

    return response


