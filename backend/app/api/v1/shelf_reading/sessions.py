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



@router.get("/sessions", response_model=ShelfReadingSessionListResponse)
async def list_sessions(
    branch_id: int | None = Query(None),
    status_filter: ShelfReadingStatus | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List shelf reading sessions with optional filters."""
    await require_staff(current_user)

    query = select(ShelfReadingSession).options(
        selectinload(ShelfReadingSession.created_by),
        selectinload(ShelfReadingSession.branch),
    )
    count_query = select(func.count(ShelfReadingSession.id))

    if branch_id:
        query = query.where(ShelfReadingSession.branch_id == branch_id)
        count_query = count_query.where(ShelfReadingSession.branch_id == branch_id)

    if status_filter:
        query = query.where(ShelfReadingSession.status == status_filter)
        count_query = count_query.where(ShelfReadingSession.status == status_filter)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(
        ShelfReadingSession.started_at.desc()
    )

    result = await db.execute(query)
    sessions = result.scalars().all()

    items = []
    for session in sessions:
        item_dict = ShelfReadingSessionResponse.model_validate(session).model_dump()
        item_dict["created_by_name"] = (
            session.created_by.full_name if session.created_by else None
        )
        item_dict["branch_name"] = (
            session.branch.name if session.branch else None
        )
        items.append(item_dict)

    return ShelfReadingSessionListResponse(
        items=items, total=total, page=page, per_page=per_page
    )


@router.post(
    "/sessions",
    response_model=ShelfReadingSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session(
    session_in: ShelfReadingSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new shelf reading session."""
    await require_staff(current_user)

    # Verify branch exists
    branch_result = await db.execute(
        select(Branch).where(Branch.id == session_in.branch_id)
    )
    branch = branch_result.scalar_one_or_none()
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found"
        )

    session = await ShelfReadingService.create_session(
        db=db,
        name=session_in.name,
        branch_id=session_in.branch_id,
        location=session_in.location,
        created_by_id=current_user.id,
        description=session_in.description,
        call_number_start=session_in.call_number_start,
        call_number_end=session_in.call_number_end,
    )
    await db.commit()
    await db.refresh(session)

    response = ShelfReadingSessionResponse.model_validate(session)
    response.branch_name = branch.name
    return response


@router.get("/sessions/{session_id}", response_model=ShelfReadingSessionResponse)
async def get_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get shelf reading session details."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )

    response = ShelfReadingSessionResponse.model_validate(session)
    response.created_by_name = (
        session.created_by.full_name if session.created_by else None
    )
    response.branch_name = session.branch.name if session.branch else None
    return response


@router.get(
    "/sessions/{session_id}/progress", response_model=ShelfReadingProgress
)
async def get_session_progress(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current progress for a shelf reading session."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )

    # Get last scanned call number
    last_scan_result = await db.execute(
        select(ShelfReadingScan)
        .where(ShelfReadingScan.session_id == session_id)
        .order_by(ShelfReadingScan.scan_order.desc())
        .limit(1)
    )
    last_scan = last_scan_result.scalar_one_or_none()

    return ShelfReadingProgress(
        session_id=session.id,
        session_name=session.name,
        status=session.status,
        total_items_scanned=session.total_items_scanned,
        items_in_order=session.items_in_order,
        items_out_of_order=session.items_out_of_order,
        items_wrong_shelf=session.items_wrong_shelf,
        accuracy_percentage=session.accuracy_percentage,
        last_scanned_call_number=(
            last_scan.scanned_call_number if last_scan else None
        ),
        points_earned=session.points_earned,
    )


@router.post(
    "/sessions/{session_id}/complete",
    response_model=ShelfReadingSessionResponse,
)
async def complete_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Complete a shelf reading session."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    if session.status == ShelfReadingStatus.COMPLETED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session already completed",
        )
    if session.status == ShelfReadingStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot complete a cancelled session",
        )

    session = await ShelfReadingService.complete_session(db, session)

    # Update schedule if this session was for a scheduled read
    await _update_schedule_on_completion(db, session)

    await db.commit()
    await db.refresh(session)

    response = ShelfReadingSessionResponse.model_validate(session)
    response.created_by_name = (
        session.created_by.full_name if session.created_by else None
    )
    response.branch_name = session.branch.name if session.branch else None
    return response


@router.post(
    "/sessions/{session_id}/pause",
    response_model=ShelfReadingSessionResponse,
)
async def pause_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Pause a shelf reading session."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    if session.status != ShelfReadingStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only in-progress sessions can be paused",
        )

    session = await ShelfReadingService.pause_session(db, session)
    await db.commit()
    await db.refresh(session)

    response = ShelfReadingSessionResponse.model_validate(session)
    response.branch_name = session.branch.name if session.branch else None
    return response


@router.post(
    "/sessions/{session_id}/resume",
    response_model=ShelfReadingSessionResponse,
)
async def resume_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resume a paused shelf reading session."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    if session.status != ShelfReadingStatus.PAUSED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only paused sessions can be resumed",
        )

    session = await ShelfReadingService.resume_session(db, session)
    await db.commit()
    await db.refresh(session)

    response = ShelfReadingSessionResponse.model_validate(session)
    response.branch_name = session.branch.name if session.branch else None
    return response


@router.post(
    "/sessions/{session_id}/cancel",
    response_model=ShelfReadingSessionResponse,
)
async def cancel_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a shelf reading session."""
    await require_staff(current_user)

    session = await ShelfReadingService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    if session.status in (ShelfReadingStatus.COMPLETED, ShelfReadingStatus.CANCELLED):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session is already completed or cancelled",
        )

    session = await ShelfReadingService.cancel_session(db, session)
    await db.commit()
    await db.refresh(session)

    response = ShelfReadingSessionResponse.model_validate(session)
    response.branch_name = session.branch.name if session.branch else None
    return response


