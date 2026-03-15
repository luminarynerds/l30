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

@router.get("/statistics", response_model=list[CheckInStatisticResponse])
async def get_statistics(
    start_date: date = Query(...),
    end_date: date = Query(...),
    branch_location: Optional[str] = Query(None),
    book_drop_id: Optional[int] = Query(None),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get check-in statistics for a date range."""
    service = BookDropService(db)
    stats = await service.get_statistics(
        start_date=start_date,
        end_date=end_date,
        branch_location=branch_location,
        book_drop_id=book_drop_id
    )
    return stats


@router.get("/statistics/summary", response_model=StatisticsSummary)
async def get_statistics_summary(
    start_date: date = Query(...),
    end_date: date = Query(...),
    branch_location: Optional[str] = Query(None),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get summary statistics for a date range."""
    service = BookDropService(db)
    summary = await service.get_statistics_summary(
        start_date=start_date,
        end_date=end_date,
        branch_location=branch_location
    )

    return StatisticsSummary(
        period_start=summary["period_start"],
        period_end=summary["period_end"],
        branch_location=summary.get("branch_location"),
        total_checkins=summary["total_checkins"],
        avg_daily_checkins=summary.get("avg_daily_checkins", 0),
        peak_hour=summary.get("peak_hour", 0),
        peak_day_of_week=summary.get("peak_day_of_week", 0),
        holds_trapped_total=summary.get("holds_trapped_total", 0),
        transits_total=summary.get("transits_total", 0),
        exceptions_total=summary.get("exceptions_total", 0),
        total_fines=Decimal(str(summary.get("total_fines", 0))),
        total_fines_waived=Decimal(str(summary.get("total_fines_waived", 0))),
        staff_checkins_pct=summary.get("staff_checkins_pct", 0),
        book_drop_checkins_pct=summary.get("book_drop_checkins_pct", 0),
        self_service_checkins_pct=summary.get("self_service_checkins_pct", 0)
    )


