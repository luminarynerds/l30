"""Indie Ebooks API - Wrapper routes for frontend compatibility.

Routes patched ebook borrowing to /indie/ebooks/* paths.
Internally delegates to /indie/lending and /indie/content endpoints.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..auth import get_current_user

router = APIRouter(prefix="/indie/ebooks", tags=["indie-ebooks"])


@router.get("/mine")
async def get_my_ebooks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's borrowed ebooks (wrapper to /indie/lending/borrows/active)."""
    from .lending import get_active_borrows
    return await get_active_borrows(current_user=current_user, db=db)
