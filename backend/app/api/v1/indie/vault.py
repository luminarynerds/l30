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

from fastapi import APIRouter, Depends, HTTPException, Query
from starlette import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....models.user import User, UserRole
from ....schemas.digital_access import (
    OrderCreate, OrderResponse, OrderListResponse,
    CardResponse, CardListResponse,
    RevenueResponse, OrderApproveResponse
)
from ....services.digital_access_service import get_digital_access_service
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....utils.patron_hash import generate_patron_hash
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client.create_vault_order(body.ebook_id, patron_hash)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))
        except MetisLibValidationError as e:
            raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client.get_patron_orders(patron_hash, page=page, per_page=page_size)
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client.get_patron_cards(patron_hash, page=page, per_page=page_size)
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        service = get_digital_access_service()
        try:
            cards, total = await service.get_user_cards(db, current_user.id, page, page_size)
        except ValueError as e:
            raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

        return CardListResponse(
            items=[CardResponse.model_validate(c) for c in cards],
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
