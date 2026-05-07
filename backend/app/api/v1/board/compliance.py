# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Board state compliance profile API -- open meeting law configuration."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board.compliance_profile import BoardStateComplianceProfile
from ....models.user import User, UserRole
from ....schemas.board import (
    ComplianceProfileCreate,
    ComplianceProfileResponse,
    ComplianceProfileUpdate,
)
from ..auth import get_current_user

router = APIRouter(prefix="/board/compliance", tags=["board-compliance"])


@router.get("/profile", response_model=ComplianceProfileResponse)
async def get_active_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the active state compliance profile (authenticated)."""
    result = await db.execute(
        select(BoardStateComplianceProfile).where(
            BoardStateComplianceProfile.is_active == True
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="No active compliance profile configured")
    return profile


@router.get("/profiles", response_model=List[ComplianceProfileResponse])
async def list_profiles(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all state compliance profiles (director/admin)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Director or admin access required")

    result = await db.execute(
        select(BoardStateComplianceProfile).order_by(BoardStateComplianceProfile.state_name)
    )
    return result.scalars().all()


@router.post("/profiles", response_model=ComplianceProfileResponse, status_code=201)
async def create_profile(
    body: ComplianceProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new state compliance profile (director only)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Director or admin access required")

    # Check for duplicate state_code
    existing = await db.execute(
        select(BoardStateComplianceProfile).where(
            BoardStateComplianceProfile.state_code == body.state_code.upper()
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail=f"Profile for state '{body.state_code.upper()}' already exists",
        )

    profile = BoardStateComplianceProfile(
        state_code=body.state_code.upper(),
        state_name=body.state_name,
        notice_lead_hours=body.notice_lead_hours,
        emergency_notice_rule=body.emergency_notice_rule,
        open_meeting_law_citation=body.open_meeting_law_citation,
        permitted_exec_session_reasons=body.permitted_exec_session_reasons or [],
        public_records_law_name=body.public_records_law_name,
        public_records_response_days=body.public_records_response_days,
        public_records_law_citation=body.public_records_law_citation,
        minutes_retention=body.minutes_retention or "permanent",
        resolution_retention=body.resolution_retention or "permanent",
        configured_by_id=current_user.id,
        configured_at=datetime.now(timezone.utc),
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    return profile


@router.put("/profiles/{state_code}", response_model=ComplianceProfileResponse)
async def update_profile(
    state_code: str,
    body: ComplianceProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a state compliance profile (director only)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Director or admin access required")

    result = await db.execute(
        select(BoardStateComplianceProfile).where(
            BoardStateComplianceProfile.state_code == state_code.upper()
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile for state '{state_code.upper()}' not found")

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(profile, field, value)

    profile.configured_by_id = current_user.id
    profile.configured_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(profile)
    return profile


@router.post("/profiles/{state_code}/activate", response_model=ComplianceProfileResponse)
async def activate_profile(
    state_code: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Activate a state compliance profile, deactivating all others (director only)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Director or admin access required")

    result = await db.execute(
        select(BoardStateComplianceProfile).where(
            BoardStateComplianceProfile.state_code == state_code.upper()
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile for state '{state_code.upper()}' not found")

    # Deactivate all profiles
    await db.execute(
        update(BoardStateComplianceProfile).values(is_active=False)
    )

    # Activate the requested one
    profile.is_active = True
    profile.configured_by_id = current_user.id
    profile.configured_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(profile)
    return profile
