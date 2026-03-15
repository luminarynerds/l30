"""
Shelf Reading API routes for Bébé Memorial Library.

Shelf reading verifies that items on library shelves are in correct
call number order. Endpoints cover:
- Session management (create, pause, resume, complete, cancel)
- Item scanning with order detection
- Schedule management for regular shelf reads
- Accuracy reports and historical trends
- Gamification leaderboards
- Branch-level tracking
"""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.inventory import ItemCopy
from ....models.multi_branch import Branch
from ....models.shelf_reading import (
    ScanResult,
    ShelfReadingSchedule,
    ShelfReadingScan,
    ShelfReadingSession,
    ShelfReadingStatus,
)
from ....models.user import User
from ....schemas.shelf_reading import (
    BranchAccuracySummary,
    HistoricalAccuracyReport,
    ShelfAccuracyReport,
    ShelfReadingLeaderboard,
    ShelfReadingProgress,
    ShelfReadingScanCreate,
    ShelfReadingScanListResponse,
    ShelfReadingScanResponse,
    ShelfReadingScheduleCreate,
    ShelfReadingScheduleListResponse,
    ShelfReadingScheduleResponse,
    ShelfReadingScheduleUpdate,
    ShelfReadingSessionCreate,
    ShelfReadingSessionListResponse,
    ShelfReadingSessionResponse,
)
from ....services.shelf_reading_service import ShelfReadingService
from ..auth import get_current_user
from ..dependencies import require_staff


router = APIRouter()



async def _update_schedule_on_completion(
    db: AsyncSession, session: ShelfReadingSession
) -> None:
    """Update matching schedule when a session is completed."""
    # Find matching active schedule
    result = await db.execute(
        select(ShelfReadingSchedule).where(
            ShelfReadingSchedule.branch_id == session.branch_id,
            ShelfReadingSchedule.location == session.location,
            ShelfReadingSchedule.is_active == True,  # noqa: E712
        )
    )
    schedule = result.scalar_one_or_none()
    if not schedule:
        return

    schedule.last_completed_at = session.completed_at

    # Calculate next due date based on frequency
    freq_days = {
        "weekly": 7,
        "biweekly": 14,
        "monthly": 30,
        "quarterly": 90,
    }
    days = freq_days.get(schedule.frequency.value, 30)
    schedule.next_due_at = session.completed_at + timedelta(days=days)
    schedule.updated_at = datetime.now(timezone.utc)
