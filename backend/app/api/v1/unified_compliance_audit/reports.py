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

@router.get("/reports")
async def list_reports(
    report_type: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List generated compliance reports."""
    query = select(ComplianceReport).where(
        ComplianceReport.organization_id == (current_user.home_library_system_id or 1)
    )
    if report_type:
        query = query.where(ComplianceReport.report_type == report_type)
    if status_filter:
        query = query.where(ComplianceReport.status == status_filter)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(desc(ComplianceReport.generated_at))
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    reports = result.scalars().all()

    items = [
        {
            "id": r.id,
            "report_type": r.report_type.value,
            "title": r.title,
            "period_start": r.period_start.isoformat(),
            "period_end": r.period_end.isoformat(),
            "status": r.status.value,
            "compliance_score": r.compliance_score,
            "total_requirements": r.total_requirements,
            "compliant_count": r.compliant_count,
            "non_compliant_count": r.non_compliant_count,
            "violations_count": r.violations_count,
            "incidents_count": r.incidents_count,
            "generated_at": r.generated_at.isoformat() if r.generated_at else None,
            "summary": r.summary,
        }
        for r in reports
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


@router.post("/reports/generate")
async def generate_report(
    data: ReportGenerateRequest,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a compliance report.

    Supported types: cipa_erate, board_executive, law_enforcement_transparency,
    staff_access_review, incident_summary, violation_summary, data_retention,
    coppa_annual, ferpa_audit, state_compliance, full_audit.
    """
    report = await UnifiedComplianceService.generate_report(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        report_type=ReportType(data.report_type),
        period_start=data.period_start,
        period_end=data.period_end,
        generated_by_id=current_user.id,
    )

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="report_generated",
        action_category="reporting",
        resource_type="compliance_report",
        resource_id=str(report.id),
        resource_description=report.title,
    )

    await db.commit()
    return {
        "status": "success",
        "data": {
            "id": report.id,
            "title": report.title,
            "compliance_score": report.compliance_score,
        },
        "message": "Report generated",
    }


@router.get("/reports/{report_id}")
async def get_report_detail(
    report_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get full report details including data."""
    result = await db.execute(
        select(ComplianceReport).where(
            and_(
                ComplianceReport.id == report_id,
                ComplianceReport.organization_id == (current_user.home_library_system_id or 1),
            )
        )
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    return {
        "status": "success",
        "data": {
            "id": report.id,
            "report_type": report.report_type.value,
            "title": report.title,
            "period_start": report.period_start.isoformat(),
            "period_end": report.period_end.isoformat(),
            "status": report.status.value,
            "report_data": report.report_data,
            "summary": report.summary,
            "recommendations": report.recommendations,
            "compliance_score": report.compliance_score,
            "total_requirements": report.total_requirements,
            "compliant_count": report.compliant_count,
            "non_compliant_count": report.non_compliant_count,
            "violations_count": report.violations_count,
            "incidents_count": report.incidents_count,
            "generated_at": report.generated_at.isoformat() if report.generated_at else None,
            "reviewed_at": report.reviewed_at.isoformat() if report.reviewed_at else None,
            "approved_at": report.approved_at.isoformat() if report.approved_at else None,
            "submitted_to": report.submitted_to,
            "submitted_at": report.submitted_at.isoformat() if report.submitted_at else None,
        },
    }
