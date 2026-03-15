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
    "/requests/{request_id}/response",
    response_model=LawEnforcementRequestResponse,
    summary="Record response sent",
    description="Record that a response was sent to the requesting agency.",
)
async def record_response(
    request: Request,
    request_id: int,
    data: ResponseUpdate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Record the response sent to law enforcement."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.record_response(
        request_id=request_id,
        data=data,
        responded_by=current_user,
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


@router.post(
    "/requests/{request_id}/patron-notification",
    response_model=LawEnforcementRequestResponse,
    summary="Record patron notification",
    description="Record that the affected patron was notified (if legally permitted).",
)
async def record_patron_notification(
    request: Request,
    request_id: int,
    data: PatronNotificationRecord,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Record patron notification."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)

    try:
        le_request = await service.record_patron_notification(
            request_id=request_id,
            notification_method=data.notification_method,
            notified_by=current_user,
            notes=data.notification_notes,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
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


