import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....models.unified_compliance_audit import *
from ....models.user import User, UserRole
from ....services.unified_compliance_service import UnifiedComplianceService
from ..dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/staff-access")
async def query_staff_access_logs(
    staff_id: Optional[int] = Query(None),
    data_category: Optional[str] = Query(None),
    access_type: Optional[str] = Query(None),
    is_flagged: Optional[bool] = Query(None),
    target_patron_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Query staff data access logs."""
    query = select(StaffAccessLog).where(
        StaffAccessLog.organization_id == (current_user.home_library_system_id or 1)
    )

    if staff_id:
        query = query.where(StaffAccessLog.staff_id == staff_id)
    if data_category:
        query = query.where(StaffAccessLog.data_category == data_category)
    if access_type:
        query = query.where(StaffAccessLog.access_type == access_type)
    if is_flagged is not None:
        query = query.where(StaffAccessLog.is_flagged == is_flagged)
    if target_patron_id:
        query = query.where(StaffAccessLog.target_patron_id == target_patron_id)
    if start_date:
        start_dt = datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        query = query.where(StaffAccessLog.accessed_at >= start_dt)
    if end_date:
        end_dt = datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        query = query.where(StaffAccessLog.accessed_at <= end_dt)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(desc(StaffAccessLog.accessed_at))
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    logs = result.scalars().all()

    items = [
        {
            "id": l.id,
            "staff_id": l.staff_id,
            "staff_role": l.staff_role,
            "access_type": l.access_type.value if l.access_type else None,
            "data_category": l.data_category.value if l.data_category else None,
            "resource_type": l.resource_type,
            "resource_id": l.resource_id,
            "resource_description": l.resource_description,
            "target_patron_id": l.target_patron_id,
            "target_is_minor": l.target_is_minor,
            "justification": l.justification,
            "records_accessed_count": l.records_accessed_count,
            "ip_address": l.ip_address,
            "is_after_hours": l.is_after_hours,
            "is_bulk_access": l.is_bulk_access,
            "is_flagged": l.is_flagged,
            "flag_reason": l.flag_reason,
            "accessed_at": l.accessed_at.isoformat() if l.accessed_at else None,
        }
        for l in logs
    ]

    return {
        "status": "success",
        "data": {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.get("/staff-access/summary")
async def get_staff_access_summary(
    staff_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get aggregated staff access summary for compliance review."""
    summary = await UnifiedComplianceService.get_staff_access_summary(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        staff_id=staff_id,
        start_date=start_date,
        end_date=end_date,
    )
    return {"status": "success", "data": summary}


