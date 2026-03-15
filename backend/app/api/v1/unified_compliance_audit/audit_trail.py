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

@router.get("/audit-trail")
async def query_audit_trail(
    actor_id: Optional[int] = Query(None),
    resource_type: Optional[str] = Query(None),
    resource_id: Optional[str] = Query(None),
    action_category: Optional[str] = Query(None),
    data_category: Optional[str] = Query(None),
    involves_minor: Optional[bool] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Query the immutable audit trail.

    Supports filtering by actor, resource, category, date range, etc.
    Provides who accessed what, when, and why.
    """
    query = select(ImmutableAuditEntry).where(
        ImmutableAuditEntry.organization_id == (current_user.home_library_system_id or 1)
    )

    if actor_id:
        query = query.where(ImmutableAuditEntry.actor_id == actor_id)
    if resource_type:
        query = query.where(ImmutableAuditEntry.resource_type == resource_type)
    if resource_id:
        query = query.where(ImmutableAuditEntry.resource_id == resource_id)
    if action_category:
        query = query.where(ImmutableAuditEntry.action_category == action_category)
    if data_category:
        query = query.where(ImmutableAuditEntry.data_category == data_category)
    if involves_minor is not None:
        query = query.where(ImmutableAuditEntry.involves_minor == involves_minor)

    if start_date:
        start_dt = datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        query = query.where(ImmutableAuditEntry.created_at >= start_dt)
    if end_date:
        end_dt = datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        query = query.where(ImmutableAuditEntry.created_at <= end_dt)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(desc(ImmutableAuditEntry.created_at))
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    entries = result.scalars().all()

    items = [
        {
            "id": e.id,
            "sequence_number": e.sequence_number,
            "entry_hash": e.entry_hash[:16] + "...",
            "actor_id": e.actor_id,
            "actor_role": e.actor_role,
            "actor_email": e.actor_email,
            "action": e.action,
            "action_category": e.action_category,
            "resource_type": e.resource_type,
            "resource_id": e.resource_id,
            "resource_description": e.resource_description,
            "justification": e.justification,
            "data_category": e.data_category.value if e.data_category else None,
            "involves_minor": e.involves_minor,
            "involves_pii": e.involves_pii,
            "ip_address": e.ip_address,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in entries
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


@router.get("/audit-trail/verify-integrity")
async def verify_audit_integrity(
    start_sequence: int = Query(1, ge=1),
    end_sequence: Optional[int] = Query(None),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Verify the integrity of the tamper-evident audit chain.

    Returns whether the hash chain is intact or has been tampered with.
    """
    result = await UnifiedComplianceService.verify_audit_chain_integrity(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        start_sequence=start_sequence,
        end_sequence=end_sequence,
    )
    return {"status": "success", "data": result}


