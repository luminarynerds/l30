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


@router.get("", response_model=UserListResponse)
async def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    role: UserRole | None = None,
    status: str | None = Query(None, description="Filter by status: active, inactive, or locked"),
    search: str | None = None,
    sort_by: str | None = Query(None, description="Field to sort by: name, email, role, created_at"),
    sort_order: str | None = Query(None, description="Sort order: asc or desc"),
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """List all users (paginated) with optional filtering and sorting"""
    offset = (page - 1) * limit
    query = select(User)

    if role:
        query = query.where(User.role == role)

    # Status filtering: active, inactive, or locked
    if status:
        from datetime import datetime, timezone
        if status.lower() == "active":
            # Active users: is_active=True AND not locked (locked_until is None or in the past)
            query = query.where(User.is_active == True).where(
                (User.locked_until == None) | (User.locked_until < datetime.now(timezone.utc))
            )
        elif status.lower() == "inactive":
            # Inactive users: is_active=False
            query = query.where(User.is_active == False)
        elif status.lower() == "locked":
            # Locked users: locked_until is set and in the future
            query = query.where(User.locked_until != None).where(
                User.locked_until > datetime.now(timezone.utc)
            )

    if search:
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        # Replace % and _ with escaped versions to treat them as literals
        search_escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search_filter = f"%{search_escaped}%"
        query = query.where(
            (User.email.ilike(search_filter))
            | (User.first_name.ilike(search_filter))
            | (User.last_name.ilike(search_filter))
            | (User.library_card.ilike(search_filter))
        )

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    # Apply sorting based on sort_by and sort_order parameters
    valid_sort_fields = {
        "name": User.first_name,  # Sort by first_name for "name"
        "email": User.email,
        "role": User.role,
        "created_at": User.created_at,
        "last_login": User.last_login,
    }

    sort_field = valid_sort_fields.get(sort_by, User.created_at)

    if sort_order == "asc":
        query = query.order_by(sort_field.asc())
    else:
        # Default to descending order
        query = query.order_by(sort_field.desc())

    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    users = result.scalars().all()

    return UserListResponse(users=users, total=total, page=page, limit=limit)


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreateAdmin,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Create a new user with any role"""
    # Prevent role escalation: only SUPER_ADMIN can create SUPER_ADMIN users
    if user_data.role == UserRole.SUPER_ADMIN:
        if admin_user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only SUPER_ADMIN can create SUPER_ADMIN users"
            )

    existing = await db.execute(select(User).where(User.email == user_data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    library_card = (
        generate_library_card() if user_data.role == UserRole.PATRON else None
    )

    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        role=user_data.role,
        phone=user_data.phone,
        address=user_data.address,
        library_card=library_card,
        is_active=user_data.is_active,
        email_verified=True,
    )

    db.add(user)
    await db.flush()  # Flush to get the user ID before audit log

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.CREATE_USER,
        target_user_id=user.id,
        details={"email": user.email, "role": user.role.value},
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get user by ID"""
    user = await get_or_404(db, User, user_id, "User not found")
    return user


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_update: UserUpdateAdmin,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update user information"""
    user = await get_or_404(db, User, user_id, "User not found")

    update_data = user_update.model_dump(exclude_unset=True)

    # Prevent role escalation: only SUPER_ADMIN can create/promote to SUPER_ADMIN
    if "role" in update_data and update_data["role"] == UserRole.SUPER_ADMIN:
        if admin_user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only SUPER_ADMIN can promote users to SUPER_ADMIN role"
            )

    # Capture old values before update for audit logging
    old_values = {}
    for field in update_data.keys():
        old_val = getattr(user, field)
        # Convert enum to string for comparison
        old_values[field] = old_val.value if hasattr(old_val, "value") else old_val

    for field, value in update_data.items():
        setattr(user, field, value)

    # Get changed fields for audit log
    new_values = {}
    for field in update_data.keys():
        new_val = getattr(user, field)
        new_values[field] = new_val.value if hasattr(new_val, "value") else new_val
    changed_fields = get_changed_fields(old_values, new_values)

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.UPDATE_USER,
        target_user_id=user.id,
        details={"changes": changed_fields} if changed_fields else None,
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()
    await db.refresh(user)
    return user


@router.delete("/{user_id}")
async def deactivate_user(
    user_id: int,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Deactivate user account"""
    user = await get_or_404(db, User, user_id, "User not found")

    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate your own account"
        )

    user.is_active = False

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.DEACTIVATE_USER,
        target_user_id=user.id,
        details={"email": user.email},
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()
    return {"message": f"User {user.email} deactivated successfully"}


@router.get("/{user_id}/lock", response_model=UserResponse)
@router.post("/{user_id}/lock", response_model=UserResponse)
async def lock_user(
    user_id: int,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Lock a user account to prevent login"""
    from datetime import datetime, timedelta, timezone

    user = await get_or_404(db, User, user_id, "User not found")

    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot lock your own account"
        )

    # Lock the account indefinitely (far future date)
    user.locked_until = datetime.now(timezone.utc) + timedelta(days=36500)

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.LOCK_USER,
        target_user_id=user.id,
        details={"email": user.email},
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/{user_id}/unlock", response_model=UserResponse)
@router.post("/{user_id}/unlock", response_model=UserResponse)
async def unlock_user(
    user_id: int,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Unlock a user account to allow login"""
    user = await get_or_404(db, User, user_id, "User not found")

    # Clear the lock
    user.locked_until = None
    user.failed_login_attempts = 0

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.UNLOCK_USER,
        target_user_id=user.id,
        details={"email": user.email},
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/{user_id}/reset-password", response_model=PasswordResetResponse)
@router.post("/{user_id}/reset-password", response_model=PasswordResetResponse)
async def admin_reset_password(
    user_id: int,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin-initiated password reset for a user.

    Generates a secure reset token and stores it with the user's account.
    The token is valid for 24 hours.

    In production, this would send an email to the user. For development,
    the reset link is returned in the response.

    Args:
        user_id: ID of the user to reset password for

    Returns:
        Message confirming the reset was initiated and the reset link

    Raises:
        404: If user not found
        400: If user account is locked
    """
    user = await get_or_404(db, User, user_id, "User not found")

    # Check if account is locked
    if user.is_locked():
        raise HTTPException(
            status_code=400,
            detail="Cannot send password reset to a locked account. Please unlock the account first."
        )

    # Generate a secure reset token
    reset_token = create_reset_token()

    # Store hashed token in database for security (prevents token theft if DB is compromised)
    user.reset_token = hash_reset_token(reset_token)
    # 24 hours expiry for admin-initiated resets
    user.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=24)

    # Create audit log entry
    await create_audit_log(
        db=db,
        admin_id=admin_user.id,
        action=AuditAction.RESET_PASSWORD,
        target_user_id=user.id,
        details={"email": user.email},
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
    )

    await db.commit()

    # In production, this would send an email to the user
    # For development, we return the reset link directly
    # The frontend base URL would come from settings in production
    reset_link = f"/reset-password?token={reset_token}"

    return PasswordResetResponse(
        message=f"Password reset initiated for {user.email}. The user has 24 hours to reset their password.",
        reset_link=reset_link,
    )


