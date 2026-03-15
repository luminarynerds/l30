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


@router.post("/wayfinding/nodes", response_model=SignageWayfinderNodeResponse, status_code=status.HTTP_201_CREATED)
async def create_wayfinding_node(
    request: SignageWayfinderNodeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create a wayfinding node for directory displays."""
    service = SignageWayfinderService(db)
    node = await service.create_wayfinder_node(
        location_name=request.location_name,
        display_id=request.display_id,
        location_type=request.location_type,
        floor_number=request.floor_number,
        services_available=request.services_available,
        room_info=request.room_info,
        user_id=current_user.id,
    )
    await db.commit()
    return node


@router.get("/wayfinding/nodes", response_model=dict)
async def list_wayfinding_nodes(
    floor_number: Optional[int] = Query(None),
    location_type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List wayfinding nodes."""
    service = SignageWayfinderService(db)
    nodes = await service.list_wayfinder_nodes(floor_number, location_type)
    return {"nodes": nodes}


@router.get("/wayfinding/nodes/{node_id}", response_model=SignageWayfinderNodeResponse)
async def get_wayfinding_node(
    node_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a wayfinding node."""
    service = SignageWayfinderService(db)
    node = await service.get_wayfinder_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    return node


