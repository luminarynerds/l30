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


# Permission code for law enforcement access
LAW_ENFORCEMENT_PERMISSION = "law_enforcement_access"

# Roles that ALWAYS have access (regardless of permission assignment)
AUTHORIZED_ROLES = {
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.DIRECTOR,
    UserRole.LEGAL,
}


async def require_law_enforcement_access(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Dependency that verifies the user has authorization to access
    law enforcement request data.

    SECURITY: This is a critical access control point. Access is granted if:
    1. User has one of the AUTHORIZED_ROLES (SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL), OR
    2. User has the 'law_enforcement_access' permission explicitly assigned

    All access attempts are logged for security audit purposes.
    """
    # Log access attempt
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")

    # Check role-based access first
    has_role_access = current_user.role in AUTHORIZED_ROLES

    # Check permission-based access if role doesn't grant access
    has_permission_access = False
    if not has_role_access:
        has_permission_access = await has_permission(
            current_user, LAW_ENFORCEMENT_PERMISSION, db
        )

    if not has_role_access and not has_permission_access:
        # Log unauthorized access attempt
        logger.warning(
            "Unauthorized law enforcement data access attempt",
            extra={
                "user_id": current_user.id,
                "user_role": current_user.role.value,
                "ip_address": client_ip,
                "user_agent": user_agent,
                "endpoint": str(request.url),
            },
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to law enforcement request data is restricted to authorized personnel only",
        )

    access_method = "role" if has_role_access else "permission"
    logger.info(
        "Law enforcement data access granted",
        extra={
            "user_id": current_user.id,
            "user_role": current_user.role.value,
            "access_method": access_method,
            "ip_address": client_ip,
        },
    )

    return current_user


def get_request_metadata(request: Request) -> tuple[Optional[str], Optional[str]]:
    """Extract IP address and user agent from request for audit logging."""
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    return ip_address, user_agent


