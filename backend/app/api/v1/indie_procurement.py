"""
Indie Ebook Procurement API

Staff endpoints for purchasing indie ebook copies from MetisLib.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ...models.user import User, UserRole
from ...services.metislib_client import get_metislib_client
from ...services.metislib_errors import MetisLibError, MetisLibUnavailable
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/procurement", tags=["indie-procurement"])


def _require_staff(user: User):
    if user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF):
        raise HTTPException(status_code=403, detail="Staff access required")


class PurchaseRequest(BaseModel):
    ebook_id: int
    copies: int
    po_number: str | None = None


@router.get("/catalog")
async def browse_available(
    q: Optional[str] = None,
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
):
    """Browse indie titles available for purchase."""
    _require_staff(current_user)
    client = get_metislib_client()
    try:
        return await client.search_catalog(
            query=q,
            filters={"source_type": "indie"},
            page=page,
            per_page=per_page,
        )
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"Procurement catalog error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching catalog")


@router.post("/purchase")
async def purchase_copies(
    req: PurchaseRequest,
    current_user: User = Depends(get_current_user),
):
    """Purchase copies of an indie ebook. Creates order and auto-confirms."""
    _require_staff(current_user)
    if req.copies < 1 or req.copies > 10:
        raise HTTPException(status_code=400, detail="Copies must be between 1 and 10")

    client = get_metislib_client()
    try:
        order = await client.create_order(
            ebook_id=req.ebook_id,
            copies=req.copies,
            po_number=req.po_number,
        )
        confirmation = await client.confirm_order(order["order_number"])

        return {
            "order_number": order["order_number"],
            "copies": order["copies"],
            "price_per_copy": order["price_per_copy"],
            "amount": order["amount"],
            "po_number": req.po_number,
            "status": confirmation["status"],
            "copies_owned": confirmation["copies_owned"],
            "purchased_by": current_user.email,
        }
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"Purchase error: {e}")
        raise HTTPException(status_code=502, detail=f"Purchase failed: {e}")


@router.get("/history")
async def purchase_history(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
):
    """Get library's purchase history from MetisLib."""
    _require_staff(current_user)
    client = get_metislib_client()
    try:
        return await client.get_order_history(page=page, page_size=page_size)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"History error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching history")
