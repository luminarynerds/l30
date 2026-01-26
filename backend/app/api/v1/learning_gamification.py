"""
Learning - Gamification API Endpoints

Provides endpoints for:
- User stats (XP, level, streaks)
- Achievements
"""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.gamification import Achievement, UserAchievement, UserStats
from ...models.user import User
from .auth import get_current_user

router = APIRouter(prefix="/learning", tags=["learning-gamification"])


def calculate_level(xp: int) -> int:
    """Calculate level from XP."""
    level = 1
    xp_needed = 100
    remaining = xp
    while remaining >= xp_needed:
        remaining -= xp_needed
        level += 1
        xp_needed = int(100 * (1.5 ** (level - 1)))
    return level


@router.get("/stats")
async def get_my_stats(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get current user's XP, level, streaks, and completion stats."""
    result = await db.execute(
        select(UserStats).where(UserStats.user_id == current_user.id)
    )
    stats = result.scalar_one_or_none()

    if not stats:
        stats = UserStats(
            user_id=current_user.id,
            total_xp=0,
            current_streak=0,
            longest_streak=0,
            lessons_completed=0,
            courses_completed=0,
            labs_completed=0,
        )
        db.add(stats)
        await db.commit()
        await db.refresh(stats)

    return {
        "total_xp": stats.total_xp,
        "current_streak": stats.current_streak,
        "longest_streak": stats.longest_streak,
        "lessons_completed": stats.lessons_completed,
        "courses_completed": stats.courses_completed,
        "labs_completed": stats.labs_completed,
        "level": calculate_level(stats.total_xp),
    }


@router.get("/my-achievements")
async def get_my_achievements(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get current user's earned achievements."""
    result = await db.execute(
        select(UserAchievement)
        .options(selectinload(UserAchievement.achievement))
        .where(UserAchievement.user_id == current_user.id)
        .order_by(UserAchievement.earned_at.desc())
    )
    user_achievements = result.scalars().all()

    return [
        {
            "id": ua.achievement.id,
            "slug": ua.achievement.slug,
            "name": ua.achievement.name,
            "description": ua.achievement.description,
            "icon": ua.achievement.icon,
            "xp_value": ua.achievement.xp_value,
            "earned_at": ua.earned_at,
        }
        for ua in user_achievements
    ]


@router.get("/achievements")
async def get_all_achievements(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get all available achievements (non-secret ones)."""
    result = await db.execute(
        select(Achievement)
        .where(Achievement.is_secret == False)
        .order_by(Achievement.category, Achievement.name)
    )
    achievements = result.scalars().all()

    return [
        {
            "id": a.id,
            "slug": a.slug,
            "name": a.name,
            "description": a.description,
            "icon": a.icon,
            "xp_value": a.xp_value,
            "category": a.category,
        }
        for a in achievements
    ]
