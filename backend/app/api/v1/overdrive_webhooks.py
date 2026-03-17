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
from collections import OrderedDict
from datetime import datetime
from threading import Lock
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
from ...services.notification_service import notification_service
from ...models.notification import NotificationType
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/webhooks/overdrive", tags=["overdrive-webhooks"])


# ---------------------------------------------------------------------------
# Webhook deduplication cache
# ---------------------------------------------------------------------------
# In-memory LRU cache of recently processed webhook fingerprints.
# Prevents duplicate notifications when OverDrive retries delivery.
# For multi-process deployments, Redis-based dedup should be added.
# ---------------------------------------------------------------------------
_DEDUP_MAX_SIZE = 10_000
_dedup_lock = Lock()
_processed_webhooks: OrderedDict[str, datetime] = OrderedDict()

# Heartbeat: timestamp of last successfully processed webhook
last_webhook_at: datetime | None = None


def _webhook_fingerprint(event_type: str, data: dict[str, Any]) -> str:
    """Produce a deterministic fingerprint for dedup."""
    reserve_id = data.get("reserve_id") or data.get("reserveId") or ""
    patron_id = data.get("patron_id") or data.get("patronId") or ""
    raw = f"{event_type}:{reserve_id}:{patron_id}"
    return hashlib.sha256(raw.encode()).hexdigest()


def is_webhook_processed(fingerprint: str) -> bool:
    """Return True if this webhook was already processed recently."""
    with _dedup_lock:
        return fingerprint in _processed_webhooks


def mark_webhook_processed(fingerprint: str) -> None:
    """Record this webhook as processed."""
    global last_webhook_at
    with _dedup_lock:
        _processed_webhooks[fingerprint] = utc_now()
        # Evict oldest entries beyond max size
        while len(_processed_webhooks) > _DEDUP_MAX_SIZE:
            _processed_webhooks.popitem(last=False)
    last_webhook_at = utc_now()


