"""
OverDrive Webhook Handler.

Handles incoming webhook notifications from OverDrive for:
- Hold ready notifications
- Checkout expiration notifications
- Hold expiration notifications
- Collection updates

OverDrive webhooks documentation: https://developer.overdrive.com/apis/webhooks
"""
import hashlib
import hmac
import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.overdrive import (
    OverDriveCheckout,
    OverDriveCheckoutStatus,
    OverDriveHold,
    OverDriveHoldStatus,
    OverDrivePatronToken,
)
from ...models.user import User

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/webhooks/overdrive", tags=["overdrive-webhooks"])


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


class WebhookPayload(BaseModel):
    """Base webhook payload from OverDrive."""
    event_type: str
    timestamp: str
    data: dict[str, Any]


class HoldReadyPayload(BaseModel):
    """Payload for hold ready notification."""
    reserve_id: str
    patron_id: str
    title: str
    expires_at: str | None = None


class CheckoutExpirationPayload(BaseModel):
    """Payload for checkout expiration notification."""
    reserve_id: str
    patron_id: str
    title: str
    expired_at: str


class HoldExpirationPayload(BaseModel):
    """Payload for hold expiration notification."""
    reserve_id: str
    patron_id: str
    title: str


def verify_webhook_signature(
    payload: bytes,
    signature: str,
    secret: str,
) -> bool:
    """
    Verify the webhook signature from OverDrive.

    OverDrive signs webhooks using HMAC-SHA256 with a shared secret.

    Args:
        payload: Raw request body bytes
        signature: X-OverDrive-Signature header value
        secret: Shared webhook secret

    Returns:
        True if signature is valid, False otherwise
    """
    if not secret:
        # If no secret configured, accept all webhooks (development mode)
        logger.warning("Webhook secret not configured, accepting all webhooks")
        return True

    expected = hmac.new(
        secret.encode(),
        payload,
        hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(expected, signature)


async def get_user_by_overdrive_patron_id(
    patron_id: str,
    db: AsyncSession,
) -> User | None:
    """
    Find user by their OverDrive patron ID.

    The patron ID is typically the library card number which we store
    when the patron authenticates with OverDrive.
    """
    # For now, we'll use the library card number stored during auth
    # This requires looking up the token and finding the associated user
    result = await db.execute(
        select(OverDrivePatronToken)
        .join(User, OverDrivePatronToken.user_id == User.id)
        .where(User.library_card == patron_id)
    )
    token = result.scalar_one_or_none()
    if token:
        user_result = await db.execute(
            select(User).where(User.id == token.user_id)
        )
        return user_result.scalar_one_or_none()
    return None


@router.post("/notify")
async def handle_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_overdrive_signature: str | None = Header(default=None),
):
    """
    Handle incoming OverDrive webhook notifications.

    Supported event types:
    - hold.ready: Hold is ready for checkout
    - checkout.expiring: Checkout is about to expire
    - checkout.expired: Checkout has expired
    - hold.expired: Hold has expired

    Webhook signature is verified using HMAC-SHA256.
    """
    if not settings.overdrive_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OverDrive integration is not enabled",
        )

    # Read raw body for signature verification
    body = await request.body()

    # Verify signature if configured
    webhook_secret = getattr(settings, "overdrive_webhook_secret", "")
    if webhook_secret and x_overdrive_signature:
        if not verify_webhook_signature(body, x_overdrive_signature, webhook_secret):
            logger.warning("Invalid webhook signature")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid webhook signature",
            )

    # Parse payload
    try:
        payload = WebhookPayload.model_validate_json(body)
    except Exception as e:
        logger.error(f"Failed to parse webhook payload: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook payload",
        )

    logger.info(f"Received OverDrive webhook: {payload.event_type}")

    # Handle different event types
    try:
        if payload.event_type == "hold.ready":
            await handle_hold_ready(payload.data, db)
        elif payload.event_type == "checkout.expiring":
            await handle_checkout_expiring(payload.data, db)
        elif payload.event_type == "checkout.expired":
            await handle_checkout_expired(payload.data, db)
        elif payload.event_type == "hold.expired":
            await handle_hold_expired(payload.data, db)
        else:
            logger.info(f"Unhandled webhook event type: {payload.event_type}")

        await db.commit()
        return {"ok": True, "message": f"Processed {payload.event_type}"}

    except Exception as e:
        logger.error(f"Error processing webhook: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error processing webhook",
        )


