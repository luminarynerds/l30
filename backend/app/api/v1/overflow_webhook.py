"""
Stripe Webhook Handler for Overflow Purchases

Handles checkout.session.completed, checkout.session.expired, and charge.refunded.
"""
import logging

import stripe
from fastapi import APIRouter, Request, HTTPException

from ...core.config import get_settings
from ...core.database import get_async_session
from ...services.overflow_purchase_service import OverflowPurchaseService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


@router.post("/stripe/overflow")
async def stripe_overflow_webhook(request: Request):
    """Stripe webhook endpoint for overflow purchase events."""
    settings = get_settings()
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    if not settings.stripe_overflow_webhook_secret:
        logger.error("STRIPE_OVERFLOW_WEBHOOK_SECRET not configured")
        raise HTTPException(status_code=500, detail="Webhook not configured")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.stripe_overflow_webhook_secret
        )
    except stripe.error.SignatureVerificationError:
        logger.warning("Invalid Stripe webhook signature")
        raise HTTPException(status_code=400, detail="Invalid signature")
    except ValueError:
        logger.warning("Invalid Stripe webhook payload")
        raise HTTPException(status_code=400, detail="Invalid payload")

    event_type = event["type"]
    data = event["data"]["object"]

    metadata = data.get("metadata", {})
    if metadata.get("type") != "overflow_purchase":
        return {"status": "ignored"}

    async with get_async_session() as db:
        service = OverflowPurchaseService(db)

        if event_type == "checkout.session.completed":
            session_id = data["id"]
            payment_intent_id = data.get("payment_intent", "")
            await service.handle_payment_success(session_id, payment_intent_id)
            logger.info("Processed checkout.session.completed for %s", session_id)

        elif event_type == "checkout.session.expired":
            session_id = data["id"]
            await service.handle_session_expired(session_id)
            logger.info("Processed checkout.session.expired for %s", session_id)

        elif event_type == "charge.refunded":
            payment_intent_id = data.get("payment_intent", "")
            if payment_intent_id:
                await service.handle_refund(payment_intent_id)
                logger.info("Processed charge.refunded for PI %s", payment_intent_id)

        else:
            logger.debug("Ignoring Stripe event type: %s", event_type)

    return {"status": "ok"}
