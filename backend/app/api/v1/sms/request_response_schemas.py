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


class PhoneVerificationRequest(BaseModel):
    """Request to initiate phone verification"""
    phone_number: str = Field(..., min_length=10, max_length=20)

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        if not validate_phone_number(v):
            raise ValueError("Invalid phone number format")
        return v


class VerifyCodeRequest(BaseModel):
    """Request to verify a phone with code"""
    phone_number: str = Field(..., min_length=10, max_length=20)
    verification_code: str = Field(..., min_length=4, max_length=10)


class SMSPreferencesUpdate(BaseModel):
    """Update SMS notification preferences"""
    sms_notifications_enabled: Optional[bool] = None
    sms_checkout_receipt: Optional[bool] = None
    sms_due_date_reminder: Optional[bool] = None
    sms_overdue_notice: Optional[bool] = None
    sms_hold_ready: Optional[bool] = None
    sms_hold_expiring: Optional[bool] = None
    sms_hold_cancelled: Optional[bool] = None
    sms_fine_notice: Optional[bool] = None
    sms_event_reminder: Optional[bool] = None
    sms_due_date_reminder_days: Optional[int] = Field(None, ge=1, le=7)
    sms_event_reminder_hours: Optional[int] = Field(None, ge=1, le=72)


class DNDHoursRequest(BaseModel):
    """Do Not Disturb hours configuration"""
    start_hour: int = Field(..., ge=0, le=23)
    start_minute: int = Field(0, ge=0, le=59)
    end_hour: int = Field(..., ge=0, le=23)
    end_minute: int = Field(0, ge=0, le=59)
    timezone: str = Field(default="America/New_York")
    active_days: list[int] = Field(default=[0, 1, 2, 3, 4, 5, 6])
    is_enabled: bool = True


class SendAdHocSMSRequest(BaseModel):
    """Staff request to send ad-hoc SMS"""
    patron_id: int
    message: str = Field(..., min_length=1, max_length=480)


class BulkSMSRequest(BaseModel):
    """Staff request to send bulk SMS"""
    patron_ids: list[int] = Field(..., min_items=1, max_items=100)
    message: str = Field(..., min_length=1, max_length=480)