async def handle_hold_ready(data: dict[str, Any], db: AsyncSession) -> None:
    """
    Handle hold ready notification.

    Updates local hold record to ready status and optionally
    sends notification to patron.
    """
    reserve_id = data.get("reserve_id") or data.get("reserveId")
    if not reserve_id:
        logger.warning("Hold ready webhook missing reserve_id")
        return

    # Find and update the hold
    result = await db.execute(
        select(OverDriveHold).where(
            OverDriveHold.overdrive_product_id == reserve_id,
            OverDriveHold.status.in_([
                OverDriveHoldStatus.pending,
                OverDriveHoldStatus.suspended,
            ]),
        )
    )
    hold = result.scalar_one_or_none()

    if hold:
        hold.status = OverDriveHoldStatus.ready
        hold.ready_at = utc_now()

        # Parse expiration if provided
        expires_at = data.get("expires_at") or data.get("expiresAt")
        if expires_at:
            try:
                hold.expires_at = datetime.fromisoformat(
                    expires_at.replace("Z", "+00:00")
                )
            except ValueError:
                pass

        logger.info(f"Updated hold {hold.id} to ready status")

        # TODO: Send notification to patron
        # await send_hold_ready_notification(hold)
    else:
        logger.info(f"Hold not found for reserve_id: {reserve_id}")


async def handle_checkout_expiring(data: dict[str, Any], db: AsyncSession) -> None:
    """
    Handle checkout expiring notification.

    This is a warning that a checkout will expire soon.
    Can be used to send reminder notifications.
    """
    reserve_id = data.get("reserve_id") or data.get("reserveId")
    if not reserve_id:
        logger.warning("Checkout expiring webhook missing reserve_id")
        return

    # Find the checkout
    result = await db.execute(
        select(OverDriveCheckout).where(
            OverDriveCheckout.overdrive_checkout_id == reserve_id,
            OverDriveCheckout.status == OverDriveCheckoutStatus.active,
        )
    )
    checkout = result.scalar_one_or_none()

    if checkout:
        logger.info(f"Checkout {checkout.id} is expiring soon")
        # TODO: Send reminder notification to patron
        # await send_checkout_expiring_notification(checkout)
    else:
        logger.info(f"Checkout not found for reserve_id: {reserve_id}")


async def handle_checkout_expired(data: dict[str, Any], db: AsyncSession) -> None:
    """
    Handle checkout expired notification.

    Updates local checkout record to expired status.
    """
    reserve_id = data.get("reserve_id") or data.get("reserveId")
    if not reserve_id:
        logger.warning("Checkout expired webhook missing reserve_id")
        return

    # Update the checkout
    result = await db.execute(
        update(OverDriveCheckout)
        .where(
            OverDriveCheckout.overdrive_checkout_id == reserve_id,
            OverDriveCheckout.status == OverDriveCheckoutStatus.active,
        )
        .values(status=OverDriveCheckoutStatus.expired)
        .returning(OverDriveCheckout.id)
    )
    updated_id = result.scalar_one_or_none()

    if updated_id:
        logger.info(f"Updated checkout {updated_id} to expired status")
    else:
        logger.info(f"Checkout not found for reserve_id: {reserve_id}")


async def handle_hold_expired(data: dict[str, Any], db: AsyncSession) -> None:
    """
    Handle hold expired notification.

    Updates local hold record to expired status.
    """
    reserve_id = data.get("reserve_id") or data.get("reserveId")
    if not reserve_id:
        logger.warning("Hold expired webhook missing reserve_id")
        return

    # Update the hold
    result = await db.execute(
        update(OverDriveHold)
        .where(
            OverDriveHold.overdrive_product_id == reserve_id,
            OverDriveHold.status.in_([
                OverDriveHoldStatus.pending,
                OverDriveHoldStatus.ready,
                OverDriveHoldStatus.suspended,
            ]),
        )
        .values(status=OverDriveHoldStatus.expired)
        .returning(OverDriveHold.id)
    )
    updated_id = result.scalar_one_or_none()

    if updated_id:
        logger.info(f"Updated hold {updated_id} to expired status")
    else:
        logger.info(f"Hold not found for reserve_id: {reserve_id}")


@router.get("/health")
async def webhook_health():
    """Health check endpoint for webhook configuration."""
    return {
        "ok": True,
        "overdrive_enabled": settings.overdrive_enabled,
        "webhook_configured": bool(getattr(settings, "overdrive_webhook_secret", "")),
    }
