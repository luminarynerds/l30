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


class SignageEventPromotionCreate(BaseModel):
    """Create an event promotion."""

    event_id: int
    content_id: int
    display_id: Optional[int] = None
    promotion_start: Optional[datetime] = None
    promotion_end: Optional[datetime] = None
    auto_schedule: bool = True
    priority: int = 50


class SignageEventPromotionUpdate(BaseModel):
    """Update an event promotion."""

    display_id: Optional[int] = None
    promotion_start: Optional[datetime] = None
    promotion_end: Optional[datetime] = None
    auto_schedule: Optional[bool] = None
    priority: Optional[int] = None


class SignageEventPromotionResponse(BaseModel):
    """Event promotion response."""

    id: int
    event_id: int
    content_id: int
    display_id: Optional[int] = None
    promotion_start: Optional[datetime] = None
    promotion_end: Optional[datetime] = None
    auto_schedule: bool
    priority: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Branch Content Schemas
# ============================================================================


class SignageBranchContentCreate(BaseModel):
    """Create branch-specific content."""

    branch_id: int
    content_id: int
    override_content: Optional[str] = None
    is_localized: bool = False
    display_priority: int = 100


class SignageBranchContentUpdate(BaseModel):
    """Update branch content."""

    override_content: Optional[str] = None
    is_localized: Optional[bool] = None
    display_priority: Optional[int] = None


class SignageBranchContentResponse(BaseModel):
    """Branch content response."""

    id: int
    branch_id: int
    content_id: int
    override_content: Optional[str] = None
    is_localized: bool
    display_priority: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Event Promotion Endpoints
# ============================================================================


@router.post("/event-promotions", response_model=SignageEventPromotionResponse, status_code=status.HTTP_201_CREATED)
async def create_event_promotion(
    request: SignageEventPromotionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create an event promotion linking an event to signage content."""
    service = SignageEventPromotionService(db)
    promotion = await service.create_promotion(
        event_id=request.event_id,
        content_id=request.content_id,
        display_id=request.display_id,
        promotion_start=request.promotion_start,
        promotion_end=request.promotion_end,
        auto_schedule=request.auto_schedule,
        priority=request.priority,
        user_id=current_user.id,
    )
    await db.commit()
    return promotion


@router.get("/event-promotions/{promotion_id}", response_model=SignageEventPromotionResponse)
async def get_event_promotion(
    promotion_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get an event promotion by ID."""
    service = SignageEventPromotionService(db)
    promotion = await service.get_promotion(promotion_id)
    if not promotion:
        raise HTTPException(status_code=404, detail="Event promotion not found")
    return promotion


@router.get("/event-promotions", response_model=dict)
async def list_event_promotions(
    event_id: Optional[int] = Query(None),
    display_id: Optional[int] = Query(None),
    is_active: Optional[bool] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List event promotions with optional filtering."""
    service = SignageEventPromotionService(db)
    promotions, total = await service.list_promotions(
        event_id=event_id,
        display_id=display_id,
        is_active=is_active,
        limit=limit,
        offset=offset,
    )
    return {"promotions": promotions, "total": total, "limit": limit, "offset": offset}


@router.get("/events/{event_id}/promotions", response_model=dict)
async def get_promotions_for_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all active promotions for a specific event."""
    service = SignageEventPromotionService(db)
    promotions = await service.get_promotions_for_event(event_id)
    return {"event_id": event_id, "promotions": promotions}


@router.put("/event-promotions/{promotion_id}", response_model=SignageEventPromotionResponse)
async def update_event_promotion(
    promotion_id: int,
    request: SignageEventPromotionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update an event promotion."""
    service = SignageEventPromotionService(db)
    updates = {k: v for k, v in request.dict().items() if v is not None}
    promotion = await service.update_promotion(promotion_id, **updates)
    if not promotion:
        raise HTTPException(status_code=404, detail="Event promotion not found")
    await db.commit()
    return promotion


@router.post("/event-promotions/{promotion_id}/deactivate")
async def deactivate_event_promotion(
    promotion_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Deactivate an event promotion."""
    service = SignageEventPromotionService(db)
    promotion = await service.deactivate_promotion(promotion_id)
    if not promotion:
        raise HTTPException(status_code=404, detail="Event promotion not found")
    await db.commit()
    return {"status": "deactivated", "promotion_id": promotion.id}


@router.delete("/event-promotions/{promotion_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event_promotion(
    promotion_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete an event promotion."""
    service = SignageEventPromotionService(db)
    if not await service.delete_promotion(promotion_id):
        raise HTTPException(status_code=404, detail="Event promotion not found")
    await db.commit()


