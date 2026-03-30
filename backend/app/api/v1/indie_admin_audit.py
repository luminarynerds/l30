"""
Indie Admin Audit Log API

View audit trail for indie platform admin actions.
"""

import logging
from typing import Optional, List
from datetime import datetime, date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from ...core.database import get_db
from ...models.user import User
from .auth import get_current_user
from ._core.indie_auth import check_indie_admin
from .indie.error_codes import PAGE_DEFAULT, PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/audit", tags=["indie-admin-audit"])


class AuditLogEntry(BaseModel):
    id: int
    admin_username: str
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    details: Optional[dict] = None
    created_at: datetime


class AuditLogResponse(BaseModel):
    logs: List[AuditLogEntry]
    total: int
    page: int
    page_size: int



@router.get("", response_model=AuditLogResponse)
async def list_audit_logs(
    page: int = Query(PAGE_DEFAULT, ge=1),
    page_size: int = Query(PAGE_SIZE_DEFAULT, ge=1, le=PAGE_SIZE_MAX),
    action: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    where = "WHERE al.action::text LIKE 'INDIE_%'"
    params: dict = {}
    if action:
        where += " AND al.action::text = :action"
        params["action"] = action
    if start_date:
        where += " AND al.created_at >= :start_date"
        params["start_date"] = start_date
    if end_date:
        where += " AND al.created_at < :end_date + interval '1 day'"
        params["end_date"] = end_date

    count_result = await db.execute(text(f"SELECT COUNT(*) FROM audit_logs al {where}"), params)
    total = count_result.scalar() or 0

    offset = (page - 1) * page_size
    result = await db.execute(text(f"""
        SELECT al.id, COALESCE(u.username, u.email, 'Unknown') as admin_username,
               al.action::text, al.details->>'entity_type' as entity_type, (NULLIF(al.details->>'entity_id', ''))::int as entity_id, al.details, al.created_at
        FROM audit_logs al
        LEFT JOIN users u ON al.admin_id = u.id
        {where}
        ORDER BY al.created_at DESC
        OFFSET :offset LIMIT :limit
    """), {**params, "offset": offset, "limit": page_size})
    rows = result.fetchall()

    logs = [
        AuditLogEntry(
            id=r[0], admin_username=r[1], action=r[2],
            entity_type=r[3] or "", entity_id=r[4],
            details=r[5], created_at=r[6],
        )
        for r in rows
    ]

    return AuditLogResponse(logs=logs, total=total, page=page, page_size=page_size)
