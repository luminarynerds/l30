"""Digital Access Card (Indie Vault) purchase endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .auth import get_current_user
from ...models.user import User
from ...services.digital_access_service import DigitalAccessService

router = APIRouter(prefix="/indie/digital-access", tags=["digital-access"])
service = DigitalAccessService()


@router.post("/purchase", response_model=dict)
async def purchase_digital_access(
    ebook_id: int,
    utm_source: str = None,
    utm_medium: str = None,
    utm_campaign: str = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Purchase a digital access card for an ebook ($20)."""
    try:
        order = await service.create_order(db, user_id=current_user.id, ebook_id=ebook_id)
        # Auto-approve for now (Stripe integration comes later)
        order = await service.approve_order(db, order_id=order.id, approved_by_id=current_user.id)

        # Auto-issue collectible card (Task 21)
        collectible = None
        try:
            from ...models.indie_author import IndieEbook
            from ...services.collectible_card_service import issue_card
            ebook_result = await db.execute(
                select(IndieEbook).where(IndieEbook.id == ebook_id)
            )
            ebook = ebook_result.scalar_one_or_none()
            if ebook:
                collectible = await issue_card(
                    db,
                    ebook=ebook,
                    owner_id=current_user.id,
                    order_id=order.id,
                )
        except Exception:
            pass  # Card issuance failure shouldn't block purchase

        await db.commit()

        return {
            "order_number": order.order_number,
            "card_number": order.card.card_number if hasattr(order, 'card') and order.card else None,
            "collectible_card_serial": collectible.serial_number if collectible else None,
            "amount": order.amount,
            "status": order.status.value,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/my-cards", response_model=dict)
async def get_my_digital_cards(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's digital access cards."""
    cards, total = await service.get_user_cards(db, user_id=current_user.id, page=page, page_size=page_size)
    return {
        "cards": [
            {
                "card_number": c.card_number,
                "ebook_id": c.ebook_id,
                "status": c.status.value,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
                "access_count": c.access_count,
            }
            for c in cards
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
