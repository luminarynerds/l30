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



@router.get("/schedules", response_model=ShelfReadingScheduleListResponse)
async def list_schedules(
    branch_id: int | None = Query(None),
    active_only: bool = Query(True),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List shelf reading schedules."""
    await require_staff(current_user)

    query = select(ShelfReadingSchedule).options(
        selectinload(ShelfReadingSchedule.assigned_to),
        selectinload(ShelfReadingSchedule.branch),
        selectinload(ShelfReadingSchedule.created_by),
    )
    count_query = select(func.count(ShelfReadingSchedule.id))

    if branch_id:
        query = query.where(ShelfReadingSchedule.branch_id == branch_id)
        count_query = count_query.where(ShelfReadingSchedule.branch_id == branch_id)

    if active_only:
        query = query.where(ShelfReadingSchedule.is_active == True)  # noqa: E712
        count_query = count_query.where(ShelfReadingSchedule.is_active == True)  # noqa: E712

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(
        ShelfReadingSchedule.next_due_at.asc().nullslast()
    )

    result = await db.execute(query)
    schedules = result.scalars().all()

    items = []
    for schedule in schedules:
        item_dict = ShelfReadingScheduleResponse.model_validate(schedule).model_dump()
        item_dict["assigned_to_name"] = (
            schedule.assigned_to.full_name if schedule.assigned_to else None
        )
        item_dict["branch_name"] = (
            schedule.branch.name if schedule.branch else None
        )
        items.append(item_dict)

    return ShelfReadingScheduleListResponse(
        items=items, total=total, page=page, per_page=per_page
    )


@router.post(
    "/schedules",
    response_model=ShelfReadingScheduleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_schedule(
    schedule_in: ShelfReadingScheduleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new shelf reading schedule."""
    await require_staff(current_user)

    # Verify branch
    branch_result = await db.execute(
        select(Branch).where(Branch.id == schedule_in.branch_id)
    )
    branch = branch_result.scalar_one_or_none()
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found"
        )

    schedule = ShelfReadingSchedule(
        **schedule_in.model_dump(),
        created_by_id=current_user.id,
    )
    db.add(schedule)
    await db.commit()
    await db.refresh(schedule)

    response = ShelfReadingScheduleResponse.model_validate(schedule)
    response.branch_name = branch.name
    return response


@router.get(
    "/schedules/{schedule_id}", response_model=ShelfReadingScheduleResponse
)
async def get_schedule(
    schedule_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get shelf reading schedule details."""
    await require_staff(current_user)

    result = await db.execute(
        select(ShelfReadingSchedule)
        .where(ShelfReadingSchedule.id == schedule_id)
        .options(
            selectinload(ShelfReadingSchedule.assigned_to),
            selectinload(ShelfReadingSchedule.branch),
        )
    )
    schedule = result.scalar_one_or_none()
    if not schedule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Schedule not found"
        )

    response = ShelfReadingScheduleResponse.model_validate(schedule)
    response.assigned_to_name = (
        schedule.assigned_to.full_name if schedule.assigned_to else None
    )
    response.branch_name = schedule.branch.name if schedule.branch else None
    return response


@router.patch(
    "/schedules/{schedule_id}", response_model=ShelfReadingScheduleResponse
)
async def update_schedule(
    schedule_id: int,
    schedule_in: ShelfReadingScheduleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a shelf reading schedule."""
    await require_staff(current_user)

    result = await db.execute(
        select(ShelfReadingSchedule)
        .where(ShelfReadingSchedule.id == schedule_id)
        .options(
            selectinload(ShelfReadingSchedule.assigned_to),
            selectinload(ShelfReadingSchedule.branch),
        )
    )
    schedule = result.scalar_one_or_none()
    if not schedule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Schedule not found"
        )

    update_data = schedule_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(schedule, field, value)
    schedule.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(schedule)

    response = ShelfReadingScheduleResponse.model_validate(schedule)
    response.assigned_to_name = (
        schedule.assigned_to.full_name if schedule.assigned_to else None
    )
    response.branch_name = schedule.branch.name if schedule.branch else None
    return response


@router.delete("/schedules/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_schedule(
    schedule_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a shelf reading schedule."""
    await require_staff(current_user)

    result = await db.execute(
        select(ShelfReadingSchedule).where(ShelfReadingSchedule.id == schedule_id)
    )
    schedule = result.scalar_one_or_none()
    if not schedule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Schedule not found"
        )

    await db.delete(schedule)
    await db.commit()


@router.get("/schedules/due", response_model=ShelfReadingScheduleListResponse)
async def list_due_schedules(
    branch_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List shelf reading schedules that are due or overdue."""
    await require_staff(current_user)

    now = datetime.now(timezone.utc)
    query = (
        select(ShelfReadingSchedule)
        .where(
            ShelfReadingSchedule.is_active == True,  # noqa: E712
            ShelfReadingSchedule.next_due_at <= now,
        )
        .options(
            selectinload(ShelfReadingSchedule.assigned_to),
            selectinload(ShelfReadingSchedule.branch),
        )
    )

    if branch_id:
        query = query.where(ShelfReadingSchedule.branch_id == branch_id)

    query = query.order_by(ShelfReadingSchedule.next_due_at.asc())

    result = await db.execute(query)
    schedules = result.scalars().all()

    items = []
    for schedule in schedules:
        item_dict = ShelfReadingScheduleResponse.model_validate(schedule).model_dump()
        item_dict["assigned_to_name"] = (
            schedule.assigned_to.full_name if schedule.assigned_to else None
        )
        item_dict["branch_name"] = (
            schedule.branch.name if schedule.branch else None
        )
        items.append(item_dict)

    return ShelfReadingScheduleListResponse(
        items=items, total=len(items), page=1, per_page=len(items) or 20
    )


