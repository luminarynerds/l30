"""
Law Enforcement Request API Endpoints.

SECURITY NOTICE: These endpoints are STRICTLY restricted to users with
DIRECTOR or LEGAL roles. Access attempts by other roles will be logged
and rejected.

This module handles:
- Law enforcement request tracking and management
- Legal review workflow
- Patron data export for compliance
- Immutable audit logging
- Transparency reporting
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.law_enforcement_request import (
    ChecklistItemType,
    LegalReviewStatus,
    RequestType,
    WorkflowStatus,
)
from ....models.user import User, UserRole
from ....schemas.law_enforcement_request import (
    AddNoteRequest,
    AuditLogResponse,
    ChecklistItemResponse,
    ChecklistItemUpdate,
    LawEnforcementRequestCreate,
    LawEnforcementRequestListItem,
    LawEnforcementRequestListResponse,
    LawEnforcementRequestResponse,
    LawEnforcementRequestUpdate,
    LawEnforcementStatsResponse,
    LegalReviewUpdate,
    PatronDataExportRequest,
    PatronDataExportResponse,
    PatronNotificationRecord,
    PatronSummary,
    RenderedTemplate,
    ResponseTemplateCreate,
    ResponseTemplateResponse,
    ResponseTemplateUpdate,
    ResponseUpdate,
    TransparencyReport,
    TransparencyReportRequest,
    WorkflowStatusUpdate,
)
from ....core.authorization import has_permission
from ....services.law_enforcement_service import LawEnforcementService
from ..auth import get_current_user

logger = logging.getLogger(__name__)


router = APIRouter()



@router.get(
    "/stats",
    response_model=LawEnforcementStatsResponse,
    summary="Get law enforcement request statistics",
    description="Get summary statistics for law enforcement requests.",
)
async def get_statistics(
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Get overall statistics for law enforcement requests."""
    from sqlalchemy import func

    from ...models.law_enforcement_request import LawEnforcementRequest

    # Total requests
    total_result = await db.execute(
        select(func.count(LawEnforcementRequest.id))
    )
    total = total_result.scalar() or 0

    # Pending review
    pending_result = await db.execute(
        select(func.count(LawEnforcementRequest.id)).where(
            LawEnforcementRequest.legal_review_status == LegalReviewStatus.PENDING_REVIEW
        )
    )
    pending = pending_result.scalar() or 0

    # In progress
    in_progress_result = await db.execute(
        select(func.count(LawEnforcementRequest.id)).where(
            LawEnforcementRequest.workflow_status.in_([
                WorkflowStatus.VALIDATING,
                WorkflowStatus.LEGAL_REVIEW,
                WorkflowStatus.PATRON_NOTIFICATION,
                WorkflowStatus.PREPARING_RESPONSE,
            ])
        )
    )
    in_progress = in_progress_result.scalar() or 0

    # Completed
    completed_result = await db.execute(
        select(func.count(LawEnforcementRequest.id)).where(
            LawEnforcementRequest.workflow_status.in_([
                WorkflowStatus.COMPLETED,
                WorkflowStatus.RESPONSE_SENT,
            ])
        )
    )
    completed = completed_result.scalar() or 0

    # This year
    from datetime import datetime

    current_year = datetime.now().year
    this_year_result = await db.execute(
        select(func.count(LawEnforcementRequest.id)).where(
            func.extract("year", LawEnforcementRequest.date_received) == current_year
        )
    )
    this_year = this_year_result.scalar() or 0

    return LawEnforcementStatsResponse(
        total_requests=total,
        pending_review=pending,
        in_progress=in_progress,
        completed=completed,
        this_year=this_year,
    )
