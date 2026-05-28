# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Beta Invites API - Generate and validate invite codes."""

import contextlib
import secrets
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.beta_invite import BetaInvite, BetaInviteRedemption, InviteStatus
from ...models.user import User, UserRole
from ...core.beta_welcome_email import send_beta_welcome_email
from .auth import get_current_user

router = APIRouter(prefix="/beta-invites", tags=["beta"])


# Schemas
class InviteCreate(BaseModel):
    label: Optional[str] = Field(default=None, max_length=100)
    max_uses: int = Field(default=1, ge=1, le=100)
    expires_at: Optional[datetime] = None

class InviteBatchCreate(BaseModel):
    count: int = Field(default=5, ge=1, le=50)
    label: Optional[str] = Field(default=None, max_length=100)
    max_uses: int = Field(default=1, ge=1, le=100)

class InviteResponse(BaseModel):
    id: int
    code: str
    status: InviteStatus
    label: Optional[str] = None
    max_uses: int
    use_count: int
    expires_at: Optional[datetime] = None
    created_at: datetime
    invite_url: Optional[str] = None

    class Config:
        from_attributes = True

class InviteValidateResponse(BaseModel):
    valid: bool
    message: str


def _generate_code() -> str:
    return secrets.token_urlsafe(16)[:20].upper()


# Public endpoint - validate invite code
@router.get("/validate/{code}", response_model=InviteValidateResponse)
async def validate_invite(code: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(BetaInvite).where(BetaInvite.code == code.upper())
    )
    invite = result.scalar_one_or_none()

    if not invite:
        return InviteValidateResponse(valid=False, message="Invalid invite code")

    if invite.status == InviteStatus.REVOKED:
        return InviteValidateResponse(valid=False, message="This invite has been revoked")

    if invite.status == InviteStatus.EXPIRED or (
        invite.expires_at and invite.expires_at < datetime.now(timezone.utc)
    ):
        return InviteValidateResponse(valid=False, message="This invite has expired")

    if invite.use_count >= invite.max_uses:
        return InviteValidateResponse(valid=False, message="This invite has reached its usage limit")

    return InviteValidateResponse(valid=True, message="Welcome to the beta!")


# Public endpoint - redeem invite code
@router.post("/redeem/{code}")
async def redeem_invite(
    code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(BetaInvite).where(BetaInvite.code == code.upper())
    )
    invite = result.scalar_one_or_none()

    if not invite or invite.status != InviteStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Invalid or inactive invite code")

    if invite.use_count >= invite.max_uses:
        raise HTTPException(status_code=400, detail="Invite code fully used")

    if invite.expires_at and invite.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invite code expired")

    # Check if this user already redeemed this invite
    existing = await db.execute(
        select(BetaInviteRedemption).where(
            BetaInviteRedemption.invite_id == invite.id,
            BetaInviteRedemption.user_id == current_user.id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="You have already redeemed this invite")

    invite.use_count += 1
    invite.used_by_id = current_user.id
    invite.used_at = datetime.now(timezone.utc)

    if invite.use_count >= invite.max_uses:
        invite.status = InviteStatus.USED

    db.add(BetaInviteRedemption(invite_id=invite.id, user_id=current_user.id))
    await db.commit()

    # Send welcome email (fire-and-forget, don't block redemption).
    # Email failure shouldn't block redemption — invite is already committed.
    with contextlib.suppress(Exception):  # noqa: BLE001 - best-effort welcome email; redemption is committed
        await send_beta_welcome_email(
            to_email=current_user.email,
            invite_code=code.upper(),
            user_name=current_user.first_name,
        )

    settings = get_settings()
    return {"message": f"Welcome to the {settings.library_name} beta!", "success": True}


# Admin endpoints
@router.post("/generate", response_model=InviteResponse)
async def generate_invite(
    data: InviteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    invite = BetaInvite(
        code=_generate_code(),
        label=data.label,
        max_uses=data.max_uses,
        expires_at=data.expires_at,
        created_by_id=current_user.id,
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)

    return invite


@router.post("/generate-batch", response_model=List[InviteResponse])
async def generate_batch(
    data: InviteBatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    invites = []
    for _ in range(data.count):
        invite = BetaInvite(
            code=_generate_code(),
            label=data.label,
            max_uses=data.max_uses,
            created_by_id=current_user.id,
        )
        db.add(invite)
        invites.append(invite)

    await db.commit()
    for inv in invites:
        await db.refresh(inv)

    return invites


@router.get("/", response_model=List[InviteResponse])
async def list_invites(
    status_filter: Optional[InviteStatus] = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    query = select(BetaInvite).order_by(BetaInvite.created_at.desc())
    if status_filter:
        query = query.where(BetaInvite.status == status_filter)

    result = await db.execute(query)
    return result.scalars().all()


@router.delete("/{invite_id}")
async def revoke_invite(
    invite_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in (UserRole.SUPER_ADMIN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(select(BetaInvite).where(BetaInvite.id == invite_id))
    invite = result.scalar_one_or_none()

    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")

    invite.status = InviteStatus.REVOKED
    await db.commit()
    return {"message": "Invite revoked"}
