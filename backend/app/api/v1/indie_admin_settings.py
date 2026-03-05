"""
Indie Admin Settings API

Platform configuration for indie author system:
- Commission rates and platform fees
- Stripe Connect status overview
- Content policies and submission limits
- Feature toggles
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import IndieAuthor, AuthorVerificationStatus, IndieEbook, EbookSubmissionStatus
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/settings", tags=["indie-admin-settings"])


class PlatformSettingsResponse(BaseModel):
    commission_rate: float
    min_payout_threshold: float
    max_upload_size_mb: int
    auto_approve_verified: bool
    require_isbn: bool
    max_active_submissions: int
    stripe_connected_count: int
    total_authors: int
    verified_authors: int
    pending_authors: int
    suspended_authors: int


class UpdateSettingsRequest(BaseModel):
    commission_rate: Optional[float] = None
    min_payout_threshold: Optional[float] = None
    max_upload_size_mb: Optional[int] = None
    auto_approve_verified: Optional[bool] = None
    require_isbn: Optional[bool] = None
    max_active_submissions: Optional[int] = None


# In-memory settings (would be in DB config table in production)
_platform_settings = {
    "commission_rate": 0.30,
    "min_payout_threshold": 25.00,
    "max_upload_size_mb": 100,
    "auto_approve_verified": False,
    "require_isbn": False,
    "max_active_submissions": 10,
}


def _require_admin(user: User):
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")


@router.get("", response_model=PlatformSettingsResponse)
async def get_platform_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    total = (await db.execute(select(func.count(IndieAuthor.id)))).scalar() or 0
    verified = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED)
    )).scalar() or 0
    pending = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.verification_status == AuthorVerificationStatus.PENDING)
    )).scalar() or 0
    suspended = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.verification_status == AuthorVerificationStatus.SUSPENDED)
    )).scalar() or 0
    stripe_connected = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.stripe_account_id.isnot(None))
    )).scalar() or 0

    return PlatformSettingsResponse(
        **_platform_settings,
        stripe_connected_count=stripe_connected,
        total_authors=total,
        verified_authors=verified,
        pending_authors=pending,
        suspended_authors=suspended,
    )


@router.put("", response_model=dict)
async def update_platform_settings(
    settings: UpdateSettingsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)
    updates = settings.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No settings to update")
    _platform_settings.update(updates)
    return {"status": "updated", "updated_fields": list(updates.keys())}
