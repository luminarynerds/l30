"""
Indie Vault - Digital Access Card System API Endpoints

Provides endpoints for:
- Creating and viewing digital access orders (patron)
- Viewing issued digital access cards (patron)
- Test/demo order approval without Stripe (any authenticated user)
- Admin order management and revenue dashboard

Revenue model: $20 fixed price
  - Stripe fee: 3.5% ($0.70)
  - Author share: 50% of net ($9.65)
  - Library share: 50% of net ($9.65)
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from starlette import status as http_status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone

from ....core.database import get_db
from ....models.user import User, UserRole
from ....models.digital_access import DigitalAccessCard, CardStatus
from ....models.indie_author import IndieEbook, EbookFormat
from ....schemas.digital_access import (
    OrderCreate, OrderResponse, OrderListResponse,
    CardResponse, CardListResponse,
    RevenueResponse, OrderApproveResponse
)
from ....services.digital_access_service import get_digital_access_service
from ....services.indie_ebook_service import get_file_service
from ....utils.range_response import create_range_response
from ....utils.ebook_checkout_log import log_ebook_event
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/vault", tags=["indie-vault"])


# ============================================================================
# Auth Helpers
# ============================================================================

async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require admin or super_admin role for vault management endpoints."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=http_status.HTTP_403_FORBIDDEN,
            detail=error_detail("ADMIN_REQUIRED")
        )
    return current_user


# ============================================================================
# Patron Order Endpoints
# ============================================================================

@router.post("/orders", response_model=OrderResponse, status_code=http_status.HTTP_201_CREATED)
async def create_order(
    body: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new digital access order for an ebook.

    Validates that the ebook exists, is approved, and the patron does not
    already hold an active access card for it. The order is created with
    PENDING status and awaits payment or manual approval.
    """
    service = get_digital_access_service()
    try:
        order = await service.create_order(db, current_user.id, body.ebook_id)
    except ValueError as e:
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    return OrderResponse.model_validate(order)


@router.get("/orders", response_model=OrderListResponse)
async def list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List the current patron's digital access orders.

    Returns a paginated list of orders sorted by creation date descending.
    Each order includes its associated card if one has been issued.
    """
    service = get_digital_access_service()
    try:
        orders, total = await service.get_user_orders(db, current_user.id, page, page_size)
    except ValueError as e:
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    return OrderListResponse(
        items=[OrderResponse.model_validate(o) for o in orders],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order_detail(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get details for a specific order belonging to the current patron.

    Returns the full order record including the linked card and ebook
    information. Returns 404 if the order does not exist or does not
    belong to the requesting user.
    """
    service = get_digital_access_service()
    order = await service.get_order_detail(db, order_id, current_user.id)
    if not order:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=error_detail("ORDER_NOT_FOUND")
        )
    return OrderResponse.model_validate(order)


# ============================================================================
# Patron Card Endpoints
# ============================================================================

@router.get("/cards", response_model=CardListResponse)
async def list_cards(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List the current patron's active digital access cards.

    Returns a paginated list of cards sorted by issue date descending.
    Only active cards are included; expired or revoked cards are excluded.
    """
    service = get_digital_access_service()
    try:
        cards, total = await service.get_user_cards(db, current_user.id, page, page_size)
    except ValueError as e:
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    card_responses = []
    for c in cards:
        resp = CardResponse.model_validate(c)
        if c.ebook:
            resp.ebook_title = c.ebook.title
        card_responses.append(resp)

    return CardListResponse(
        items=card_responses,
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get("/cards/{card_id}", response_model=CardResponse)
async def get_card_detail(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get details for a specific digital access card belonging to the current patron.

    Returns the full card record including linked ebook and order data.
    Returns 404 if the card does not exist or does not belong to the
    requesting user.
    """
    service = get_digital_access_service()
    card = await service.get_card_detail(db, card_id, current_user.id)
    if not card:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=error_detail("CARD_NOT_FOUND")
        )
    return CardResponse.model_validate(card)


