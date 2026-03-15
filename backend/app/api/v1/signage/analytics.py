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


@router.post("/analytics/event")
async def record_analytics_event(
    display_id: int = Query(...),
    content_id: int = Query(...),
    event_type: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """Record an analytics event from a display."""
    service = SignageAnalyticsService(db)
    await service.record_event(display_id, content_id, event_type)
    await db.commit()
    return {"status": "recorded"}


@router.get("/analytics/display/{display_id}", response_model=dict)
async def get_display_analytics(
    display_id: int,
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get analytics for a display."""
    service = SignageAnalyticsService(db)
    analytics = await service.get_display_analytics(display_id, days)
    return analytics


@router.get("/analytics/content/{content_id}", response_model=dict)
async def get_content_analytics(
    content_id: int,
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get performance analytics for content."""
    service = SignageAnalyticsService(db)
    analytics = await service.get_content_performance(content_id, days)
    return analytics


