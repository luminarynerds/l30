"""Streak tracking, badges, and achievement integration endpoints."""

from datetime import date, datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import Date, and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.reading import (
    ReadingAchievement, ReadingLogEntry, ReadingPrize,
    ReadingProgram, ReadingRegistration,
)
from ....models.user import User
from ....schemas.reading import (
    LogEntryWithAchievementsResponse, ReadingAchievementResponse,
    ReadingLogEntryCreate, ReadingLogEntryResponse,
)
from ..auth import get_current_user

router = APIRouter()

class StreakInfoResponse(BaseModel):
    """Streak information for a registration."""

    current_streak: int
    longest_streak: int
    last_log_date: Optional[date] = None
    streak_at_risk: bool = False
    days_until_streak_lost: int = 1


@router.get("/registrations/{registration_id}/streak", response_model=StreakInfoResponse)
async def get_registration_streak(
    registration_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get streak information for a reading registration.
    Tracks consecutive days of reading activity.
    """
    # Get registration
    registration = await get_or_404(db, ReadingRegistration, registration_id, "Registration not found")

    # Check access
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if not is_staff and registration.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot view other users' streaks")

    # Get all log entry dates
    entries_result = await db.execute(
        select(ReadingLogEntry.logged_at)
        .where(ReadingLogEntry.registration_id == registration_id)
        .order_by(ReadingLogEntry.logged_at.desc())
    )
    log_dates = [row[0].date() for row in entries_result.all()]

    if not log_dates:
        return StreakInfoResponse(
            current_streak=0,
            longest_streak=0,
            last_log_date=None,
            streak_at_risk=False,
            days_until_streak_lost=1,
        )

    # Get unique dates sorted
    unique_dates = sorted(set(log_dates), reverse=True)
    last_log = unique_dates[0]
    today = date.today()

    # Calculate current streak
    current_streak = 0
    days_gap = (today - last_log).days

    if days_gap <= 1:  # Logged today or yesterday
        current_streak = 1
        check_date = last_log
        for i in range(1, len(unique_dates)):
            expected = check_date - timedelta(days=1)
            if unique_dates[i] == expected:
                current_streak += 1
                check_date = unique_dates[i]
            else:
                break

    # Calculate longest streak (scan all dates)
    longest_streak = 0
    if unique_dates:
        streak = 1
        sorted_asc = sorted(unique_dates)
        for i in range(1, len(sorted_asc)):
            if (sorted_asc[i] - sorted_asc[i-1]).days == 1:
                streak += 1
            else:
                longest_streak = max(longest_streak, streak)
                streak = 1
        longest_streak = max(longest_streak, streak)

    # Determine if streak is at risk
    streak_at_risk = days_gap == 1 and current_streak > 0
    days_until_lost = max(0, 2 - days_gap) if current_streak > 0 else 1

    return StreakInfoResponse(
        current_streak=current_streak,
        longest_streak=max(longest_streak, current_streak),
        last_log_date=last_log,
        streak_at_risk=streak_at_risk,
        days_until_streak_lost=days_until_lost,
    )


# ============================================================================
# Achievement Integration (connects to Upgrade 1)
# ============================================================================


class BadgeProgressResponse(BaseModel):
    """Progress towards earning a badge."""

    badge_id: str
    name: str
    description: str
    type: str
    threshold: int
    current: int
    progress_percentage: float
    earned: bool
    earned_at: Optional[datetime] = None


@router.get("/registrations/{registration_id}/badges", response_model=List[BadgeProgressResponse])
async def get_badge_progress(
    registration_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get progress towards all available badges for a registration.
    Shows both earned and in-progress badges.
    """
    from ...services.reading_achievement_service import ReadingAchievementService

    # Get registration
    registration = await get_or_404(db, ReadingRegistration, registration_id, "Registration not found")

    # Check access
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if not is_staff and registration.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot view other users' badges")

    # Use achievement service to get progress
    service = ReadingAchievementService(db)
    progress = await service.get_user_achievement_progress(
        registration.user_id, registration.program_id, registration_id
    )

    return [BadgeProgressResponse(**p) for p in progress]


@router.post("/log-entries-with-achievements", response_model=LogEntryWithAchievementsResponse, status_code=status.HTTP_201_CREATED)
async def create_log_entry_with_achievements(
    entry: ReadingLogEntryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Log reading activity and automatically check for new achievements.
    Returns the log entry and any newly earned badges.
    """
    from ...services.reading_achievement_service import ReadingAchievementService

    # Check if registration exists and belongs to user
    reg_result = await db.execute(
        select(ReadingRegistration).where(
            ReadingRegistration.id == entry.registration_id
        )
    )
    registration = reg_result.scalar_one_or_none()

    if not registration:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")

    # Staff can log for anyone, patrons can only log for themselves
    is_staff = current_user.role in [
        UserRole.STAFF,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
    ]
    if not is_staff and registration.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Can only log for your own registrations"
        )

    # Get the program and validate it's still accepting entries
    program = await get_or_404(db, ReadingProgram, registration.program_id, "Program not found")

    if not program.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="This program is no longer active"
        )

    today = date.today()
    if today < program.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This program hasn't started yet. Logging opens on {program.start_date.isoformat()}",
        )
    if today > program.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This program has ended and is no longer accepting reading logs",
        )

    # Create log entry
    db_entry = ReadingLogEntry(**entry.model_dump())
    db.add(db_entry)
    await db.commit()
    await db.refresh(db_entry)

    # Check for new achievements
    service = ReadingAchievementService(db)
    new_achievements = await service.check_and_award_achievements(
        registration.user_id, registration.program_id, registration.id
    )

    return LogEntryWithAchievementsResponse(
        log_entry=ReadingLogEntryResponse.model_validate(db_entry),
        new_achievements=[
            ReadingAchievementResponse.model_validate(a) for a in new_achievements
        ],
        achievements_earned=len(new_achievements),
    )