@router.get("/cards/{card_id}/download")
async def download_vault_ebook(
    card_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Download an ebook using a digital access card.

    No download limits or expiration -- the patron owns perpetual access.
    Updates last_accessed_at and access_count on each download.
    """
    # Fetch card with ebook eagerly loaded, scoped to current user
    result = await db.execute(
        select(DigitalAccessCard)
        .options(selectinload(DigitalAccessCard.ebook))
        .where(
            DigitalAccessCard.id == card_id,
            DigitalAccessCard.user_id == current_user.id,
        )
    )
    card = result.scalar_one_or_none()

    if not card:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=error_detail("CARD_NOT_FOUND")
        )

    if card.status != CardStatus.ACTIVE:
        raise HTTPException(
            status_code=http_status.HTTP_403_FORBIDDEN,
            detail=error_detail("CARD_NOT_ACTIVE")
        )

    ebook = card.ebook
    if not ebook or not ebook.file_path:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=error_detail("FILE_NOT_FOUND")
        )

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)
    if not file_path:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail=error_detail("FILE_NOT_ON_SERVER")
        )

    # Update access tracking
    card.last_accessed_at = datetime.now(timezone.utc)
    card.access_count += 1
    await db.commit()

    # Determine content type
    content_types = {
        EbookFormat.PDF: "application/pdf",
        EbookFormat.EPUB: "application/epub+zip",
        EbookFormat.MOBI: "application/x-mobipocket-ebook",
        EbookFormat.AZW3: "application/vnd.amazon.ebook",
    }
    content_type = content_types.get(ebook.file_format, "application/octet-stream")
    safe_filename = f"{ebook.title.replace('/', '_')}.{ebook.file_format.value}"

    return await create_range_response(
        request=request,
        file_path=str(file_path),
        media_type=content_type,
        filename=safe_filename,
        include_etag=True
    )


# ============================================================================
# Test / Demo Endpoint
# ============================================================================

@router.post("/test/orders/{order_id}/approve", response_model=OrderApproveResponse)
async def test_approve_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Approve a pending order and issue a digital access card without payment.

    This endpoint exists for testing and demo purposes. It transitions a
    PENDING order to COMPLETED and creates an active DigitalAccessCard.
    Any authenticated user can call this endpoint during development.
    When Stripe integration is live, real approvals will happen via webhook.
    """
    service = get_digital_access_service()
    try:
        order = await service.approve_order(db, order_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Log the vault purchase event
    ebook_title = ""
    if order.ebook:
        ebook_title = order.ebook.title
    else:
        ebook_row = await db.execute(select(IndieEbook.title).where(IndieEbook.id == order.ebook_id))
        ebook_title = ebook_row.scalar_one_or_none() or ""
    await log_ebook_event(db, current_user.id, "vault", "purchase", ebook_title, source_ref_id=order.id)

    if not order.card:
        logger.error(
            "approve_order returned order %d without a card relationship loaded",
            order_id,
        )
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=error_detail("CARD_NOT_LOADED")
        )

    return OrderApproveResponse(
        order=OrderResponse.model_validate(order),
        card=CardResponse.model_validate(order.card),
    )


# ============================================================================
# Admin Endpoints
# ============================================================================

@router.get("/admin/orders", response_model=OrderListResponse)
async def admin_list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: str | None = Query(None, description="Filter by order status (pending, completed, failed)"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """List all digital access orders across all patrons (admin only).

    Supports optional filtering by order status. Returns a paginated list
    sorted by creation date descending with user, ebook, and card data
    eager-loaded.
    """
    service = get_digital_access_service()
    try:
        orders, total = await service.get_all_orders(db, page, page_size, status)
    except ValueError as e:
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    return OrderListResponse(
        items=[OrderResponse.model_validate(o) for o in orders],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get("/admin/revenue", response_model=RevenueResponse)
async def admin_revenue_summary(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get aggregated revenue summary for the digital access card program (admin only).

    Returns total revenue, Stripe fees, author payouts, library share,
    and order counts broken down by status.
    """
    service = get_digital_access_service()
    try:
        summary = await service.get_revenue_summary(db)
    except ValueError as e:
        logger.error("Failed to generate revenue summary: %s", e)
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

    return RevenueResponse(
        total_revenue=summary["total_revenue"],
        stripe_fees=summary["stripe_fees"],
        author_total=summary["author_total"],
        library_total=summary["library_total"],
        completed_orders=summary["completed_count"],
        pending_orders=summary["pending_count"],
        currency=summary["currency"],
    )
