# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import logging

from fastapi import APIRouter, Body, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....schemas.user import UserResponse, UserUpdate
from ....schemas.patron import PatronResponse
from .helpers import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user profile."""
    from sqlalchemy import select, exists
    from ....models.board.member import BoardMember

    is_board = await db.scalar(
        select(exists().where(
            BoardMember.user_id == current_user.id,
            BoardMember.is_current.is_(True),
        ))
    )
    response = UserResponse.model_validate(current_user)
    response.is_board_member = is_board or False
    return response


@router.put("/me", response_model=UserResponse)
@limiter.limit("10/minute")
async def update_me(
    request: Request,
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user profile."""
    update_data = user_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(current_user, field, value)

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.patch("/me/ui-mode", response_model=PatronResponse)
@limiter.limit("10/minute")
async def update_ui_mode(
    request: Request,
    ui_mode: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update authenticated user's UI mode preference."""
    if ui_mode not in ['essentials', 'full']:
        raise HTTPException(status_code=400, detail="Please choose either 'essentials' or 'full' for your display mode.")

    current_user.ui_mode = ui_mode
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    return PatronResponse.model_validate(current_user)
