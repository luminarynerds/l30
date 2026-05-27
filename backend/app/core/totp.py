# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
TOTP (Time-based One-Time Password) utilities for two-factor authentication.

Uses pyotp for TOTP generation/verification and provides:
- Secret generation and encryption
- QR code URI generation
- Code verification with time window tolerance
- Recovery code generation and verification
- Device hash computation for known-device tracking
- User-Agent parsing for friendly device names
"""

import hashlib
import ipaddress
import json
import logging
import secrets
import string
import base64
from base64 import b64decode, b64encode

import pyotp
from cryptography.fernet import Fernet
import bcrypt

from .config import get_settings
from .branding import branding

logger = logging.getLogger(__name__)
settings = get_settings()

# Recovery code hashing (bcrypt, same as passwords)

# TOTP configuration
TOTP_ISSUER = branding.library_name
TOTP_DIGITS = 6
TOTP_INTERVAL = 30  # seconds
TOTP_VALID_WINDOW = 1  # Allow 1 period before/after (handles clock drift)
RECOVERY_CODE_COUNT = 8
RECOVERY_CODE_LENGTH = 8  # 8 alphanumeric characters per code
MAX_2FA_ATTEMPTS = 5  # Max attempts per pending token


def generate_totp_secret() -> str:
    return pyotp.random_base32(length=32)


def _get_totp_fernet() -> Fernet:
    key_material = f"totp-encryption-{settings.secret_key}".encode()
    key = hashlib.sha256(key_material).digest()
    fernet_key = base64.urlsafe_b64encode(key)
    return Fernet(fernet_key)


def encrypt_totp_secret(secret: str) -> str:
    f = _get_totp_fernet()
    return f.encrypt(secret.encode()).decode()


def decrypt_totp_secret(encrypted: str) -> str:
    f = _get_totp_fernet()
    try:
        return f.decrypt(encrypted.encode()).decode()
    except Exception:
        # Fallback: try legacy XOR decryption for existing secrets
        try:
            key = settings.secret_key.encode()
            encrypted_bytes = b64decode(encrypted.encode())
            decrypted = bytes(
                e ^ key[i % len(key)] for i, e in enumerate(encrypted_bytes)
            )
            return decrypted.decode()
        except Exception:
            raise ValueError("Failed to decrypt TOTP secret")


def get_totp_uri(secret: str, email: str) -> str:
    totp = pyotp.TOTP(secret, digits=TOTP_DIGITS, interval=TOTP_INTERVAL)
    return totp.provisioning_uri(name=email, issuer_name=TOTP_ISSUER)


def verify_totp_code(secret: str, code: str) -> bool:
    if not code or not code.isdigit() or len(code) != TOTP_DIGITS:
        return False
    totp = pyotp.TOTP(secret, digits=TOTP_DIGITS, interval=TOTP_INTERVAL)
    return totp.verify(code, valid_window=TOTP_VALID_WINDOW)


async def verify_totp_code_once(secret: str, code: str, user_id: int) -> bool:
    if not verify_totp_code(secret, code):
        return False
    # Check replay via Redis
    try:
        import redis.asyncio as aioredis
        r = aioredis.from_url(settings.redis_url)
        replay_key = f"totp_used:{user_id}:{code}"
        was_set = await r.set(replay_key, "1", nx=True, ex=90)  # 90s = TOTP_INTERVAL * 3
        await r.aclose()
        if not was_set:
            return False  # Code already used
        return True
    except Exception:
        # If Redis is down, allow the code (fail-open for availability)
        return True


def generate_recovery_codes() -> tuple[list[str], list[str]]:
    # Remove ambiguous characters (0/O, 1/I/L)
    alphabet = string.ascii_uppercase + string.digits
    for ch in "0O1IL":
        alphabet = alphabet.replace(ch, "")

    plain_codes = []
    hashed_codes = []

    for _ in range(RECOVERY_CODE_COUNT):
        code = "".join(secrets.choice(alphabet) for _ in range(RECOVERY_CODE_LENGTH))
        # Format as XXXX-XXXX for readability
        formatted = f"{code[:4]}-{code[4:]}"
        plain_codes.append(formatted)
        hashed_codes.append(bcrypt.hashpw(code.encode("utf-8"), bcrypt.gensalt()).decode("utf-8"))  # Hash without dashes

    return plain_codes, hashed_codes


def verify_recovery_code(code: str, hashed_codes: list[str]) -> int | None:
    # Strip dashes and whitespace, uppercase
    clean_code = code.replace("-", "").replace(" ", "").upper()

    for i, hashed in enumerate(hashed_codes):
        if hashed and bcrypt.checkpw(clean_code.encode("utf-8"), hashed.encode("utf-8")):
            return i
    return None


def compute_device_hash(user_agent: str, ip_address: str) -> str:
    try:
        ip = ipaddress.ip_address(ip_address)
        if isinstance(ip, ipaddress.IPv4Address):
            network = ipaddress.ip_network(f"{ip_address}/24", strict=False)
            subnet = str(network.network_address)
        else:
            # IPv6: use /48 prefix
            network = ipaddress.ip_network(f"{ip_address}/48", strict=False)
            subnet = str(network.network_address)
    except ValueError:
        subnet = ip_address  # Fallback to raw IP

    raw = f"{user_agent}|{subnet}"
    return hashlib.sha256(raw.encode()).hexdigest()


def parse_user_agent(ua_string: str) -> str:
    if not ua_string:
        return "Unknown Device"

    ua = ua_string.lower()

    # Detect browser
    browser = "Unknown Browser"
    if "edg/" in ua or "edge/" in ua:
        browser = "Edge"
    elif "opr/" in ua or "opera" in ua:
        browser = "Opera"
    elif "chrome/" in ua and "chromium" not in ua:
        browser = "Chrome"
    elif "firefox/" in ua:
        browser = "Firefox"
    elif "safari/" in ua and "chrome" not in ua:
        browser = "Safari"
    elif "msie" in ua or "trident" in ua:
        browser = "Internet Explorer"

    # Detect OS/device
    device = "Unknown OS"
    if "iphone" in ua:
        device = "iPhone"
    elif "ipad" in ua:
        device = "iPad"
    elif "android" in ua:
        device = "Android"
    elif "macintosh" in ua or "mac os x" in ua:
        device = "Mac"
    elif "windows" in ua:
        device = "Windows"
    elif "linux" in ua:
        device = "Linux"
    elif "chromeos" in ua or "cros" in ua:
        device = "ChromeOS"

    return f"{browser} on {device}"
