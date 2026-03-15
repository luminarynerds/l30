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
    "/templates",
    response_model=list[ResponseTemplateResponse],
    summary="List response templates",
    description="List all response templates.",
)
async def list_templates(
    template_type: Optional[str] = None,
    active_only: bool = True,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """List response templates."""
    service = LawEnforcementService(db)
    templates = await service.get_templates(
        template_type=template_type,
        active_only=active_only,
    )

    return [
        ResponseTemplateResponse(
            id=t.id,
            name=t.name,
            description=t.description,
            template_type=t.template_type,
            applicable_request_types=t.applicable_request_types,
            subject_template=t.subject_template,
            body_template=t.body_template,
            is_active=t.is_active,
            created_at=t.created_at,
            updated_at=t.updated_at,
        )
        for t in templates
    ]


@router.post(
    "/templates",
    response_model=ResponseTemplateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create response template",
    description="Create a new response template.",
)
async def create_template(
    data: ResponseTemplateCreate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Create a response template."""
    service = LawEnforcementService(db)
    template = await service.create_template(
        name=data.name,
        description=data.description,
        template_type=data.template_type,
        body_template=data.body_template,
        subject_template=data.subject_template,
        applicable_request_types=data.applicable_request_types,
        created_by=current_user,
    )

    return ResponseTemplateResponse(
        id=template.id,
        name=template.name,
        description=template.description,
        template_type=template.template_type,
        applicable_request_types=template.applicable_request_types,
        subject_template=template.subject_template,
        body_template=template.body_template,
        is_active=template.is_active,
        created_at=template.created_at,
        updated_at=template.updated_at,
    )


@router.get(
    "/templates/{template_id}/render/{request_id}",
    response_model=RenderedTemplate,
    summary="Render template for request",
    description="Render a template with data from a specific request.",
)
async def render_template(
    template_id: int,
    request_id: int,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Render a template with request data."""
    service = LawEnforcementService(db)

    try:
        rendered = await service.render_template(template_id, request_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )

    return RenderedTemplate(
        subject=rendered["subject"],
        body=rendered["body"],
    )


