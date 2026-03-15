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
    "/requests/{request_id}/workflow-status",
    response_model=LawEnforcementRequestResponse,
    summary="Update workflow status",
    description="Update the workflow status of a request.",
)
async def update_workflow_status(
    request: Request,
    request_id: int,
    data: WorkflowStatusUpdate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Update the workflow status."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.update_workflow_status(
        request_id=request_id,
        data=data,
        updated_by=current_user,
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


@router.get(
    "/requests/{request_id}/checklist",
    response_model=list[ChecklistItemResponse],
    summary="Get workflow checklist",
    description="Get the workflow checklist for a request.",
)
async def get_checklist(
    request_id: int,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Get the workflow checklist for a request."""
    service = LawEnforcementService(db)
    items = await service.get_checklist(request_id)

    return [
        ChecklistItemResponse(
            id=item.id,
            item_type=item.item_type,
            item_description=item.item_description,
            is_completed=item.is_completed,
            is_required=item.is_required,
            is_applicable=item.is_applicable,
            completed_by_id=item.completed_by_id,
            completed_by_name=(
                f"{item.completed_by.first_name} {item.completed_by.last_name}"
                if item.completed_by
                else None
            ),
            completed_at=item.completed_at,
            completion_notes=item.completion_notes,
            sort_order=item.sort_order,
        )
        for item in items
    ]


@router.patch(
    "/requests/{request_id}/checklist/{item_type}",
    response_model=ChecklistItemResponse,
    summary="Update checklist item",
    description="Update a specific checklist item.",
)
async def update_checklist_item(
    request: Request,
    request_id: int,
    item_type: ChecklistItemType,
    data: ChecklistItemUpdate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Update a checklist item."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)

    if data.is_completed is not None:
        item = await service.update_checklist_item(
            request_id=request_id,
            item_type=item_type,
            is_completed=data.is_completed,
            updated_by=current_user,
            completion_notes=data.completion_notes,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    else:
        # Just get the item if no update
        items = await service.get_checklist(request_id)
        item = next((i for i in items if i.item_type == item_type), None)

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Checklist item not found",
        )

    return ChecklistItemResponse(
        id=item.id,
        item_type=item.item_type,
        item_description=item.item_description,
        is_completed=item.is_completed,
        is_required=item.is_required,
        is_applicable=item.is_applicable,
        completed_by_id=item.completed_by_id,
        completed_by_name=(
            f"{item.completed_by.first_name} {item.completed_by.last_name}"
            if item.completed_by
            else None
        ),
        completed_at=item.completed_at,
        completion_notes=item.completion_notes,
        sort_order=item.sort_order,
    )


