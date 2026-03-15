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

@router.get("/patrons-requiring-print")
async def get_patrons_requiring_print_notices(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a list of patrons who require print notices.

    These are patrons with notice_preference set to 'print' or
    who have no email address.
    """
    service = PrintNoticeService(db)
    patrons = await service.get_patrons_needing_print_notices()

    return {
        "patrons": [
            {
                "id": p.id,
                "name": p.full_name,
                "library_card": p.library_card,
                "notice_preference": p.notice_preference.value,
                "address_status": p.address_status.value,
                "has_valid_address": bool(
                    p.address_line1 and p.city and p.state and p.zip_code
                ),
            }
            for p in patrons
        ],
        "total": len(patrons),
    }


# =============================================================================
# Dashboard Statistics
# =============================================================================

@router.get("/dashboard-stats")
async def get_print_notice_dashboard_stats(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get dashboard statistics for print notices."""
    # Pending notices count
    pending_result = await db.execute(
        select(func.count(PrintNotice.id)).where(
            PrintNotice.status == PrintNoticeStatus.PENDING
        )
    )
    pending_count = pending_result.scalar() or 0

    # Open batches count
    open_batches_result = await db.execute(
        select(func.count(PrintNoticeBatch.id)).where(
            PrintNoticeBatch.status == PrintNoticeBatchStatus.OPEN
        )
    )
    open_batches = open_batches_result.scalar() or 0

    # Notices ready for mailing (printed but not mailed)
    ready_to_mail_result = await db.execute(
        select(func.count(PrintNotice.id)).where(
            PrintNotice.status == PrintNoticeStatus.PRINTED
        )
    )
    ready_to_mail = ready_to_mail_result.scalar() or 0

    # Returned mail this month
    from datetime import timedelta
    month_ago = datetime.now(timezone.utc) - timedelta(days=30)
    returned_result = await db.execute(
        select(func.count(PrintNotice.id)).where(
            PrintNotice.status == PrintNoticeStatus.RETURNED,
            PrintNotice.returned_at >= month_ago,
        )
    )
    returned_this_month = returned_result.scalar() or 0

    # Total cost this month
    cost_result = await db.execute(
        select(func.sum(PrintNoticeHistory.total_cost)).where(
            PrintNoticeHistory.mailed_at >= month_ago
        )
    )
    total_cost_this_month = cost_result.scalar() or Decimal("0.00")

    # Patrons needing print notices
    print_patrons_result = await db.execute(
        select(func.count(User.id)).where(
            User.notice_preference == NoticePreference.PRINT,
            User.role == UserRole.PATRON,
        )
    )
    print_patrons = print_patrons_result.scalar() or 0

    return {
        "pending_notices": pending_count,
        "open_batches": open_batches,
        "ready_to_mail": ready_to_mail,
        "returned_this_month": returned_this_month,
        "total_cost_this_month": float(total_cost_this_month),
        "patrons_requiring_print": print_patrons,
    }
