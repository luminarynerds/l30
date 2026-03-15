from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import require_staff, require_admin, get_current_user, get_optional_user
from ....models.system_status import *
from ....models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()

from .common import *

@router.post("/system-status/auto-save", tags=["system-status"])
async def auto_save(
    request: AutoSaveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Auto-save work in progress.

    Everything is saved automatically so no one ever loses work.
    Replaces any existing auto-save for the same context.
    """
    # Check for existing auto-save for this context
    result = await db.execute(
        select(AutoSaveEntry).where(
            and_(
                AutoSaveEntry.user_id == current_user.id,
                AutoSaveEntry.context_type == request.context_type,
                AutoSaveEntry.context_id == request.context_id,
                AutoSaveEntry.recovered == False,
                AutoSaveEntry.expired == False,
            )
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        existing.saved_data = request.saved_data
        existing.saved_at = utc_now()
    else:
        entry = AutoSaveEntry(
            user_id=current_user.id,
            context_type=request.context_type,
            context_id=request.context_id,
            saved_data=request.saved_data,
        )
        db.add(entry)

    await db.commit()

    return {"message": "Auto-saved", "context_type": request.context_type}


@router.get("/system-status/auto-save/recover", tags=["system-status"])
async def recover_auto_saves(
    context_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Recover auto-saved work for the current user.

    After a crash or outage, users can recover exactly where they left off.
    """
    query = select(AutoSaveEntry).where(
        and_(
            AutoSaveEntry.user_id == current_user.id,
            AutoSaveEntry.recovered == False,
            AutoSaveEntry.expired == False,
        )
    )

    if context_type:
        query = query.where(AutoSaveEntry.context_type == context_type)

    result = await db.execute(query.order_by(desc(AutoSaveEntry.saved_at)))
    entries = result.scalars().all()

    return {
        "recoverable_items": [
            {
                "id": e.id,
                "context_type": e.context_type,
                "context_id": e.context_id,
                "saved_data": e.saved_data,
                "saved_at": e.saved_at.isoformat() if e.saved_at else None,
            }
            for e in entries
        ],
    }


@router.post("/system-status/auto-save/{entry_id}/mark-recovered", tags=["system-status"])
async def mark_auto_save_recovered(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark an auto-save entry as recovered (already restored by the user)."""
    result = await db.execute(
        select(AutoSaveEntry).where(
            and_(
                AutoSaveEntry.id == entry_id,
                AutoSaveEntry.user_id == current_user.id,
            )
        )
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="Auto-save entry not found")

    entry.recovered = True
    entry.recovered_at = utc_now()
    await db.commit()

    return {"message": "Auto-save marked as recovered", "entry_id": entry_id}


# ---------------------------------------------------------------------------
# Graceful degradation info
# ---------------------------------------------------------------------------

