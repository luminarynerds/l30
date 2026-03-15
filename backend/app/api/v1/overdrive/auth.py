import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import get_settings
from ....core.database import get_db
from ....models.overdrive import *
from ....models.user import User
from ....schemas.overdrive import *
from ....services.overdrive_service import *
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# =============================================================================

@router.get("/auth", response_model=dict)
async def get_auth_info(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get OverDrive authentication information for current user.

    Returns current authentication status and token expiration details.
    """
    result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == current_user.id
        )
    )
    token = result.scalar_one_or_none()

    return {
        "is_authenticated": token is not None,
        "expires_at": token.expires_at if token else None,
        "refreshed_at": token.refreshed_at if token else None,
    }


@router.post("/auth", response_model=PatronAuthResponse)
async def authenticate_patron(
    auth_request: PatronAuthRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Authenticate patron with OverDrive using library card.

    This links the patron's library card to their OverDrive account,
    enabling checkout, hold, and other patron operations.
    """
    service = get_overdrive_service()

    try:
        token_data = await service.authenticate_patron(
            auth_request.library_card,
            auth_request.pin,
        )

        expires_at = utc_now() + timedelta(seconds=token_data.get("expires_in", 3600))

        # Store/update token in database
        result = await db.execute(
            select(OverDrivePatronToken).where(
                OverDrivePatronToken.user_id == current_user.id
            )
        )
        existing_token = result.scalar_one_or_none()

        if existing_token:
            existing_token.access_token = token_data["access_token"]
            existing_token.expires_at = expires_at
            existing_token.refreshed_at = utc_now()
        else:
            new_token = OverDrivePatronToken(
                user_id=current_user.id,
                access_token=token_data["access_token"],
                token_type=token_data.get("token_type", "bearer"),
                expires_at=expires_at,
            )
            db.add(new_token)

        await db.commit()

        return PatronAuthResponse(
            success=True,
            message="Successfully authenticated with OverDrive",
            expires_at=expires_at,
        )

    except OverDriveError as e:
        logger.warning(f"OverDrive patron auth failed for user {current_user.id}: {e}")
        return PatronAuthResponse(
            success=False,
            message=str(e.message),
        )


@router.get("/auth/status")
async def check_auth_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check if patron has valid OverDrive authentication."""
    token = await get_patron_token(current_user, db)
    return {
        "authenticated": token is not None,
        "overdrive_enabled": settings.overdrive_enabled,
    }


