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


@router.get("/status")
async def signage_system_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get overall signage system status."""
    service = SignageService(db)
    displays, total = await service.list_displays(limit=1000, offset=0)

    online_count = sum(1 for d in displays if d.is_online)
    offline_count = total - online_count

    return {
        "total_displays": total,
        "online_displays": online_count,
        "offline_displays": offline_count,
        "system_status": "operational" if online_count > 0 else "degraded",
    }


