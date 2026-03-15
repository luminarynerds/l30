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



@router.post(
    "/sessions/{session_id}/scan",
    response_model=ShelfReadingScanResponse,
    status_code=status.HTTP_201_CREATED,
)
async def scan_item(
    session_id: int,
    scan_in: ShelfReadingScanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Scan an item during shelf reading.

    Scans the item's barcode and determines:
    - If the item is in correct call number order
    - If the item is out of order relative to the previous scan
    - If the item is on the wrong shelf entirely
    """
    await require_staff(current_user)

    # Get session (with lock to prevent concurrent stat updates)
    session_result = await db.execute(
        select(ShelfReadingSession)
        .where(ShelfReadingSession.id == session_id)
        .options(selectinload(ShelfReadingSession.branch))
        .with_for_update()
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    if session.status != ShelfReadingStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session is not in progress",
        )

    # Find item by barcode
    copy_result = await db.execute(
        select(ItemCopy)
        .where(ItemCopy.barcode == scan_in.barcode)
        .options(selectinload(ItemCopy.catalog_item))
    )
    copy = copy_result.scalar_one_or_none()
    if not copy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found with this barcode",
        )

    # Check if already scanned in this session
    existing = await db.execute(
        select(ShelfReadingScan).where(
            ShelfReadingScan.session_id == session_id,
            ShelfReadingScan.item_copy_id == copy.id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Item already scanned in this session",
        )

    scan = await ShelfReadingService.scan_item(
        db=db,
        session=session,
        item_copy=copy,
        scanned_by_id=current_user.id,
    )

    await db.commit()
    await db.refresh(scan)

    response = ShelfReadingScanResponse.model_validate(scan)
    response.barcode = copy.barcode
    response.catalog_title = copy.catalog_item.title if copy.catalog_item else None
    response.catalog_author = copy.catalog_item.author if copy.catalog_item else None
    return response


@router.get(
    "/sessions/{session_id}/scans", response_model=ShelfReadingScanListResponse
)
async def list_session_scans(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all scans for a shelf reading session."""
    await require_staff(current_user)

    # Verify session exists
    session_result = await db.execute(
        select(ShelfReadingSession).where(ShelfReadingSession.id == session_id)
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )

    scans = await ShelfReadingService.get_session_scans(db, session_id)

    items = []
    for scan in scans:
        item_dict = ShelfReadingScanResponse.model_validate(scan).model_dump()
        if scan.item_copy:
            item_dict["barcode"] = scan.item_copy.barcode
            if scan.item_copy.catalog_item:
                item_dict["catalog_title"] = scan.item_copy.catalog_item.title
                item_dict["catalog_author"] = scan.item_copy.catalog_item.author
        items.append(item_dict)

    return ShelfReadingScanListResponse(
        items=items,
        total=len(items),
        session_accuracy=session.accuracy_percentage,
    )