def check_webhook_health(max_gap_minutes: int = 60) -> dict:
    """Check whether webhooks are arriving within the expected interval."""
    if last_webhook_at is None:
        return {
            "healthy": True,
            "last_webhook_at": None,
            "message": "No webhooks received yet since startup",
        }
    gap = (utc_now() - last_webhook_at).total_seconds() / 60
    healthy = gap <= max_gap_minutes
    return {
        "healthy": healthy,
        "last_webhook_at": last_webhook_at.isoformat(),
        "gap_minutes": round(gap, 1),
        "message": "OK" if healthy else f"No webhook received in {round(gap)} minutes",
    }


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
    Duplicate webhooks are detected and skipped.
    """
    if not settings.overdrive_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OverDrive integration is not enabled",
        )

    # Read raw body for signature verification
    body = await request.body()

    # Verify signature
    webhook_secret = getattr(settings, "overdrive_webhook_secret", "")
    if webhook_secret:
        if not x_overdrive_signature:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing webhook signature",
            )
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

    # #27: Track webhook receipt and lag
    try:
        from ...core.metrics import increment
        increment("webhook_received_total", {"source": "overdrive", "event_type": payload.event_type, "status": "received"})
    except Exception as e:
        logger.debug("Failed to record webhook receipt metric: %s", e)

    # --- Deduplication check ---
    fingerprint = _webhook_fingerprint(payload.event_type, payload.data)
    if is_webhook_processed(fingerprint):
        logger.info(
            f"Duplicate webhook skipped: {payload.event_type} "
            f"(fingerprint={fingerprint[:12]}...)"
        )
        return {"ok": True, "message": f"Duplicate {payload.event_type} skipped"}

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

        # Mark as processed AFTER successful commit
        mark_webhook_processed(fingerprint)

        try:
            increment("webhook_received_total", {"source": "overdrive", "event_type": payload.event_type, "status": "processed"})
        except Exception as e:
            logger.debug("Failed to record webhook processed metric: %s", e)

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

    Updates local hold record to ready status and sends email notification
    to patron if enabled in their preferences.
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

        # Send notification to patron if enabled in preferences
        try:
            # Fetch user to get email and check preferences
            user = await db.execute(
                select(User).where(User.id == hold.user_id)
            )
            patron = user.scalar_one_or_none()

            if patron:
                # Get notification preferences
                prefs = await notification_service.get_or_create_preferences(
                    patron.id, db
                )

                # Only send if user has enabled hold ready notifications
                if prefs.email_hold_ready:
                    # Render hold ready email
                    subject, html_body = notification_service.render_hold_ready_email(
                        user=patron,
                        item=type('obj', (object,), {
                            'title': hold.title,
                            'author': hold.author,
                            'location': None,
                        })(),
                        hold=hold,
                    )

                    # Queue notification for sending
                    await notification_service.queue_notification(
                        user_id=patron.id,
                        notification_type=NotificationType.HOLD_READY,
                        recipient_email=patron.email,
                        subject=subject,
                        html_body=html_body,
                        context_data={
                            "hold_id": hold.id,
                            "title": hold.title,
                            "expires_at": hold.expires_at.isoformat() if hold.expires_at else None,
                        },
                        db=db,
                    )
                    logger.info(f"Queued hold ready notification for user {patron.id}")

                    # Also attempt SMS notification if enabled
                    if hold.expires_at:
                        expires_date = hold.expires_at.strftime("%B %d, %Y")
                        sms_sent = await notification_service.send_hold_ready_sms(
                            user_id=patron.id,
                            item_title=hold.title,
                            expires_date=expires_date,
                            db=db,
                        )
                        if sms_sent:
                            logger.info(f"Queued hold ready SMS for user {patron.id}")
        except Exception as e:
            logger.error(
                f"Error sending notification for hold {hold.id}: {e}",
                exc_info=True,
            )
    else:
        logger.info(f"Hold not found for reserve_id: {reserve_id}")


async def handle_checkout_expiring(data: dict[str, Any], db: AsyncSession) -> None:
    """
    Handle checkout expiring notification.

    Sends a reminder notification when a checkout is about to expire.
    The warning allows patrons to renew or return the item before expiration.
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

        # Send reminder notification to patron if enabled in preferences
        try:
            # Fetch user to get email and check preferences
            user = await db.execute(
                select(User).where(User.id == checkout.user_id)
            )
            patron = user.scalar_one_or_none()

            if patron:
                # Get notification preferences
                prefs = await notification_service.get_or_create_preferences(
                    patron.id, db
                )

                # Only send if user has enabled due date reminders for checkouts
                if prefs.email_due_date_reminder:
                    # Calculate days until expiration
                    days_until_due = (checkout.expires_at.date() - utc_now().date()).days

                    # Render due date reminder email
                    subject, html_body = notification_service.render_due_date_reminder_email(
                        user=patron,
                        item=type('obj', (object,), {
                            'title': checkout.title,
                            'author': checkout.author,
                            'location': None,
                        })(),
                        checkout=type('obj', (object,), {
                            'due_date': checkout.expires_at,
                            'checked_out_at': checkout.checked_out_at,
                        })(),
                        days_until_due=max(0, days_until_due),
                    )

                    # Queue notification for sending
                    await notification_service.queue_notification(
                        user_id=patron.id,
                        notification_type=NotificationType.DUE_DATE_REMINDER,
                        recipient_email=patron.email,
                        subject=subject,
                        html_body=html_body,
                        context_data={
                            "checkout_id": checkout.id,
                            "title": checkout.title,
                            "expires_at": checkout.expires_at.isoformat(),
                            "days_until_due": max(0, days_until_due),
                        },
                        db=db,
                    )
                    logger.info(
                        f"Queued checkout expiring reminder for user {patron.id}"
                    )

                    # Note: SMS notifications for checkout expiring reminders
                    # would be implemented via send_checkout_expiring_sms when
                    # the SMS service is extended to support this notification type
        except Exception as e:
            logger.error(
                f"Error sending notification for checkout {checkout.id}: {e}",
                exc_info=True,
            )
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
    """Health check endpoint for webhook configuration and heartbeat."""
    heartbeat = check_webhook_health()
    return {
        "ok": True,
        "overdrive_enabled": settings.overdrive_enabled,
        "webhook_configured": bool(getattr(settings, "overdrive_webhook_secret", "")),
        "webhook_heartbeat": heartbeat,
    }
