"""
SMS Notification API Endpoints

Provides endpoints for:
- Phone verification (opt-in workflow)
- SMS notification preferences
- Twilio webhooks (delivery status, incoming messages)
- Staff ad-hoc SMS sending
- SMS statistics and cost tracking
"""
import base64
import hashlib
import hmac
import logging
from datetime import datetime, time, timezone
from typing import Optional
from urllib.parse import parse_qsl

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Form, status
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.sms import (
    normalize_phone_number,
    validate_phone_number,
    SMSValidationError,
)
from ....models.notification import NotificationPreferences
from ....models.sms import (
    DoNotDisturbHours,
    SMSCostRecord,
    SMSDeliveryStatus,
    SMSNotificationType,
    SMSOptOut,
    SMSQueue,
    SMSTemplate,
)
from ....models.user import User, UserRole
from ....services.sms_service import sms_service
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter()


def verify_twilio_signature(request: Request, body: bytes) -> bool:
    """
    Verify Twilio webhook signature using HMAC-SHA1.

    SECURITY FIX: Implements proper signature verification for Twilio webhooks
    to prevent webhook spoofing and ensure integrity of SMS delivery status
    updates and incoming message events.

    According to Twilio Security Best Practices:
    - The X-Twilio-Signature header contains base64-encoded HMAC-SHA1 digest
    - The HMAC key is the Twilio Auth Token
    - The HMAC data is the request URL + sorted form parameters
    - Signature must be verified using constant-time comparison (hmac.compare_digest)

    Args:
        request: FastAPI Request object
        body: Request body as bytes

    Returns:
        bool: True if signature is valid, False if invalid or verification fails

    Raises:
        HTTPException: Logged and handled by calling endpoints if token is missing
    """
    # SECURITY FIX: Reject webhooks if auth token is not configured
    # This prevents accidental acceptance of unverified webhooks in production
    if not settings.twilio_auth_token:
        logger.error(
            "SECURITY: Twilio webhook received but auth token not configured. "
            "Rejecting webhook. Configure TWILIO_AUTH_TOKEN environment variable.",
            extra={
                "request_path": request.url.path,
                "request_method": request.method,
            }
        )
        return False

    # Get signature from X-Twilio-Signature header
    signature = request.headers.get("X-Twilio-Signature", "")
    if not signature:
        logger.warning(
            "Twilio webhook missing X-Twilio-Signature header",
            extra={
                "request_path": request.url.path,
                "headers": dict(request.headers),
            }
        )
        return False

    try:
        # Build validation URL (exactly as sent by Twilio)
        url = str(request.url)

        # Parse form parameters if body exists
        params = []
        if body:
            try:
                params = parse_qsl(body.decode("utf-8"), keep_blank_values=True)
            except UnicodeDecodeError as e:
                logger.error(
                    f"Failed to decode Twilio webhook body as UTF-8: {e}",
                    extra={
                        "request_path": request.url.path,
                        "body_length": len(body),
                    }
                )
                return False

        # Sort parameters by key and value (required by Twilio signature algorithm)
        sorted_params = sorted(params, key=lambda pair: (pair[0], pair[1]))

        # Reconstruct the data string (URL + concatenated key=value pairs)
        data = url + "".join(f"{key}{value}" for key, value in sorted_params)

        # Compute HMAC-SHA1 digest using Twilio Auth Token as the key
        digest = hmac.new(
            settings.twilio_auth_token.encode("utf-8"),
            data.encode("utf-8"),
            hashlib.sha1,
        ).digest()

        # Base64 encode the digest to match the signature format
        expected_signature = base64.b64encode(digest).decode("utf-8")

        # Use constant-time comparison to prevent timing attacks
        is_valid = hmac.compare_digest(expected_signature, signature)

        if not is_valid:
            logger.warning(
                "Twilio webhook signature verification failed (possible forgery attempt)",
                extra={
                    "request_path": request.url.path,
                    "provided_signature": signature[:20] + "..." if len(signature) > 20 else signature,
                }
            )

        return is_valid

    except Exception as e:
        logger.error(
            f"Unexpected error during Twilio signature verification: {e}",
            exc_info=True,
            extra={
                "request_path": request.url.path,
            }
        )
        # Default to rejecting webhook on any unexpected error
        return False


@router.get("/webhook/status")
@router.post("/webhook/status")
async def twilio_status_callback(
    request: Request,
    MessageSid: str = Form(...),
    MessageStatus: str = Form(...),
    To: str = Form(None),
    From_: str = Form(None, alias="From"),
    ErrorCode: str = Form(None),
    ErrorMessage: str = Form(None),
    db: AsyncSession = Depends(get_db),
):
    """
    Twilio status callback webhook.

    Called by Twilio when message status changes (sent, delivered, failed, etc.)
    """
    body = await request.body()
    if not verify_twilio_signature(request, body):
        raise HTTPException(status_code=403, detail="Invalid Twilio signature")

    logger.info(
        "Twilio status callback",
        extra={
            "message_sid": MessageSid,
            "status": MessageStatus,
            "error_code": ErrorCode,
        }
    )

    await sms_service.process_delivery_status(
        twilio_sid=MessageSid,
        status=MessageStatus,
        error_code=ErrorCode,
        error_message=ErrorMessage,
        raw_data={
            "MessageSid": MessageSid,
            "MessageStatus": MessageStatus,
            "To": To,
            "From": From_,
            "ErrorCode": ErrorCode,
            "ErrorMessage": ErrorMessage,
        },
        db=db,
    )

    # Return TwiML response (empty is fine)
    return Response(content="", media_type="text/xml")


@router.get("/webhook/incoming")
@router.post("/webhook/incoming")
async def twilio_incoming_message(
    request: Request,
    MessageSid: str = Form(...),
    Body: str = Form(...),
    From_: str = Form(..., alias="From"),
    To: str = Form(None),
    db: AsyncSession = Depends(get_db),
):
    """
    Twilio incoming message webhook.

    Handles STOP/START messages for opt-out/opt-in.
    """
    body = await request.body()
    if not verify_twilio_signature(request, body):
        raise HTTPException(status_code=403, detail="Invalid Twilio signature")

    logger.info(
        "Twilio incoming message",
        extra={
            "message_sid": MessageSid,
            "from": From_[-4:] if From_ else None,
            "body": Body[:20] if Body else None,
        }
    )

    body_upper = Body.strip().upper() if Body else ""

    # Check for opt-out keywords
    opt_out_keywords = {"STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"}
    opt_in_keywords = {"START", "YES", "UNSTOP"}

    if body_upper in opt_out_keywords:
        await sms_service.process_opt_out(
            phone_number=From_,
            message=Body,
            twilio_sid=MessageSid,
            db=db,
        )
        # Twilio automatically handles STOP responses
        return Response(content="", media_type="text/xml")

    elif body_upper in opt_in_keywords:
        await sms_service.process_opt_in(
            phone_number=From_,
            message=Body,
            db=db,
        )
        return Response(content="", media_type="text/xml")

    # For other messages, just acknowledge
    return Response(content="", media_type="text/xml")


