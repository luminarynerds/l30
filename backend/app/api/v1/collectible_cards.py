"""Collectible card API endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .auth import get_current_user
from ...models.user import User
from ...services.collectible_card_service import (
    get_user_cards,
    increment_print_count,
)

router = APIRouter(prefix="/indie/collectible-cards", tags=["collectible-cards"])


@router.get("/my-cards", response_model=dict)
async def get_my_collectible_cards(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's collectible cards."""
    cards, total = await get_user_cards(db, user_id=current_user.id, page=page, page_size=page_size)
    return {
        "cards": [
            {
                "id": c.id,
                "serial_number": c.serial_number,
                "cached_title": c.cached_title,
                "cached_author_name": c.cached_author_name,
                "cached_cover_url": c.cached_cover_url,
                "edition": c.edition.value,
                "is_signed": c.is_signed,
                "qr_url": c.qr_url,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
                "print_count": c.print_count,
            }
            for c in cards
        ],
        "total": total,
        "page": page,
    }


@router.post("/{card_id}/printed", response_model=dict)
async def record_card_printed(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record that a card was printed (for tracking)."""
    try:
        card = await increment_print_count(db, card_id)
        await db.commit()
        return {"print_count": card.print_count}
    except ValueError:
        raise HTTPException(status_code=404, detail="Card not found")
