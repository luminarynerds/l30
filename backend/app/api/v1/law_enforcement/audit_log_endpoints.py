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
    "/requests/{request_id}/audit-log",
    response_model=list[AuditLogResponse],
    summary="Get audit log",
    description="Get the immutable audit log for a request.",
)
async def get_audit_log(
    request_id: int,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Get the audit log for a request."""
    service = LawEnforcementService(db)
    logs = await service.get_audit_log(request_id, skip, limit)

    return [
        AuditLogResponse(
            id=log.id,
            action=log.action,
            performed_by_id=log.performed_by_id,
            performed_by_name=(
                f"{log.performed_by.first_name} {log.performed_by.last_name}"
                if log.performed_by
                else None
            ),
            details=log.details,
            ip_address=log.ip_address,
            created_at=log.created_at,
        )
        for log in logs
    ]


@router.post(
    "/requests/{request_id}/notes",
    response_model=AuditLogResponse,
    summary="Add note to request",
    description="Add a note to the request's audit log.",
)
async def add_note(
    request: Request,
    request_id: int,
    data: AddNoteRequest,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Add a note to a request."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    audit_log = await service.add_note(
        request_id=request_id,
        note=data.note,
        added_by=current_user,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    return AuditLogResponse(
        id=audit_log.id,
        action=audit_log.action,
        performed_by_id=audit_log.performed_by_id,
        performed_by_name=f"{current_user.first_name} {current_user.last_name}",
        details=audit_log.details,
        ip_address=audit_log.ip_address,
        created_at=audit_log.created_at,
    )


