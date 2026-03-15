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


@router.get("/verify/initiate")
@router.post("/verify/initiate")
async def initiate_phone_verification(
    request: PhoneVerificationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Initiate phone verification by sending a verification code via SMS.

    The user must verify their phone before SMS notifications can be enabled.
    """
    try:
        await sms_service.initiate_phone_verification(
            user_id=current_user.id,
            phone_number=request.phone_number,
            db=db,
        )

        return {
            "ok": True,
            "message": "Verification code sent",
            "phone_number": normalize_phone_number(request.phone_number)[-4:],
            "expires_in_minutes": settings.sms_verification_expiry_minutes,
        }

    except SMSValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        logger.exception("Phone verification error")
        raise InternalServerError(code=ErrorCode.EXTERNAL_SERVICE_ERROR)


@router.get("/verify/confirm")
@router.post("/verify/confirm")
async def confirm_phone_verification(
    request: VerifyCodeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Confirm phone verification with the code received via SMS.

    On success, SMS notifications will be enabled for this phone number.
    """
    try:
        success = await sms_service.verify_phone(
            user_id=current_user.id,
            phone_number=request.phone_number,
            code=request.verification_code,
            db=db,
        )

        if success:
            return {
                "ok": True,
                "message": "Phone verified successfully",
                "sms_enabled": True,
            }
        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired verification code"
            )

    except SMSValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/verify/resend")
@router.post("/verify/resend")
async def resend_verification_code(
    request: PhoneVerificationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Resend a phone verification code."""
    return await initiate_phone_verification(request, current_user, db)


