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



@router.post(
    "/requests/{request_id}/legal-review",
    response_model=LawEnforcementRequestResponse,
    summary="Update legal review status",
    description="Update the legal review status of a request.",
)
async def update_legal_review(
    request: Request,
    request_id: int,
    data: LegalReviewUpdate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Update the legal review status."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.update_legal_review(
        request_id=request_id,
        data=data,
        reviewer=current_user,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    if not le_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Law enforcement request not found",
        )

    progress = await service.get_checklist_progress(le_request.id)

    return LawEnforcementRequestResponse(
        **{k: v for k, v in le_request.__dict__.items() if not k.startswith("_")},
        checklist_progress=progress,
    )


