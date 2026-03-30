"""
Indie Ebook Procurement API

Staff endpoints for purchasing indie ebook copies from LiberLibrary.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ...models.user import User
from ...services.liberlibrary_client import get_liberlibrary_client
from ...services.liberlibrary_errors import LiberLibraryError, LiberLibraryUnavailable
from .auth import get_current_user
from ._core.indie_auth import check_indie_admin
from .indie.error_codes import error_detail, PAGE_DEFAULT, PAGE_SIZE_DEFAULT

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/procurement", tags=["indie-procurement"])



class PurchaseRequest(BaseModel):
    ebook_id: int
    copies: int
    po_number: str | None = None


@router.get("/catalog")
async def browse_available(
    q: Optional[str] = None,
    page: int = PAGE_DEFAULT,
    per_page: int = PAGE_SIZE_DEFAULT,
    current_user: User = Depends(get_current_user),
):
    """Browse indie titles available for purchase."""
    check_indie_admin(current_user)
    client = get_liberlibrary_client()
    try:
        return await client.search_catalog(
            query=q,
            filters={"source_type": "indie"},
            page=page,
            per_page=per_page,
        )
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail=error_detail("LIBERLIBRARY_UNAVAILABLE"))
    except LiberLibraryError as e:
        logger.error(f"Procurement catalog error: {e}")
        raise HTTPException(status_code=502, detail=error_detail("PROCUREMENT_ERROR"))


@router.post("/purchase")
async def purchase_copies(
    req: PurchaseRequest,
    current_user: User = Depends(get_current_user),
):
    """Purchase copies of an indie ebook. Creates order and auto-confirms."""
    check_indie_admin(current_user)
    if req.copies < 1 or req.copies > 10:
        raise HTTPException(status_code=400, detail=error_detail("INVALID_COPY_COUNT"))

    client = get_liberlibrary_client()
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
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail=error_detail("LIBERLIBRARY_UNAVAILABLE"))
    except LiberLibraryError as e:
        logger.error(f"Purchase error: {e}")
        raise HTTPException(status_code=502, detail=f"Purchase failed: {e}")


@router.get("/history")
async def purchase_history(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
):
    """Get library's purchase history from LiberLibrary."""
    check_indie_admin(current_user)
    client = get_liberlibrary_client()
    try:
        return await client.get_order_history(page=page, page_size=page_size)
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail=error_detail("LIBERLIBRARY_UNAVAILABLE"))
    except LiberLibraryError as e:
        logger.error(f"History error: {e}")
        raise HTTPException(status_code=502, detail=error_detail("PROCUREMENT_ERROR"))
