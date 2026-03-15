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
    "/requests/{request_id}/export-patron-data",
    response_model=PatronDataExportResponse,
    summary="Export patron data for compliance",
    description="Export patron data as required by the law enforcement request.",
)
async def export_patron_data(
    request: Request,
    request_id: int,
    data: PatronDataExportRequest,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Export patron data for a law enforcement request."""
    ip_address, user_agent = get_request_metadata(request)

    # Ensure request_id in path matches body
    if data.request_id != request_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Request ID in path must match request ID in body",
        )

    service = LawEnforcementService(db)

    try:
        export = await service.export_patron_data(
            export_request=data,
            exported_by=current_user,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    return export


