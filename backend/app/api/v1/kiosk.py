# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Self-checkout kiosk API endpoints.

Provides a simplified checkout/checkin flow for unattended kiosk devices.
Kiosks authenticate via device token (X-Kiosk-Token header), not patron
credentials. Patron identification is by barcode scan only.
"""

import secrets
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.logging import get_logger
from ...core.rate_limit import limiter
from ...core.security import hash_password, verify_password
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.kiosk_device import KioskDevice
from ...models.user import User
from ...services.checkout_service import create_checkout, return_checkout, send_pending_hold_notification
from .dependencies import require_admin

logger = get_logger(__name__)

router = APIRouter(prefix="/kiosk", tags=["kiosk"])

# In-memory session store: device_id -> last_activity_timestamp
_kiosk_sessions: dict[int, float] = {}

SESSION_TIMEOUT_SECONDS = 60


# =============================================================================
# Schemas
# =============================================================================


class PatronLookupRequest(BaseModel):
    barcode: str = Field(..., min_length=1, max_length=100)


class PatronLookupResponse(BaseModel):
    first_name: str
    items_checked_out: int
    holds_ready: int


class CheckoutRequest(BaseModel):
    patron_barcode: str = Field(..., min_length=1, max_length=100)
    item_barcode: str = Field(..., min_length=1, max_length=100)


class CheckoutResponse(BaseModel):
    success: bool
    title: Optional[str] = None
    due_date: Optional[datetime] = None
    message: Optional[str] = None


class CheckinRequest(BaseModel):
    item_barcode: str = Field(..., min_length=1, max_length=100)


class CheckinResponse(BaseModel):
    success: bool
    title: Optional[str] = None
    message: Optional[str] = None


class SessionStatusResponse(BaseModel):
    active: bool
    seconds_remaining: Optional[int] = None


class KioskDeviceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    location: Optional[str] = Field(None, max_length=200)


class KioskDeviceResponse(BaseModel):
    id: int
    name: str
    location: Optional[str]
    is_active: bool
    created_at: datetime
    token: Optional[str] = None

    class Config:
        from_attributes = True


# =============================================================================
# Device auth dependency
# =============================================================================


async def get_kiosk_device(
    x_kiosk_token: str = Header(...),
    db: AsyncSession = Depends(get_db),
) -> KioskDevice:
    if not x_kiosk_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing kiosk device token",
        )

    result = await db.execute(
        select(KioskDevice).where(KioskDevice.is_active == True)
    )
    devices = result.scalars().all()

    for device in devices:
        try:
            if verify_password(x_kiosk_token, device.token_hash):
                return device
        except Exception:  # noqa: BLE001  # per-device token compare — skip and continue
            continue

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or inactive kiosk device token",
    )


# =============================================================================
# Helpers
# =============================================================================


def _touch_session(device_id: int) -> None:
    _kiosk_sessions[device_id] = time.time()


def _session_active(device_id: int) -> tuple[bool, int]:
    last = _kiosk_sessions.get(device_id)
    if last is None:
        return False, 0
    elapsed = time.time() - last
    remaining = max(0, int(SESSION_TIMEOUT_SECONDS - elapsed))
    return remaining > 0, remaining


async def _get_patron_by_barcode(db: AsyncSession, barcode: str) -> User | None:
    result = await db.execute(
        select(User).where(User.library_card == barcode, User.is_active == True)
    )
    return result.scalar_one_or_none()


async def _get_item_by_barcode(db: AsyncSession, barcode: str) -> CatalogItem | None:
    result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == barcode)
    )
    return result.scalar_one_or_none()


def _log_kiosk_action(action: str, device: KioskDevice, **extra):
    logger.info(
        f"Kiosk {action}",
        extra={"kiosk_device_id": device.id, "kiosk_name": device.name, **extra},
    )


# =============================================================================
# Kiosk endpoints
# =============================================================================


@router.post("/patron-lookup", response_model=PatronLookupResponse)
@limiter.limit("30/minute")
async def patron_lookup(
    request: Request,
    body: PatronLookupRequest,
    db: AsyncSession = Depends(get_db),
    device: KioskDevice = Depends(get_kiosk_device),
):
    _touch_session(device.id)

    patron = await _get_patron_by_barcode(db, body.barcode)
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    items_out = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.user_id == patron.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    checked_out_count = items_out.scalar() or 0

    holds_ready = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.user_id == patron.id,
            Hold.status == HoldStatus.ready,
        )
    )
    holds_ready_count = holds_ready.scalar() or 0

    _log_kiosk_action("patron_lookup", device, patron_barcode=body.barcode)

    return PatronLookupResponse(
        first_name=patron.first_name,
        items_checked_out=checked_out_count,
        holds_ready=holds_ready_count,
    )


@router.post("/checkout", response_model=CheckoutResponse)
@limiter.limit("30/minute")
async def kiosk_checkout(
    request: Request,
    body: CheckoutRequest,
    db: AsyncSession = Depends(get_db),
    device: KioskDevice = Depends(get_kiosk_device),
):
    _touch_session(device.id)

    patron = await _get_patron_by_barcode(db, body.patron_barcode)
    if not patron:
        _log_kiosk_action("checkout_failed", device, reason="patron_not_found", patron_barcode=body.patron_barcode)
        return CheckoutResponse(success=False, message="Patron not found")

    item = await _get_item_by_barcode(db, body.item_barcode)
    if not item:
        _log_kiosk_action("checkout_failed", device, reason="item_not_found", item_barcode=body.item_barcode)
        return CheckoutResponse(success=False, message="Item not found")

    try:
        checkout_result = await create_checkout(patron, item.id, db)
        checkout = checkout_result.checkout
        await db.commit()
        await checkout_result.release_lock()

        _log_kiosk_action(
            "checkout_success", device,
            patron_barcode=body.patron_barcode,
            item_barcode=body.item_barcode,
            checkout_id=checkout.id,
        )

        return CheckoutResponse(
            success=True,
            title=item.title,
            due_date=checkout.due_date,
            message="Checkout successful",
        )

    except Exception as e:  # noqa: BLE001  # kiosk checkout boundary — log and surface as response
        await db.rollback()
        error_msg = e.detail if hasattr(e, "detail") else str(e)

        _log_kiosk_action(
            "checkout_failed", device,
            patron_barcode=body.patron_barcode,
            item_barcode=body.item_barcode,
            error=error_msg,
        )

        return CheckoutResponse(success=False, title=item.title, message=str(error_msg)[:255])


@router.post("/checkin", response_model=CheckinResponse)
@limiter.limit("30/minute")
async def kiosk_checkin(
    request: Request,
    body: CheckinRequest,
    db: AsyncSession = Depends(get_db),
    device: KioskDevice = Depends(get_kiosk_device),
):
    _touch_session(device.id)

    item = await _get_item_by_barcode(db, body.item_barcode)
    if not item:
        _log_kiosk_action("checkin_failed", device, reason="item_not_found", item_barcode=body.item_barcode)
        return CheckinResponse(success=False, message="Item not found")

    result = await db.execute(
        select(Checkout).where(
            Checkout.item_id == item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        _log_kiosk_action("checkin_no_checkout", device, item_barcode=body.item_barcode)
        return CheckinResponse(success=True, title=item.title, message="Item was not checked out")

    patron_result = await db.execute(select(User).where(User.id == checkout.user_id))
    patron = patron_result.scalar_one_or_none()

    try:
        ret_result = await return_checkout(checkout, db, patron)
        await db.commit()
        await send_pending_hold_notification(ret_result.pending_notification)

        _log_kiosk_action(
            "checkin_success", device,
            item_barcode=body.item_barcode,
            checkout_id=checkout.id,
        )

        return CheckinResponse(success=True, title=item.title, message="Checkin successful")

    except Exception as e:  # noqa: BLE001  # kiosk checkin boundary — log and surface as response
        await db.rollback()
        error_msg = str(e)

        _log_kiosk_action(
            "checkin_failed", device,
            item_barcode=body.item_barcode,
            error=error_msg,
        )

        return CheckinResponse(success=False, title=item.title, message=error_msg[:255])


@router.get("/session-status", response_model=SessionStatusResponse)
@limiter.limit("30/minute")
async def session_status(
    request: Request,
    device: KioskDevice = Depends(get_kiosk_device),
):
    active, remaining = _session_active(device.id)
    return SessionStatusResponse(active=active, seconds_remaining=remaining if active else None)


# =============================================================================
# Admin: kiosk device management
# =============================================================================


@router.post("/devices", response_model=KioskDeviceResponse, status_code=status.HTTP_201_CREATED)
async def register_kiosk_device(
    body: KioskDeviceCreate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    raw_token = secrets.token_urlsafe(32)
    device = KioskDevice(
        name=body.name,
        location=body.location,
        token_hash=hash_password(raw_token),
        is_active=True,
    )
    db.add(device)
    await db.commit()
    await db.refresh(device)

    logger.info("Kiosk device registered", extra={"device_id": device.id, "name": device.name})

    return KioskDeviceResponse(
        id=device.id,
        name=device.name,
        location=device.location,
        is_active=device.is_active,
        created_at=device.created_at,
        token=raw_token,
    )
