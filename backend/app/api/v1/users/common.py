import csv
import io
from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy import and_, extract, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.security import *
from ....models.audit_log import AuditAction, AuditLog
from ....models.user import User, UserRole
from ....schemas.user import UserResponse, UserListResponse
from ..auth import get_current_user
from ..dependencies import require_admin



# =============================================================================
# Pydantic Schemas
# =============================================================================


class UserCreateAdmin(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    role: UserRole
    phone: str | None = None
    address: str | None = None
    is_active: bool = True


class UserUpdateAdmin(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    address: str | None = None
    role: UserRole | None = None
    is_active: bool | None = None


class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    limit: int


class BulkUserIds(BaseModel):
    user_ids: List[int]

    @field_validator("user_ids")
    @classmethod
    def validate_user_ids(cls, v: List[int]) -> List[int]:
        if not v:
            raise ValueError("user_ids cannot be empty")
        if len(v) > 100:
            raise ValueError("Cannot process more than 100 users at once")
        return v


class BulkActionResponse(BaseModel):
    success: bool
    processed: int
    skipped: int
    message: str


class UserStatsResponse(BaseModel):
    """User statistics for admin dashboard"""
    total_users: int
    active_users: int
    new_this_month: int
    locked_accounts: int


class PasswordResetResponse(BaseModel):
    """Response for admin-initiated password reset"""
    message: str
    reset_link: str


# =============================================================================
# Audit Log Schemas
# =============================================================================


class AuditLogUserResponse(BaseModel):
    """Minimal user info for audit log responses"""
    id: int
    email: str
    first_name: str | None = None
    last_name: str | None = None

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    """Response model for a single audit log entry"""
    id: int
    admin_id: int | None
    target_user_id: int | None
    action: str
    details: dict | None
    ip_address: str | None
    created_at: datetime
    admin: AuditLogUserResponse | None = None
    target_user: AuditLogUserResponse | None = None

    class Config:
        from_attributes = True


class AuditLogListResponse(BaseModel):
    """Paginated response for audit logs"""
    logs: List[AuditLogResponse]
    total: int
    page: int
    limit: int


# =============================================================================
# Helper Functions
# =============================================================================


def get_client_ip(request: Request) -> str | None:
    """Extract client IP address from request, handling proxies."""
    # Check for X-Forwarded-For header (common with proxies/load balancers)
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        # Take the first IP in the chain (original client)
        return forwarded_for.split(",")[0].strip()

    # Check for X-Real-IP header (nginx)
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip

    # Fall back to direct client IP
    if request.client:
        return request.client.host

    return None


async def create_audit_log(
    db: AsyncSession,
    admin_id: int,
    action: AuditAction,
    target_user_id: int | None = None,
    details: dict | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> AuditLog:
    """Create an audit log entry."""
    audit_log = AuditLog(
        admin_id=admin_id,
        target_user_id=target_user_id,
        action=action,
        details=details,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(audit_log)
    # Don't commit here - let the caller handle the transaction
    return audit_log


def get_changed_fields(old_values: dict, new_values: dict) -> dict:
    """Compare old and new values and return only the changed fields."""
    changes = {}
    for key, new_value in new_values.items():
        old_value = old_values.get(key)
        if old_value != new_value:
            changes[key] = {"old": old_value, "new": new_value}
    return changes


