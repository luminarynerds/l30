"""Joy Capture API"""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ...core.database import get_db
from .dependencies import require_staff, require_admin, get_current_user
from ...models.joy_capture import BrightSpot, JoyJarEntry, JoyVisibility, MoodType, PatronThankYou
from ...models.user import User

router = APIRouter()

@router.post("/staff/bright-spots")
async def log_bright_spot(
    description: str,
    mood: MoodType = MoodType.DELIGHTFUL,
    visibility: JoyVisibility = JoyVisibility.TEAM,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    spot = BrightSpot(
        organization_id=current_user.organization_id,
        user_id=current_user.id,
        description=description,
        mood=mood,
        visibility=visibility,
    )
    db.add(spot)
    await db.commit()
    return {"message": "Bright spot captured!"}

@router.post("/staff/patron-thank-yous")
async def log_thank_you(
    message: str,
    patron_name: str = None,
    can_share: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    thank_you = PatronThankYou(
        organization_id=current_user.organization_id,
        staff_id=current_user.id,
        patron_name=patron_name,
        message=message,
        can_share=can_share,
    )
    db.add(thank_you)
    await db.commit()
    return {"message": "Thank you archived!"}

@router.post("/staff/joy-jar")
async def add_joy_jar_entry(
    entry_text: str,
    is_anonymous: bool = False,
    mood: MoodType = MoodType.GRATEFUL,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    entry = JoyJarEntry(
        organization_id=current_user.organization_id,
        user_id=None if is_anonymous else current_user.id,
        entry_text=entry_text,
        is_anonymous=is_anonymous,
        mood=mood,
    )
    db.add(entry)
    await db.commit()
    return {"message": "Joy captured!"}

@router.get("/staff/bright-spots")
async def get_bright_spots(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    result = await db.execute(
        select(BrightSpot).where(BrightSpot.organization_id == current_user.organization_id).order_by(BrightSpot.created_at.desc()).limit(20)
    )
    spots = result.scalars().all()
    return {"bright_spots": [{"id": s.id, "description": s.description, "mood": s.mood, "created_at": s.created_at.isoformat()} for s in spots]}
