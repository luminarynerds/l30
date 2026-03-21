"""
Indie Admin Settings API

Platform configuration for indie author system, persisted in indie_platform_config table.
"""

import logging
from ._core.indie_audit import log_indie_action
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import IndieAuthor, AuthorVerificationStatus, IndieEbook, EbookSubmissionStatus
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/settings", tags=["indie-admin-settings"])


class PlatformSettingsResponse(BaseModel):
    commission_rate: float
    royalty_per_checkout: float
    audiobook_royalty_per_checkout: float
    min_payout_threshold: float
    royalty_holdback_rate: float
    backup_withholding_rate: float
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
    royalty_per_checkout: Optional[float] = None
    audiobook_royalty_per_checkout: Optional[float] = None
    min_payout_threshold: Optional[float] = None
    royalty_holdback_rate: Optional[float] = None
    backup_withholding_rate: Optional[float] = None
    max_upload_size_mb: Optional[int] = None
    auto_approve_verified: Optional[bool] = None
    require_isbn: Optional[bool] = None
    max_active_submissions: Optional[int] = None


def _require_admin(user: User):
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")


async def _get_config(db: AsyncSession) -> dict:
    """Get platform config from DB, creating default row if missing."""
    result = await db.execute(text(
        "SELECT commission_rate, min_payout_threshold, max_upload_size_mb, "
        "auto_approve_verified, require_isbn, max_active_submissions, "
        "royalty_per_checkout, audiobook_royalty_per_checkout, "
        "royalty_holdback_rate, backup_withholding_rate "
        "FROM indie_platform_config WHERE id = 1"
    ))
    row = result.first()
    if row:
        return {
            "commission_rate": row[0],
            "min_payout_threshold": row[1],
            "max_upload_size_mb": row[2],
            "auto_approve_verified": row[3],
            "require_isbn": row[4],
            "max_active_submissions": row[5],
            "royalty_per_checkout": row[6],
            "audiobook_royalty_per_checkout": row[7],
            "royalty_holdback_rate": row[8],
            "backup_withholding_rate": row[9],
        }
    # Create default row if missing
    await db.execute(text("INSERT INTO indie_platform_config (id) VALUES (1)"))
    await db.commit()
    return {
        "commission_rate": 0.30,
        "royalty_per_checkout": 0.25,
        "audiobook_royalty_per_checkout": 0.20,
        "min_payout_threshold": 25.00,
        "royalty_holdback_rate": 0.10,
        "backup_withholding_rate": 0.26,
        "max_upload_size_mb": 100,
        "auto_approve_verified": False,
        "require_isbn": False,
        "max_active_submissions": 10,
    }


@router.get("", response_model=PlatformSettingsResponse)
async def get_platform_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    config = await _get_config(db)

    # Single query with FILTER expressions instead of 5 separate COUNTs
    stats_row = (await db.execute(
        select(
            func.count(IndieAuthor.id).label("total"),
            func.count(IndieAuthor.id).filter(
                IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
            ).label("verified"),
            func.count(IndieAuthor.id).filter(
                IndieAuthor.verification_status == AuthorVerificationStatus.PENDING
            ).label("pending"),
            func.count(IndieAuthor.id).filter(
                IndieAuthor.verification_status == AuthorVerificationStatus.SUSPENDED
            ).label("suspended"),
            func.count(IndieAuthor.id).filter(
                IndieAuthor.stripe_account_id.isnot(None)
            ).label("stripe_connected"),
        )
    )).one()
    total = stats_row.total
    verified = stats_row.verified
    pending = stats_row.pending
    suspended = stats_row.suspended
    stripe_connected = stats_row.stripe_connected

    return PlatformSettingsResponse(
        **config,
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

    # Build SET clause with column whitelist to prevent injection
    ALLOWED_COLUMNS = {
        "commission_rate", "royalty_per_checkout", "audiobook_royalty_per_checkout",
        "min_payout_threshold", "royalty_holdback_rate", "backup_withholding_rate",
        "max_upload_size_mb", "auto_approve_verified", "require_isbn",
        "max_active_submissions",
    }

    set_parts = []
    params = {}
    for key, value in updates.items():
        if key not in ALLOWED_COLUMNS:
            raise HTTPException(status_code=400, detail=f"Invalid setting: {key}")
        set_parts.append(f"{key} = :{key}")
        params[key] = value
    set_parts.append("updated_at = NOW()")
    set_parts.append("updated_by = :user_id")
    params["user_id"] = current_user.id

    query = text(f"UPDATE indie_platform_config SET {', '.join(set_parts)} WHERE id = 1")
    await db.execute(query, params)
    await db.commit()
    await log_indie_action(db, current_user.id, "INDIE_SETTINGS_UPDATED", "indie_platform_config", 1, {"updated_fields": list(updates.keys()), **updates})

    return {"status": "updated", "updated_fields": list(updates.keys())}
