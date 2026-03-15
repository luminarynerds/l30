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

@router.get("/violations")
async def list_violations(
    severity: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    requirement_id: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List compliance violations with filtering."""
    query = select(ComplianceViolation).where(
        ComplianceViolation.organization_id == (current_user.home_library_system_id or 1)
    )
    if severity:
        query = query.where(ComplianceViolation.severity == severity)
    if status_filter:
        query = query.where(ComplianceViolation.status == status_filter)
    if requirement_id:
        query = query.where(ComplianceViolation.requirement_id == requirement_id)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(desc(ComplianceViolation.detected_at))
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    violations = result.scalars().all()

    items = [
        {
            "id": v.id,
            "requirement_id": v.requirement_id,
            "title": v.title,
            "description": v.description,
            "severity": v.severity.value,
            "status": v.status.value,
            "detected_at": v.detected_at.isoformat() if v.detected_at else None,
            "detected_by": v.detected_by,
            "scan_id": v.scan_id,
            "affected_records_count": v.affected_records_count,
            "involves_minors": v.involves_minors,
            "assigned_to_id": v.assigned_to_id,
            "remediation_plan": v.remediation_plan,
            "remediation_deadline": v.remediation_deadline.isoformat() if v.remediation_deadline else None,
            "root_cause": v.root_cause,
            "risk_score": v.risk_score,
        }
        for v in violations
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


@router.put("/violations/{violation_id}")
async def update_violation(
    violation_id: int,
    data: ViolationUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a compliance violation (status, remediation plan, etc.)."""
    result = await db.execute(
        select(ComplianceViolation).where(
            and_(
                ComplianceViolation.id == violation_id,
                ComplianceViolation.organization_id == (current_user.home_library_system_id or 1),
            )
        )
    )
    violation = result.scalar_one_or_none()
    if not violation:
        raise HTTPException(status_code=404, detail="Violation not found")

    old_status = violation.status.value
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        if key == "status" and value:
            value = ViolationStatus(value)
            if value == ViolationStatus.resolved:
                violation.remediated_at = datetime.now(timezone.utc)
        if hasattr(violation, key):
            setattr(violation, key, value)

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="violation_updated",
        action_category="violation_management",
        resource_type="compliance_violation",
        resource_id=str(violation_id),
        old_value={"status": old_status},
        new_value=update_data,
    )

    await db.commit()
    return {"status": "success", "message": "Violation updated"}


