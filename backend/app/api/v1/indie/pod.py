"""Print-on-Demand API endpoints for Indie Vault."""

import hashlib
import hmac
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....models.pod_order import PodOrderStatus
from ....models.user import User, UserRole
from ....schemas.pod import (
    CostEstimateResponse,
    PodAvailabilityResponse,
    PodConfigCreate,
    PodConfigResponse,
    PodConfigUpdate,
    PodOrderCreate,
    PodOrderDetailResponse,
    PodOrderResponse,
    RevenueReportResponse,
    ShippingEstimateRequest,
    ShippingEstimateResponse,
)
from ....services.lulu_errors import LuluError, LuluUnavailable, LuluValidationError
from ....services.pod_service import get_pod_service, PodService
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/pod", tags=["indie-pod"])


# ============================================================================
# Author Endpoints
# ============================================================================

@router.post("/config", response_model=PodConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_pod_config(
    config: PodConfigCreate,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Create POD config for a title (author only)."""
    tc = await svc.configure_title(current_user.id, config)
    return tc


@router.put("/config/{config_id}", response_model=PodConfigResponse)
async def update_pod_config(
    config_id: int,
    updates: PodConfigUpdate,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Update POD config (author only)."""
    tc = await svc.update_title_config(config_id, current_user.id, updates)
    if not tc:
        raise HTTPException(status_code=404, detail=error_detail("POD_CONFIG_NOT_FOUND"))
    return tc


@router.post("/config/{config_id}/cover", response_model=dict)
async def upload_pod_cover(
    config_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Upload full-wrap cover file for a POD title."""
    path = await svc.upload_cover(config_id, current_user.id, file)
    if not path:
        raise HTTPException(status_code=404, detail=error_detail("POD_CONFIG_NOT_FOUND"))
    return {"cover_file_url": path}


@router.get("/config/{config_id}/cost-estimate", response_model=CostEstimateResponse)
async def get_cost_estimate(
    config_id: int,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Get print cost estimate from Lulu."""
    try:
        result = await svc.get_cost_estimate(config_id, current_user.id)
    except LuluError as e:
        raise HTTPException(status_code=502, detail=error_detail("LULU_UNAVAILABLE"))
    if not result:
        raise HTTPException(status_code=404, detail=error_detail("POD_CONFIG_NOT_FOUND"))
    if "error" in result:
        raise HTTPException(status_code=400, detail=error_detail("POD_PAGE_COUNT_REQUIRED"))
    return result


@router.post("/config/{config_id}/publish", response_model=PodConfigResponse)
async def publish_to_lulu(
    config_id: int,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Create Lulu printable and enable ordering."""
    try:
        tc = await svc.create_lulu_printable(config_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"code": "POD_PUBLISH_ERROR", "message": str(e)})
    except LuluError:
        raise HTTPException(status_code=502, detail=error_detail("LULU_UNAVAILABLE"))
    if not tc:
        raise HTTPException(status_code=404, detail=error_detail("POD_CONFIG_NOT_FOUND"))
    return tc


@router.get("/my-titles", response_model=list[PodConfigResponse])
async def list_author_pod_titles(
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """List author's POD-enabled titles."""
    return await svc.get_author_titles(current_user.id)


# ============================================================================
# Patron Endpoints
# ============================================================================

@router.get("/book/{ebook_id}", response_model=PodAvailabilityResponse)
async def get_pod_availability(
    ebook_id: int,
    svc: PodService = Depends(get_pod_service),
):
    """Get POD availability and price for a title."""
    try:
        tc = await svc.get_pod_availability(ebook_id)
    except Exception:
        # POD tables may not exist yet (feature not fully deployed)
        tc = None
    if not tc:
        return PodAvailabilityResponse(available=False)
    return PodAvailabilityResponse(
        available=True,
        binding_type=tc.binding_type,
        list_price_cents=tc.list_price_cents,
        currency=tc.currency,
    )


@router.post("/book/{ebook_id}/shipping-estimate", response_model=ShippingEstimateResponse)
async def calculate_shipping(
    ebook_id: int,
    body: ShippingEstimateRequest,
    svc: PodService = Depends(get_pod_service),
):
    """Calculate shipping for an address."""
    tc = await svc.get_pod_availability(ebook_id)
    if not tc:
        raise HTTPException(status_code=404, detail=error_detail("POD_NOT_AVAILABLE"))

    address = {
        "name": body.shipping.name,
        "street1": body.shipping.address_1,
        "street2": body.shipping.address_2 or "",
        "city": body.shipping.city,
        "state_code": body.shipping.state or "",
        "postcode": body.shipping.postal_code,
        "country_code": body.shipping.country,
    }
    try:
        result = await svc.get_price_and_shipping(tc.id, address)
    except LuluError:
        raise HTTPException(status_code=502, detail=error_detail("LULU_UNAVAILABLE"))
    if not result:
        raise HTTPException(status_code=404, detail=error_detail("POD_NOT_AVAILABLE"))
    return result


@router.post("/order", response_model=PodOrderResponse, status_code=status.HTTP_201_CREATED)
async def create_pod_order(
    body: PodOrderCreate,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Create a POD order and return order details for Stripe checkout."""
    shipping = body.shipping.model_dump()
    shipping["name"] = body.shipping.name
    shipping["address_1"] = body.shipping.address_1
    shipping["address_2"] = body.shipping.address_2
    shipping["postal_code"] = body.shipping.postal_code

    try:
        order = await svc.create_order(current_user.id, body.ebook_id, shipping)
    except LuluError:
        raise HTTPException(status_code=502, detail=error_detail("LULU_UNAVAILABLE"))
    if not order:
        raise HTTPException(status_code=404, detail=error_detail("POD_NOT_AVAILABLE"))
    return order


@router.get("/orders", response_model=list[PodOrderResponse])
async def list_patron_orders(
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """List patron's POD orders."""
    return await svc.get_patron_orders(current_user.id)


@router.get("/orders/{order_id}", response_model=PodOrderDetailResponse)
async def get_order_detail(
    order_id: int,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """Get order detail with tracking info."""
    order = await svc.get_order(order_id)
    if not order or order.user_id != current_user.id:
        # Allow admins to view any order
        if not order or current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
            raise HTTPException(status_code=404, detail=error_detail("POD_ORDER_NOT_FOUND"))
    return order


# ============================================================================
# Webhook Endpoints
# ============================================================================

@router.post("/webhooks/lulu", status_code=status.HTTP_200_OK)
async def lulu_webhook(
    request: Request,
    svc: PodService = Depends(get_pod_service),
):
    """Handle Lulu status update webhooks."""
    settings = get_settings()
    body = await request.body()

    # Verify webhook signature
    if settings.lulu_webhook_secret:
        signature = request.headers.get("x-lulu-signature", "")
        if not signature:
            raise HTTPException(status_code=401, detail=error_detail("MISSING_WEBHOOK_SIGNATURE"))
        expected = hmac.new(
            settings.lulu_webhook_secret.encode(), body, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise HTTPException(status_code=401, detail=error_detail("INVALID_WEBHOOK_SIGNATURE"))
    else:
        logger.error("Webhook secret not configured — rejecting unverified request")
        raise HTTPException(status_code=503, detail=error_detail("WEBHOOK_NOT_CONFIGURED"))

    import json
    payload = json.loads(body)
    await svc.handle_lulu_webhook(payload)
    return {"status": "ok"}


@router.post("/webhooks/stripe-pod", status_code=status.HTTP_200_OK)
async def stripe_pod_webhook(
    request: Request,
    svc: PodService = Depends(get_pod_service),
):
    """Handle Stripe payment confirmation for POD orders."""
    settings = get_settings()
    body = await request.body()

    # Verify Stripe webhook signature
    if settings.stripe_pod_webhook_secret:
        signature = request.headers.get("stripe-signature", "")
        if not signature:
            raise HTTPException(status_code=401, detail=error_detail("MISSING_STRIPE_SIGNATURE"))
        expected = hmac.new(
            settings.stripe_pod_webhook_secret.encode(), body, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(status_code=401, detail=error_detail("INVALID_WEBHOOK_SIGNATURE"))
    else:
        logger.error("Webhook secret not configured — rejecting unverified request")
        raise HTTPException(status_code=503, detail=error_detail("WEBHOOK_NOT_CONFIGURED"))

    import json
    event = json.loads(body)
    await svc.handle_stripe_webhook(event)
    return {"status": "ok"}


# ============================================================================
# Admin Endpoints
# ============================================================================

@router.get("/admin/orders", response_model=list[PodOrderResponse])
async def admin_list_orders(
    status_filter: Optional[PodOrderStatus] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """List all POD orders (admin only)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail=error_detail("ADMIN_REQUIRED"))
    return await svc.get_all_orders(status_filter=status_filter, limit=limit, offset=offset)


@router.get("/admin/revenue", response_model=RevenueReportResponse)
async def admin_revenue_report(
    days: int = 30,
    current_user: User = Depends(get_current_user),
    svc: PodService = Depends(get_pod_service),
):
    """POD revenue dashboard (admin only)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail=error_detail("ADMIN_REQUIRED"))
    return await svc.get_revenue_report(days=days)
