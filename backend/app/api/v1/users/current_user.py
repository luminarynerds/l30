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


@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Get current authenticated user profile."""
    return current_user


@router.get("/stats", response_model=UserStatsResponse)
async def get_user_stats(
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get user statistics for admin dashboard.

    Returns:
        - total_users: Total count of all users
        - active_users: Count of users where is_active is True
        - new_this_month: Count of users created in the current month
        - locked_accounts: Count of users with active locks (locked_until > now)
    """
    now = datetime.now(timezone.utc)
    current_month = now.month
    current_year = now.year

    # Total users
    total_result = await db.execute(select(func.count(User.id)))
    total_users = total_result.scalar_one()

    # Active users (is_active = True)
    active_result = await db.execute(
        select(func.count(User.id)).where(User.is_active == True)
    )
    active_users = active_result.scalar_one()

    # New users this month
    new_this_month_result = await db.execute(
        select(func.count(User.id)).where(
            and_(
                extract("month", User.created_at) == current_month,
                extract("year", User.created_at) == current_year,
            )
        )
    )
    new_this_month = new_this_month_result.scalar_one()

    # Locked accounts (locked_until is set and in the future)
    locked_result = await db.execute(
        select(func.count(User.id)).where(
            and_(
                User.locked_until != None,
                User.locked_until > now,
            )
        )
    )
    locked_accounts = locked_result.scalar_one()

    return UserStatsResponse(
        total_users=total_users,
        active_users=active_users,
        new_this_month=new_this_month,
        locked_accounts=locked_accounts,
    )


@router.get("/export")
async def export_users_csv(
    role: UserRole | None = None,
    status: str | None = Query(None, description="Filter by status: active, inactive, or locked"),
    search: str | None = None,
    user_ids: str | None = Query(None, description="Comma-separated list of user IDs to export"),
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Export users to CSV file.

    Accepts the same filter parameters as the list endpoint (search, role, status).
    Additionally, can filter by specific user_ids (comma-separated).
    Returns all matching users (no pagination) as CSV.

    CSV columns: ID, Email, First Name, Last Name, Role, Status, Locked, Created Date
    """
    query = select(User)

    # Filter by specific user IDs if provided
    if user_ids:
        try:
            ids = [int(id.strip()) for id in user_ids.split(",") if id.strip()]
            if ids:
                query = query.where(User.id.in_(ids))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid user_ids format")

    if role:
        query = query.where(User.role == role)

    # Status filtering: active, inactive, or locked
    now = datetime.now(timezone.utc)
    if status:
        if status.lower() == "active":
            query = query.where(User.is_active == True).where(
                (User.locked_until == None) | (User.locked_until < now)
            )
        elif status.lower() == "inactive":
            query = query.where(User.is_active == False)
        elif status.lower() == "locked":
            query = query.where(User.locked_until != None).where(
                User.locked_until > now
            )

    if search:
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        search_escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search_filter = f"%{search_escaped}%"
        query = query.where(
            (User.email.ilike(search_filter))
            | (User.first_name.ilike(search_filter))
            | (User.last_name.ilike(search_filter))
            | (User.library_card.ilike(search_filter))
        )

    query = query.order_by(User.created_at.desc())
    result = await db.execute(query)
    users = result.scalars().all()

    # Generate CSV content
    output = io.StringIO()
    writer = csv.writer(output)

    # Write header
    writer.writerow(["ID", "Email", "First Name", "Last Name", "Role", "Status", "Locked", "Created Date", "Last Login"])

    # Write user data
    for user in users:
        # Determine status
        if not user.is_active:
            user_status = "Inactive"
        else:
            user_status = "Active"

        # Determine if locked
        is_locked = user.locked_until is not None and user.locked_until > now
        locked_str = "Yes" if is_locked else "No"

        # Format created date
        created_date = user.created_at.strftime("%Y-%m-%d") if user.created_at else ""

        # Format last login date
        last_login_date = user.last_login.strftime("%Y-%m-%d %H:%M:%S") if user.last_login else "Never"

        writer.writerow([
            user.id,
            user.email,
            user.first_name or "",
            user.last_name or "",
            user.role.value if user.role else "",
            user_status,
            locked_str,
            created_date,
            last_login_date,
        ])

    # Get CSV content
    csv_content = output.getvalue()
    output.close()

    # Generate filename with current date
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    filename = f"users-export-{today}.csv"

    # Return streaming response with proper headers
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Content-Type": "text/csv; charset=utf-8",
        },
    )


