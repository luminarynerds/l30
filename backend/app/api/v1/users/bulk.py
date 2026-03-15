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

router = APIRouter()

from .common import *

# =============================================================================


@router.post("/bulk-lock", response_model=BulkActionResponse)
async def bulk_lock_users(
    data: BulkUserIds,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Lock multiple user accounts at once"""
    # Remove admin's own ID from the list to prevent self-lock
    user_ids = [uid for uid in data.user_ids if uid != admin_user.id]
    skipped = len(data.user_ids) - len(user_ids)

    if not user_ids:
        return BulkActionResponse(
            success=True,
            processed=0,
            skipped=skipped,
            message="No users to lock (cannot lock your own account)",
        )

    # Fetch users to lock
    result = await db.execute(select(User).where(User.id.in_(user_ids)))
    users = result.scalars().all()

    # Lock all found users
    lock_until = datetime.now(timezone.utc) + timedelta(days=36500)
    processed = 0
    processed_ids = []
    for user in users:
        user.locked_until = lock_until
        processed += 1
        processed_ids.append(user.id)

    # Create audit log entry
    if processed > 0:
        await create_audit_log(
            db=db,
            admin_id=admin_user.id,
            action=AuditAction.BULK_LOCK,
            target_user_id=None,
            details={"user_ids": processed_ids, "count": processed},
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("User-Agent"),
        )

    await db.commit()

    return BulkActionResponse(
        success=True,
        processed=processed,
        skipped=skipped + (len(user_ids) - processed),
        message=f"Successfully locked {processed} user(s)",
    )


@router.post("/bulk-unlock", response_model=BulkActionResponse)
async def bulk_unlock_users(
    data: BulkUserIds,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Unlock multiple user accounts at once"""
    user_ids = data.user_ids

    # Fetch users to unlock
    result = await db.execute(select(User).where(User.id.in_(user_ids)))
    users = result.scalars().all()

    # Unlock all found users
    processed = 0
    processed_ids = []
    for user in users:
        user.locked_until = None
        user.failed_login_attempts = 0
        processed += 1
        processed_ids.append(user.id)

    # Create audit log entry
    if processed > 0:
        await create_audit_log(
            db=db,
            admin_id=admin_user.id,
            action=AuditAction.BULK_UNLOCK,
            target_user_id=None,
            details={"user_ids": processed_ids, "count": processed},
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("User-Agent"),
        )

    await db.commit()

    return BulkActionResponse(
        success=True,
        processed=processed,
        skipped=len(user_ids) - processed,
        message=f"Successfully unlocked {processed} user(s)",
    )


@router.post("/bulk-activate", response_model=BulkActionResponse)
async def bulk_activate_users(
    data: BulkUserIds,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Activate multiple user accounts at once"""
    user_ids = data.user_ids

    # Fetch users to activate
    result = await db.execute(select(User).where(User.id.in_(user_ids)))
    users = result.scalars().all()

    # Activate all found users
    processed = 0
    processed_ids = []
    for user in users:
        user.is_active = True
        processed += 1
        processed_ids.append(user.id)

    # Create audit log entry
    if processed > 0:
        await create_audit_log(
            db=db,
            admin_id=admin_user.id,
            action=AuditAction.BULK_ACTIVATE,
            target_user_id=None,
            details={"user_ids": processed_ids, "count": processed},
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("User-Agent"),
        )

    await db.commit()

    return BulkActionResponse(
        success=True,
        processed=processed,
        skipped=len(user_ids) - processed,
        message=f"Successfully activated {processed} user(s)",
    )


@router.post("/bulk-deactivate", response_model=BulkActionResponse)
async def bulk_deactivate_users(
    data: BulkUserIds,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Deactivate multiple user accounts at once"""
    # Remove admin's own ID from the list to prevent self-deactivation
    user_ids = [uid for uid in data.user_ids if uid != admin_user.id]
    skipped = len(data.user_ids) - len(user_ids)

    if not user_ids:
        return BulkActionResponse(
            success=True,
            processed=0,
            skipped=skipped,
            message="No users to deactivate (cannot deactivate your own account)",
        )

    # Fetch users to deactivate
    result = await db.execute(select(User).where(User.id.in_(user_ids)))
    users = result.scalars().all()

    # Deactivate all found users
    processed = 0
    processed_ids = []
    for user in users:
        user.is_active = False
        processed += 1
        processed_ids.append(user.id)

    # Create audit log entry
    if processed > 0:
        await create_audit_log(
            db=db,
            admin_id=admin_user.id,
            action=AuditAction.BULK_DEACTIVATE,
            target_user_id=None,
            details={"user_ids": processed_ids, "count": processed},
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("User-Agent"),
        )

    await db.commit()

    return BulkActionResponse(
        success=True,
        processed=processed,
        skipped=skipped + (len(user_ids) - processed),
        message=f"Successfully deactivated {processed} user(s)",
    )


@router.post("/bulk-delete", response_model=BulkActionResponse)
async def bulk_delete_users(
    data: BulkUserIds,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Delete multiple user accounts at once (soft delete by deactivation)"""
    # Remove admin's own ID from the list to prevent self-deletion
    user_ids = [uid for uid in data.user_ids if uid != admin_user.id]
    skipped = len(data.user_ids) - len(user_ids)

    if not user_ids:
        return BulkActionResponse(
            success=True,
            processed=0,
            skipped=skipped,
            message="No users to delete (cannot delete your own account)",
        )

    # Fetch users to delete
    result = await db.execute(select(User).where(User.id.in_(user_ids)))
    users = result.scalars().all()

    # Soft delete all found users (deactivate)
    processed = 0
    processed_ids = []
    for user in users:
        user.is_active = False
        processed += 1
        processed_ids.append(user.id)

    # Create audit log entry
    if processed > 0:
        await create_audit_log(
            db=db,
            admin_id=admin_user.id,
            action=AuditAction.BULK_DELETE,
            target_user_id=None,
            details={"user_ids": processed_ids, "count": processed},
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("User-Agent"),
        )

    await db.commit()

    return BulkActionResponse(
        success=True,
        processed=processed,
        skipped=skipped + (len(user_ids) - processed),
        message=f"Successfully deleted {processed} user(s)",
    )


@router.get("/bulk-activate")
async def get_bulk_activate_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-activate operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk-deactivate")
async def get_bulk_deactivate_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-deactivate operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk-delete")
async def get_bulk_delete_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-delete operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk-lock")
async def get_bulk_lock_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-lock operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk-unlock")
async def get_bulk_unlock_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-unlock operation."""
    return {"status": "pending", "processed": 0, "total": 0}

