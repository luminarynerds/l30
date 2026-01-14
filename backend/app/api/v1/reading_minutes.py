"""
Reading Minutes API for children.
Instead of monetary fines, children earn reading minutes they need to "pay off"
by logging their reading time (honor system).
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, Field
from datetime import datetime
from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.permission import RoleSettings
from .auth import get_current_user

router = APIRouter(prefix="/reading-minutes", tags=["reading-minutes"])


class ReadingMinutesStatus(BaseModel):
    minutes_owed: int
    minutes_logged: int
    minutes_remaining: int
    is_clear: bool
    message: str


class LogReadingRequest(BaseModel):
    minutes: int = Field(..., gt=0, le=120, description="Minutes read (1-120)")
    note: str | None = Field(None, max_length=200, description="Optional note")


class LogReadingResponse(BaseModel):
    minutes_logged: int
    minutes_remaining: int
    is_clear: bool
    message: str


@router.get("/status", response_model=ReadingMinutesStatus)
async def get_reading_minutes_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current reading minutes status."""
    settings_result = await db.execute(
        select(RoleSettings).where(RoleSettings.role == current_user.role)
    )
    settings = settings_result.scalar_one_or_none()
    
    if not settings or not settings.use_reading_minutes:
        return ReadingMinutesStatus(
            minutes_owed=0,
            minutes_logged=0,
            minutes_remaining=0,
            is_clear=True,
            message="Your account does not use reading minutes."
        )
    
    remaining = max(0, current_user.reading_minutes_owed - current_user.reading_minutes_logged)
    is_clear = remaining == 0
    
    if is_clear:
        msg = "You're all caught up! No reading minutes owed."
    else:
        msg = f"You have {remaining} minutes of reading to log."
    
    return ReadingMinutesStatus(
        minutes_owed=current_user.reading_minutes_owed,
        minutes_logged=current_user.reading_minutes_logged,
        minutes_remaining=remaining,
        is_clear=is_clear,
        message=msg
    )


@router.post("/log", response_model=LogReadingResponse)
async def log_reading_time(
    request: LogReadingRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Log reading time to pay off reading minutes (honor system)."""
    settings_result = await db.execute(
        select(RoleSettings).where(RoleSettings.role == current_user.role)
    )
    settings = settings_result.scalar_one_or_none()
    
    if not settings or not settings.use_reading_minutes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account does not use reading minutes."
        )
    
    current_user.reading_minutes_logged += request.minutes
    await db.commit()
    await db.refresh(current_user)
    
    remaining = max(0, current_user.reading_minutes_owed - current_user.reading_minutes_logged)
    is_clear = remaining == 0
    
    if is_clear:
        msg = f"Amazing! You logged {request.minutes} minutes and you're all caught up!"
    else:
        msg = f"Great job! You logged {request.minutes} minutes. {remaining} minutes remaining."
    
    return LogReadingResponse(
        minutes_logged=request.minutes,
        minutes_remaining=remaining,
        is_clear=is_clear,
        message=msg
    )


@router.get("/leaderboard")
async def get_reading_leaderboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get top readers leaderboard."""
    result = await db.execute(
        select(User)
        .where(User.role == UserRole.CHILD)
        .where(User.reading_minutes_logged > 0)
        .order_by(User.reading_minutes_logged.desc())
        .limit(10)
    )
    users = result.scalars().all()
    
    return [
        {
            "rank": i + 1,
            "name": f"{u.first_name} {u.last_name[0]}.",
            "minutes_logged": u.reading_minutes_logged,
            "is_you": u.id == current_user.id
        }
        for i, u in enumerate(users)
    ]
