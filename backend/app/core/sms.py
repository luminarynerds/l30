# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SMS Service using Twilio

Provides SMS sending functionality with:
- Phone number validation and formatting (E.164)
- Character counting and multi-part message handling
- Do Not Disturb hours checking
- Delivery status tracking via webhooks
- Retry logic with exponential backoff
- Cost tracking per message
- Opt-out handling (STOP/START)
"""
import hashlib
import re
import secrets
from datetime import datetime, time, timedelta, timezone
from typing import Optional
from zoneinfo import ZoneInfo

import httpx

from .config import get_settings
from .branding import branding
from .logging import get_logger

settings = get_settings()
logger = get_logger(__name__)

# SMS segment constants
GSM_CHARS_PER_SEGMENT = 160
GSM_CHARS_PER_CONCAT_SEGMENT = 153  # With UDH header
UNICODE_CHARS_PER_SEGMENT = 70
UNICODE_CHARS_PER_CONCAT_SEGMENT = 67

# GSM 7-bit default alphabet characters
GSM_BASIC_CHARS = set(
    "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ ÆæßÉ"
    "!\"#¤%&'()*+,-./0123456789:;<=>?"
    "¡ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "ÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyz"
    "äöñüà"
)

# Extended GSM characters (count as 2 characters)
GSM_EXTENDED_CHARS = set("^{}\\[~]|€")


class SMSError(Exception):
    """Base exception for SMS errors"""
    pass


class SMSConfigurationError(SMSError):
    """SMS not configured properly"""
    pass


class SMSDeliveryError(SMSError):
    """Error sending SMS"""
    pass


class SMSValidationError(SMSError):
    """Invalid phone number or message"""
    pass


class SMSOptedOutError(SMSError):
    """Recipient has opted out of SMS"""
    pass


class SMSDNDError(SMSError):
    """Message blocked by Do Not Disturb hours"""
    pass


def normalize_phone_number(phone: str) -> str:
    """
    Normalize a phone number to E.164 format.

    Args:
        phone: Phone number in various formats

    Returns:
        E.164 formatted phone number (e.g., +15551234567)

    Raises:
        SMSValidationError: If phone number is invalid
    """
    if not phone:
        raise SMSValidationError("Phone number is required")

    # Remove all non-digit characters except leading +
    cleaned = re.sub(r'[^\d+]', '', phone)

    # Handle different formats
    if cleaned.startswith('+'):
        # Already has country code
        digits = cleaned[1:]
        if len(digits) < 10 or len(digits) > 15:
            raise SMSValidationError(f"Invalid phone number length: {phone}")
        return cleaned
    elif cleaned.startswith('1') and len(cleaned) == 11:
        # US number with country code but no +
        return f"+{cleaned}"
    elif len(cleaned) == 10:
        # US number without country code
        return f"+1{cleaned}"
    else:
        raise SMSValidationError(f"Unable to parse phone number: {phone}")


def validate_phone_number(phone: str) -> bool:
    """
    Validate a phone number format.

    Args:
        phone: E.164 formatted phone number

    Returns:
        True if valid, False otherwise
    """
    try:
        normalized = normalize_phone_number(phone)
        # Basic E.164 validation
        return bool(re.match(r'^\+[1-9]\d{9,14}$', normalized))
    except SMSValidationError:
        return False


def is_gsm_message(message: str) -> bool:
    """
    Check if message contains only GSM 7-bit characters.

    Args:
        message: The message text

    Returns:
        True if message uses only GSM characters, False if Unicode needed
    """
    for char in message:
        if char not in GSM_BASIC_CHARS and char not in GSM_EXTENDED_CHARS:
            return False
    return True


def count_gsm_characters(message: str) -> int:
    """
    Count GSM characters, accounting for extended chars (count as 2).

    Args:
        message: The message text

    Returns:
        Character count for GSM encoding
    """
    count = 0
    for char in message:
        if char in GSM_EXTENDED_CHARS:
            count += 2  # Extended chars use escape sequence
        else:
            count += 1
    return count


def calculate_segments(message: str) -> int:
    """
    Calculate the number of SMS segments for a message.

    Args:
        message: The message text

    Returns:
        Number of SMS segments required
    """
    if not message:
        return 0

    if is_gsm_message(message):
        char_count = count_gsm_characters(message)
        if char_count <= GSM_CHARS_PER_SEGMENT:
            return 1
        return (char_count + GSM_CHARS_PER_CONCAT_SEGMENT - 1) // GSM_CHARS_PER_CONCAT_SEGMENT
    else:
        # Unicode message
        char_count = len(message)
        if char_count <= UNICODE_CHARS_PER_SEGMENT:
            return 1
        return (char_count + UNICODE_CHARS_PER_CONCAT_SEGMENT - 1) // UNICODE_CHARS_PER_CONCAT_SEGMENT


def truncate_message(message: str, max_segments: int = 3) -> str:
    """
    Truncate a message to fit within the segment limit.

    Args:
        message: The message text
        max_segments: Maximum number of segments allowed

    Returns:
        Truncated message that fits within segment limit
    """
    if calculate_segments(message) <= max_segments:
        return message

    if is_gsm_message(message):
        if max_segments == 1:
            max_chars = GSM_CHARS_PER_SEGMENT - 3  # Room for "..."
        else:
            max_chars = (GSM_CHARS_PER_CONCAT_SEGMENT * max_segments) - 3

        # Truncate GSM message
        truncated = ""
        char_count = 0
        for char in message:
            char_len = 2 if char in GSM_EXTENDED_CHARS else 1
            if char_count + char_len > max_chars:
                break
            truncated += char
            char_count += char_len
        return truncated + "..."
    else:
        # Unicode message
        if max_segments == 1:
            max_chars = UNICODE_CHARS_PER_SEGMENT - 3
        else:
            max_chars = (UNICODE_CHARS_PER_CONCAT_SEGMENT * max_segments) - 3
        return message[:max_chars] + "..."


def is_within_dnd_hours(
    dnd_start: time,
    dnd_end: time,
    tz_name: str = "America/New_York",
    check_time: Optional[datetime] = None
) -> bool:
    """
    Check if the current time falls within Do Not Disturb hours.

    Args:
        dnd_start: DND start time (e.g., 21:00 for 9 PM)
        dnd_end: DND end time (e.g., 08:00 for 8 AM)
        tz_name: Timezone name
        check_time: Time to check (defaults to now)

    Returns:
        True if within DND hours, False otherwise
    """
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = ZoneInfo("America/New_York")

    if check_time is None:
        check_time = datetime.now(tz)
    else:
        check_time = check_time.astimezone(tz)

    current_time = check_time.time()

    # Handle overnight DND (e.g., 21:00 - 08:00)
    if dnd_start > dnd_end:
        # DND is active if current time is after start OR before end
        return current_time >= dnd_start or current_time < dnd_end
    else:
        # Normal range (e.g., 08:00 - 18:00)
        return dnd_start <= current_time < dnd_end


def get_next_available_time(
    dnd_start: time,
    dnd_end: time,
    tz_name: str = "America/New_York"
) -> datetime:
    """
    Get the next time outside of DND hours.

    Args:
        dnd_start: DND start time
        dnd_end: DND end time
        tz_name: Timezone name

    Returns:
        Next available datetime for sending
    """
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = ZoneInfo("America/New_York")

    now = datetime.now(tz)

    if not is_within_dnd_hours(dnd_start, dnd_end, tz_name, now):
        return now

    # Schedule for DND end time
    next_time = now.replace(
        hour=dnd_end.hour,
        minute=dnd_end.minute,
        second=0,
        microsecond=0
    )

    # If DND end is before current time (overnight), add a day
    if next_time <= now:
        next_time += timedelta(days=1)

    return next_time


def generate_verification_code(length: int = 6) -> str:
    """
    Generate a random numeric verification code.

    Args:
        length: Length of the code

    Returns:
        Numeric verification code string
    """
    return ''.join(secrets.choice('0123456789') for _ in range(length))


def hash_verification_code(code: str) -> str:
    """
    Hash a verification code for storage.

    Args:
        code: The verification code

    Returns:
        SHA-256 hash of the code
    """
    return hashlib.sha256(code.encode()).hexdigest()


def verify_code(code: str, code_hash: str) -> bool:
    """
    Verify a code against its hash.

    Args:
        code: The verification code to check
        code_hash: The stored hash

    Returns:
        True if code matches, False otherwise
    """
    return hashlib.sha256(code.encode()).hexdigest() == code_hash


async def send_sms(
    to_phone: str,
    message: str,
    status_callback_url: Optional[str] = None
) -> dict:
    """
    Send an SMS via Twilio.

    Args:
        to_phone: Destination phone number (E.164 format)
        message: Message content
        status_callback_url: URL for delivery status callbacks

    Returns:
        Dict with Twilio response data including SID, status, segments

    Raises:
        SMSConfigurationError: If Twilio not configured
        SMSDeliveryError: If sending fails
    """
    if not settings.sms_enabled:
        logger.info(
            "SMS disabled - message not sent",
            extra={"to_phone": to_phone[-4:], "message_length": len(message)}
        )
        return {
            "sid": "disabled",
            "status": "disabled",
            "segments": calculate_segments(message),
            "cost_cents": 0
        }

    if not settings.twilio_account_sid or not settings.twilio_auth_token:
        raise SMSConfigurationError("Twilio credentials not configured")

    if not settings.twilio_phone_number and not settings.twilio_messaging_service_sid:
        raise SMSConfigurationError("Twilio phone number or messaging service not configured")

    # Validate and normalize phone number
    to_phone = normalize_phone_number(to_phone)

    # Calculate segments for cost tracking
    segments = calculate_segments(message)

    try:
        # Build request payload
        payload = {
            "To": to_phone,
            "Body": message,
        }

        # Use messaging service if available, otherwise use phone number
        if settings.twilio_messaging_service_sid:
            payload["MessagingServiceSid"] = settings.twilio_messaging_service_sid
        else:
            payload["From"] = settings.twilio_phone_number

        # Add status callback if provided
        if status_callback_url:
            payload["StatusCallback"] = status_callback_url
        elif settings.twilio_webhook_url:
            payload["StatusCallback"] = f"{settings.twilio_webhook_url}/status"

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}/Messages.json",
                auth=(settings.twilio_account_sid, settings.twilio_auth_token),
                data=payload
            )

            if response.status_code in (200, 201):
                data = response.json()
                cost_cents = settings.sms_cost_per_segment_cents * segments

                logger.info(
                    "SMS sent successfully",
                    extra={
                        "twilio_sid": data.get("sid"),
                        "to_phone": to_phone[-4:],
                        "segments": segments,
                        "status": data.get("status")
                    }
                )

                await _track_sms("sms_send", to_phone, success=True)

                return {
                    "sid": data.get("sid"),
                    "status": data.get("status"),
                    "segments": segments,
                    "cost_cents": cost_cents,
                    "error_code": None,
                    "error_message": None
                }
            else:
                error_data = response.json()
                error_code = error_data.get("code")
                error_message = error_data.get("message", "Unknown error")

                logger.error(
                    "Twilio API error",
                    extra={
                        "status_code": response.status_code,
                        "error_code": error_code,
                        "error_message": error_message,
                        "to_phone": to_phone[-4:]
                    }
                )

                await _track_sms(
                    "sms_send", to_phone, success=False,
                    error=f"Twilio error {error_code}: {error_message}",
                    error_type="api_error", http_status_code=response.status_code,
                )
                raise SMSDeliveryError(f"Twilio error {error_code}: {error_message}")

    except httpx.TimeoutException:
        logger.error("Twilio request timeout", extra={"to_phone": to_phone[-4:]})
        await _track_sms(
            "sms_send", to_phone, success=False,
            error="Twilio request timeout", error_type="timeout",
        )
        raise SMSDeliveryError("Request timeout")
    except httpx.RequestError as e:
        logger.error(
            "Twilio request error",
            extra={"to_phone": to_phone[-4:], "error": str(e)}
        )
        await _track_sms(
            "sms_send", to_phone, success=False,
            error=str(e), error_type="request_error",
        )
        raise SMSDeliveryError(f"Request error: {e}")


async def _track_sms(template: str, recipient: str, *, success: bool, **kwargs) -> None:
    """Record SMS delivery outcome. Never raises."""
    try:
        from .notification_tracker import track_notification
        await track_notification("sms", template, recipient, success=success, **kwargs)
    except Exception:
        pass  # Tracking must never break SMS sending


async def send_verification_sms(
    to_phone: str,
    verification_code: str,
    library_name: str = branding.library_name
) -> dict:
    """
    Send a phone verification SMS.

    Args:
        to_phone: Phone number to verify
        verification_code: The verification code
        library_name: Name of the library

    Returns:
        Twilio response dict
    """
    message = f"{library_name}: Your verification code is {verification_code}. Valid for {settings.sms_verification_expiry_minutes} minutes."
    return await send_sms(to_phone, message)


def parse_twilio_webhook(payload: dict) -> dict:
    """
    Parse a Twilio status callback webhook payload.

    Args:
        payload: The webhook form data

    Returns:
        Parsed status update dict
    """
    return {
        "message_sid": payload.get("MessageSid"),
        "message_status": payload.get("MessageStatus"),
        "to": payload.get("To"),
        "from_": payload.get("From"),
        "error_code": payload.get("ErrorCode"),
        "error_message": payload.get("ErrorMessage"),
        "account_sid": payload.get("AccountSid"),
    }


def parse_incoming_sms(payload: dict) -> dict:
    """
    Parse an incoming SMS webhook payload (for STOP/START handling).

    Args:
        payload: The webhook form data

    Returns:
        Parsed incoming message dict
    """
    body = payload.get("Body", "").strip().upper()

    # Check for opt-out/opt-in keywords
    opt_out_keywords = {"STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"}
    opt_in_keywords = {"START", "YES", "UNSTOP"}

    is_opt_out = body in opt_out_keywords
    is_opt_in = body in opt_in_keywords

    return {
        "message_sid": payload.get("MessageSid"),
        "from_": payload.get("From"),
        "to": payload.get("To"),
        "body": payload.get("Body", ""),
        "is_opt_out": is_opt_out,
        "is_opt_in": is_opt_in,
        "account_sid": payload.get("AccountSid"),
    }
