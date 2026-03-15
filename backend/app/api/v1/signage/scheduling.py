from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field
from ....core.database import get_db
from ....models import User
from ..dependencies import get_current_user, require_staff, require_admin, require_director
from ....services.signage_service import *

router = APIRouter()

from .common import *

# ============================================================================


@router.post("/schedules", response_model=SignageScheduleResponse, status_code=status.HTTP_201_CREATED)
async def schedule_content(
    request: SignageScheduleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Schedule content on a display."""
    service = SignageScheduleService(db)
    schedule = await service.schedule_content(
        display_id=request.display_id,
        content_id=request.content_id,
        start_datetime=request.start_datetime,
        end_datetime=request.end_datetime,
        schedule_type=request.schedule_type,
        event_id=request.event_id,
        display_priority=request.display_priority,
        user_id=current_user.id,
    )
    await db.commit()
    return schedule


@router.get("/schedules/{display_id}", response_model=dict)
async def get_display_schedule(
    display_id: int,
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get schedules for a display."""
    service = SignageScheduleService(db)
    schedules = await service.list_schedules_for_display(display_id, is_active)
    return {"display_id": display_id, "schedules": schedules}


@router.get("/displays/{display_id}/current-content")
async def get_current_content(
    display_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get the currently active content for a display."""
    service = SignageScheduleService(db)
    content = await service.get_active_content_for_display(display_id)
    if not content:
        return {"display_id": display_id, "current_content": None}
    return {
        "display_id": display_id,
        "current_content": {
            "id": content.id,
            "title": content.title,
            "html_content": content.html_content,
            "display_duration_seconds": content.display_duration_seconds,
        },
    }


@router.put("/schedules/{schedule_id}", response_model=SignageScheduleResponse)
async def update_schedule(
    schedule_id: int,
    request: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update a schedule."""
    service = SignageScheduleService(db)
    schedule = await service.update_schedule(schedule_id, **request)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    await db.commit()
    return schedule


@router.delete("/schedules/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_schedule(
    schedule_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete a schedule."""
    service = SignageScheduleService(db)
    if not await service.delete_schedule(schedule_id):
        raise HTTPException(status_code=404, detail="Schedule not found")
    await db.commit()


