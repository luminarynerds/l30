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



@router.get("/reports/accuracy", response_model=ShelfAccuracyReport)
async def get_accuracy_report(
    branch_id: int = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a shelving accuracy report for a branch."""
    await require_staff(current_user)

    period_end = datetime.now(timezone.utc)
    period_start = period_end - timedelta(days=days)

    report = await ShelfReadingService.get_accuracy_report(
        db, branch_id, period_start, period_end
    )
    return ShelfAccuracyReport(**report)


@router.get("/reports/branches", response_model=list[BranchAccuracySummary])
async def get_branch_summaries(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get accuracy summaries for all branches."""
    await require_staff(current_user)

    summaries = await ShelfReadingService.get_branch_summaries(db)
    return [BranchAccuracySummary(**s) for s in summaries]


@router.get(
    "/reports/history/{branch_id}", response_model=HistoricalAccuracyReport
)
async def get_historical_accuracy(
    branch_id: int,
    months: int = Query(12, ge=1, le=36),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get historical accuracy trends for a branch."""
    await require_staff(current_user)

    # Get branch name
    branch_result = await db.execute(
        select(Branch).where(Branch.id == branch_id)
    )
    branch = branch_result.scalar_one_or_none()
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found"
        )

    data_points = await ShelfReadingService.get_historical_accuracy(
        db, branch_id, months
    )

    return HistoricalAccuracyReport(
        branch_id=branch_id,
        branch_name=branch.name,
        data_points=data_points,
    )


