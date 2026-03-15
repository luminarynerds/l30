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


@router.post("/displays", response_model=SignageDisplayResponse, status_code=status.HTTP_201_CREATED)
async def create_signage_display(
    request: SignageDisplayCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create a new signage display."""
    service = SignageService(db)
    display = await service.create_display(
        name=request.name,
        location_description=request.location_description,
        display_type=request.display_type,
        branch_id=request.branch_id,
        device_identifier=request.device_identifier,
        mac_address=request.mac_address,
        width_pixels=request.width_pixels,
        height_pixels=request.height_pixels,
        brightness_level=request.brightness_level,
        refresh_interval_seconds=request.refresh_interval_seconds,
        user_id=current_user.id,
    )
    await db.commit()
    return display


@router.get("/displays/{display_id}", response_model=SignageDisplayResponse)
async def get_display(
    display_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a signage display by ID."""
    service = SignageService(db)
    display = await service.get_display(display_id)
    if not display:
        raise HTTPException(status_code=404, detail="Display not found")
    return display


@router.get("/displays", response_model=dict)
async def list_displays(
    status: Optional[str] = Query(None),
    branch_id: Optional[int] = Query(None),
    display_type: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List signage displays with optional filtering."""
    service = SignageService(db)
    displays, total = await service.list_displays(
        status=status,
        branch_id=branch_id,
        display_type=display_type,
        limit=limit,
        offset=offset,
    )
    return {"displays": displays, "total": total, "limit": limit, "offset": offset}


@router.put("/displays/{display_id}", response_model=SignageDisplayResponse)
async def update_display(
    display_id: int,
    request: SignageDisplayUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update a signage display."""
    service = SignageService(db)
    updates = {k: v for k, v in request.dict().items() if v is not None}
    display = await service.update_display(display_id, **updates)
    if not display:
        raise HTTPException(status_code=404, detail="Display not found")
    await db.commit()
    return display


@router.delete("/displays/{display_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_display(
    display_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete a signage display."""
    service = SignageService(db)
    if not await service.delete_display(display_id):
        raise HTTPException(status_code=404, detail="Display not found")
    await db.commit()


@router.post("/displays/{display_id}/heartbeat")
async def record_heartbeat(
    display_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Record a heartbeat from a display device."""
    service = SignageService(db)
    display = await service.record_heartbeat(display_id)
    if not display:
        raise HTTPException(status_code=404, detail="Display not found")
    await db.commit()
    return {"status": "ok", "is_online": display.is_online}


