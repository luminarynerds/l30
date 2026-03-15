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


@router.post("/emergency-messages", response_model=SignageEmergencyMessageResponse, status_code=status.HTTP_201_CREATED)
async def create_emergency_message(
    request: SignageEmergencyMessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create an emergency message (overrides all content)."""
    service = SignageEmergencyService(db)
    message = await service.create_emergency_message(
        message_title=request.message_title,
        message_content=request.message_content,
        display_id=request.display_id,
        applies_to_all=request.applies_to_all,
        message_type=request.message_type,
        background_color=request.background_color,
        text_color=request.text_color,
        flash_enabled=request.flash_enabled,
        sound_alert_enabled=request.sound_alert_enabled,
        user_id=current_user.id,
    )
    await db.commit()
    return message


@router.get("/emergency-messages")
async def get_active_emergency_messages(
    display_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get active emergency messages."""
    service = SignageEmergencyService(db)
    messages = await service.get_active_emergency_messages(display_id)
    return {"messages": messages}


@router.post("/emergency-messages/{message_id}/deactivate")
async def deactivate_emergency_message(
    message_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Deactivate an emergency message."""
    service = SignageEmergencyService(db)
    message = await service.deactivate_emergency_message(message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    await db.commit()
    return {"status": "deactivated", "message_id": message.id}


