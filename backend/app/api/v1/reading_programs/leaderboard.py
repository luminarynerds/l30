"""Reading program leaderboard endpoints."""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import Date, and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.reading import ReadingLogEntry, ReadingProgram, ReadingRegistration
from ....models.user import User
from ..auth import get_current_user

router = APIRouter()

class LeaderboardEntry(BaseModel):
    """Single leaderboard entry."""

    rank: int
    display_name: str
    total_books: int
    total_minutes: int
    total_pages: int
    achievement_count: int
    current_streak: int
    completion_percentage: float


class LeaderboardResponse(BaseModel):
    """Program leaderboard response."""

    program_id: int
    program_name: str
    leaderboard_type: str
    entries: List[LeaderboardEntry]
    total_participants: int
    user_rank: Optional[int] = None


@router.get("/programs/{program_id}/leaderboard", response_model=LeaderboardResponse)
@limiter.limit("60/minute")
async def get_program_leaderboard(
    request: Request,
    program_id: int,
    sort_by: str = Query("minutes", description="Sort by: minutes, books, pages, achievements"),
    limit: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """
    Get leaderboard for a reading program.
    Shows top participants ranked by reading activity.
    """
    # Get program
    program = await get_or_404(db, ReadingProgram, program_id, "Program not found")

    # Validate sort_by
    valid_sort = ["minutes", "books", "pages", "achievements"]
    if sort_by not in valid_sort:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"sort_by must be one of: {valid_sort}")

    # Get all registrations with user info
    registrations_result = await db.execute(
        select(ReadingRegistration)
        .options(selectinload(ReadingRegistration.user))
        .where(ReadingRegistration.program_id == program_id)
    )
    registrations = registrations_result.scalars().all()

    if not registrations:
        return LeaderboardResponse(
            program_id=program_id,
            program_name=program.name,
            leaderboard_type=sort_by,
            entries=[],
            total_participants=0,
            user_rank=None,
        )

    reg_ids = [r.id for r in registrations]

    # Batch query for reading stats
    stats_result = await db.execute(
        select(
            ReadingLogEntry.registration_id,
            func.sum(ReadingLogEntry.minutes_read).label("total_minutes"),
            func.sum(ReadingLogEntry.books_read).label("total_books"),
            func.sum(ReadingLogEntry.pages_read).label("total_pages"),
        )
        .where(ReadingLogEntry.registration_id.in_(reg_ids))
        .group_by(ReadingLogEntry.registration_id)
    )
    stats_map = {
        row[0]: {"minutes": int(row[1] or 0), "books": int(row[2] or 0), "pages": int(row[3] or 0)}
        for row in stats_result.all()
    }

    # Batch query for achievement counts
    ach_result = await db.execute(
        select(
            ReadingAchievement.user_id,
            func.count(ReadingAchievement.id).label("count"),
        )
        .where(ReadingAchievement.program_id == program_id)
        .group_by(ReadingAchievement.user_id)
    )
    ach_map = {row[0]: row[1] for row in ach_result.all()}

    # Calculate streak for each registration
    def calculate_streak(reg_id: int) -> int:
        # Simplified streak calculation (days with entries)
        return 0  # Will be enhanced in Upgrade 3

    # Build leaderboard entries
    entries_data = []
    for reg in registrations:
        stats = stats_map.get(reg.id, {"minutes": 0, "books": 0, "pages": 0})
        ach_count = ach_map.get(reg.user_id, 0)

        # Calculate completion
        completion = 0.0
        if reg.goal_target and reg.goal_target > 0:
            if program.reading_goal_type == "minutes":
                completion = (stats["minutes"] / reg.goal_target) * 100
            elif program.reading_goal_type == "books":
                completion = (stats["books"] / reg.goal_target) * 100
            elif program.reading_goal_type == "pages":
                completion = (stats["pages"] / reg.goal_target) * 100

        # Get display name (anonymized for privacy)
        display_name = f"Reader #{reg.user_id % 10000:04d}"
        if hasattr(reg, "user") and reg.user:
            if reg.user.first_name:
                display_name = f"{reg.user.first_name[:1]}***"

        entries_data.append({
            "user_id": reg.user_id,
            "registration_id": reg.id,
            "display_name": display_name,
            "total_minutes": stats["minutes"],
            "total_books": stats["books"],
            "total_pages": stats["pages"],
            "achievement_count": ach_count,
            "current_streak": calculate_streak(reg.id),
            "completion_percentage": min(round(completion, 2), 100.0),
        })

    # Sort by selected metric
    sort_key = {
        "minutes": lambda x: x["total_minutes"],
        "books": lambda x: x["total_books"],
        "pages": lambda x: x["total_pages"],
        "achievements": lambda x: x["achievement_count"],
    }[sort_by]

    entries_data.sort(key=sort_key, reverse=True)

    # Assign ranks and find current user's rank
    user_rank = None
    entries = []
    for i, entry in enumerate(entries_data[:limit], 1):
        entries.append(LeaderboardEntry(
            rank=i,
            display_name=entry["display_name"],
            total_books=entry["total_books"],
            total_minutes=entry["total_minutes"],
            total_pages=entry["total_pages"],
            achievement_count=entry["achievement_count"],
            current_streak=entry["current_streak"],
            completion_percentage=entry["completion_percentage"],
        ))

    # Find current user's rank (even if not in top results)
    if current_user:
        for i, entry in enumerate(entries_data, 1):
            if entry["user_id"] == current_user.id:
                user_rank = i
                break

    return LeaderboardResponse(
        program_id=program_id,
        program_name=program.name,
        leaderboard_type=sort_by,
        entries=entries,
        total_participants=len(registrations),
        user_rank=user_rank,
    )


