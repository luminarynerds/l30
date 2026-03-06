"""Indie Audiobooks API - Wrapper routes for frontend compatibility.

Routes audiobook borrowing to /indie/audiobooks/* paths.
Internally delegates to /indie/lending endpoints.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..auth import get_current_user

router = APIRouter(prefix="/indie/audiobooks", tags=["indie-audiobooks"])


@router.get("/borrows/active")
async def get_active_audiobook_borrows(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's active audiobook borrows (wrapper to /indie/lending/borrows/active)."""
    from .lending import get_active_borrows
    return await get_active_borrows(current_user=current_user, db=db)
