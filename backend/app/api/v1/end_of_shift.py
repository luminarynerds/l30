"""End-of-Shift Checklist API"""
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ...core.database import get_db
from .dependencies import require_staff, require_admin, get_current_user
from ...models.end_of_shift import DailyWin, ShiftChecklistSession
from ...models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()

@router.post("/staff/shift-sessions")
async def create_shift_session(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    session = ShiftChecklistSession(
        organization_id=current_user.organization_id,
        staff_id=current_user.id,
        shift_date=utc_now(),
        total_items=5,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return {"session_id": session.id}

@router.post("/staff/daily-wins")
async def log_daily_win(
    win_description: str,
    is_public: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    win = DailyWin(
        organization_id=current_user.organization_id,
        staff_id=current_user.id,
        win_description=win_description,
        is_public=is_public,
    )
    db.add(win)
    await db.commit()
    return {"message": "Daily win logged"}

@router.get("/staff/daily-wins")
async def get_daily_wins(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    result = await db.execute(
        select(DailyWin).where(DailyWin.staff_id == current_user.id).order_by(DailyWin.win_date.desc()).limit(20)
    )
    wins = result.scalars().all()
    return {"wins": [{"id": w.id, "description": w.win_description, "date": w.win_date.isoformat()} for w in wins]}
