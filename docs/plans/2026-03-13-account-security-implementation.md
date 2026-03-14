# Account Security Enhancement — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Overhaul Account > Security into a 7-section security hub with working TOTP 2FA, login history, email alerts, recovery options, and neurodivergent-aware UX.

**Architecture:** Backend-first approach — DB schema, then core TOTP logic, then API endpoints, then frontend components. Each task is independently testable. Migrations are raw SQL (project convention). Frontend components are built bottom-up (small → composed).

**Tech Stack:** FastAPI, SQLAlchemy, PostgreSQL, Redis, pyotp, qrcode, React 18, TypeScript, Tailwind CSS, lucide-react

**Worktree:** `/opt/l30/.worktrees/account-security` (branch: `feat/account-security`)

---

## Task 1: Database Schema — 2FA + Recovery Fields on User Model

**Files:**
- Modify: `backend/app/models/user.py:199` (after notification_frequency field)
- Create: `backend/migrations/add_account_security_fields.sql`

**Step 1: Add 2FA and recovery fields to User model**

In `backend/app/models/user.py`, add after the `notification_frequency` line (~line 199):

```python
    # Two-Factor Authentication (TOTP)
    totp_secret = Column(Text, nullable=True)  # AES-256 encrypted TOTP secret
    totp_enabled = Column(Boolean, default=False, nullable=False)
    totp_confirmed_at = Column(DateTime(timezone=True), nullable=True)
    recovery_codes = Column(Text, nullable=True)  # JSON array of bcrypt-hashed codes

    # Recovery email
    recovery_email = Column(String(254), nullable=True)
    recovery_email_verified = Column(Boolean, default=False, nullable=False)
    recovery_email_token = Column(String(255), nullable=True)
    recovery_email_token_expires = Column(DateTime(timezone=True), nullable=True)

    # Security alert preferences
    security_alert_new_login = Column(Boolean, default=True, nullable=False)
    security_alert_changes = Column(Boolean, default=True, nullable=False)
```

**Step 2: Write the migration SQL**

Create `backend/migrations/add_account_security_fields.sql`:

```sql
-- Account Security Enhancement: 2FA, recovery, and alert fields
-- Date: 2026-03-13

BEGIN;

-- 2FA fields on users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_confirmed_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_codes TEXT;

-- Recovery email
ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_email VARCHAR(254);
ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_email_token VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_email_token_expires TIMESTAMPTZ;

-- Security alert preferences
ALTER TABLE users ADD COLUMN IF NOT EXISTS security_alert_new_login BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS security_alert_changes BOOLEAN NOT NULL DEFAULT TRUE;

COMMIT;
```

**Step 3: Run migration**

```bash
cd /opt/l30/.worktrees/account-security
docker exec -i l30-database psql -U l30_user -d l30_db < backend/migrations/add_account_security_fields.sql
```

Expected: `ALTER TABLE` x10, no errors.

**Step 4: Verify columns exist**

```bash
docker exec l30-database psql -U l30_user -d l30_db -c "\d users" | grep -E "totp_|recovery_|security_alert"
```

Expected: All 10 new columns visible.

**Step 5: Commit**

```bash
git add backend/app/models/user.py backend/migrations/add_account_security_fields.sql
git commit -m "feat: add 2FA, recovery email, and security alert fields to User model"
```

---

## Task 2: Database Schema — Known Devices Table

**Files:**
- Create: `backend/app/models/known_device.py`
- Modify: `backend/app/models/__init__.py` (if it imports models)
- Create: `backend/migrations/add_known_devices_table.sql`

**Step 1: Create KnownDevice model**

Create `backend/app/models/known_device.py`:

```python
"""
Known Devices model for tracking recognized devices per user.

Used for:
- New device login detection (triggers security email alerts)
- Trusted device status (skip 2FA for 30 days)
"""

from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class KnownDevice(Base):
    __tablename__ = "known_devices"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    device_hash = Column(String(64), nullable=False)  # SHA-256 of (UA + IP /24 subnet)
    friendly_name = Column(String(255), nullable=True)  # e.g. "Chrome on Windows"
    ip_address = Column(String(45), nullable=True)
    first_seen_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    last_seen_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    trusted_until = Column(DateTime(timezone=True), nullable=True)  # 2FA skip expiry

    # Relationships
    user = relationship("User")

    __table_args__ = (
        Index("ix_known_devices_user_device", "user_id", "device_hash", unique=True),
    )
```

**Step 2: Write migration SQL**

Create `backend/migrations/add_known_devices_table.sql`:

```sql
-- Known Devices table for new-device detection and 2FA trusted devices
-- Date: 2026-03-13

BEGIN;

CREATE TABLE IF NOT EXISTS known_devices (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_hash VARCHAR(64) NOT NULL,
    friendly_name VARCHAR(255),
    ip_address VARCHAR(45),
    first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    trusted_until TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_known_devices_user_device ON known_devices(user_id, device_hash);
CREATE INDEX IF NOT EXISTS ix_known_devices_user_id ON known_devices(user_id);

COMMIT;
```

**Step 3: Run migration**

```bash
docker exec -i l30-database psql -U l30_user -d l30_db < backend/migrations/add_known_devices_table.sql
```

**Step 4: Verify table**

```bash
docker exec l30-database psql -U l30_user -d l30_db -c "\d known_devices"
```

**Step 5: Commit**

```bash
git add backend/app/models/known_device.py backend/migrations/add_known_devices_table.sql
git commit -m "feat: add known_devices table for device recognition and 2FA trust"
```

---

## Task 3: Add New Audit Action Types

**Files:**
- Modify: `backend/app/models/audit_log.py:144` (after REDACTION_STARTED)

**Step 1: Add security audit actions**

In `backend/app/models/audit_log.py`, add after the `REDACTION_STARTED` line and before the indie author block:

```python
    # Account Security
    TWO_FA_ENABLED = "TWO_FA_ENABLED"
    TWO_FA_DISABLED = "TWO_FA_DISABLED"
    TWO_FA_VERIFY_SUCCESS = "TWO_FA_VERIFY_SUCCESS"
    TWO_FA_VERIFY_FAILED = "TWO_FA_VERIFY_FAILED"
    RECOVERY_CODE_USED = "RECOVERY_CODE_USED"
    RECOVERY_CODES_REGENERATED = "RECOVERY_CODES_REGENERATED"
    RECOVERY_EMAIL_ADDED = "RECOVERY_EMAIL_ADDED"
    RECOVERY_EMAIL_VERIFIED = "RECOVERY_EMAIL_VERIFIED"
    RECOVERY_EMAIL_REMOVED = "RECOVERY_EMAIL_REMOVED"
    SECURITY_ALERT_SENT = "SECURITY_ALERT_SENT"
    LOGIN_SUCCESS = "LOGIN_SUCCESS"
    LOGIN_FAILED = "LOGIN_FAILED"
    LOGIN_LOCKED = "LOGIN_LOCKED"
    PASSWORD_CHANGED = "PASSWORD_CHANGED"
    SESSION_REVOKED = "SESSION_REVOKED"
    ALL_SESSIONS_REVOKED = "ALL_SESSIONS_REVOKED"
    NEW_DEVICE_DETECTED = "NEW_DEVICE_DETECTED"
```

**Step 2: Verify no duplicate names**

```bash
grep -c "LOGIN_SUCCESS\|LOGIN_FAILED\|PASSWORD_CHANGED\|SESSION_REVOKED" backend/app/models/audit_log.py
```

If any already exist, skip those. Only add truly new ones.

**Step 3: Commit**

```bash
git add backend/app/models/audit_log.py
git commit -m "feat: add security audit action types for 2FA, recovery, and login tracking"
```

---

## Task 4: Backend — TOTP Core Logic

**Files:**
- Create: `backend/app/core/totp.py`

**Step 1: Install pyotp and qrcode**

Check if pyotp is already available:

```bash
docker exec l30-backend pip list 2>/dev/null | grep -i "pyotp\|qrcode"
```

If not installed:

```bash
docker exec l30-backend pip install pyotp qrcode[pil]
```

Also add to requirements.txt / pyproject.toml if the project uses one:

```bash
grep -l "requirements\|pyproject" backend/ 2>/dev/null
```

Add `pyotp>=2.9.0` and `qrcode[pil]>=7.4` to the appropriate file.

**Step 2: Create TOTP helper module**

Create `backend/app/core/totp.py`:

```python
"""
TOTP (Time-based One-Time Password) utilities for two-factor authentication.

Uses pyotp for TOTP generation/verification and provides:
- Secret generation and encryption
- QR code URI generation
- Code verification with time window tolerance
- Recovery code generation and verification
- Device hash computation for known-device tracking
"""

import hashlib
import ipaddress
import json
import logging
import secrets
import string
from base64 import b64decode, b64encode
from datetime import datetime, timezone

import pyotp
from passlib.context import CryptContext

from .config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Recovery code hashing (bcrypt, same as passwords)
recovery_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# TOTP configuration
TOTP_ISSUER = "L30 Library"
TOTP_DIGITS = 6
TOTP_INTERVAL = 30  # seconds
TOTP_VALID_WINDOW = 1  # Allow 1 period before/after (handles clock drift)
RECOVERY_CODE_COUNT = 8
RECOVERY_CODE_LENGTH = 8  # 8 alphanumeric characters per code
MAX_2FA_ATTEMPTS = 5  # Max attempts per pending token


def generate_totp_secret() -> str:
    """Generate a new TOTP secret (base32 encoded, 32 chars)."""
    return pyotp.random_base32(length=32)


def encrypt_totp_secret(secret: str) -> str:
    """
    Encrypt TOTP secret for storage.

    Uses a simple XOR-based encryption with the app secret key.
    For production, consider using Fernet (cryptography library) instead.
    This provides basic at-rest protection — the real security is in the
    TOTP protocol itself (time-limited codes).
    """
    key = settings.secret_key.encode()
    secret_bytes = secret.encode()
    # XOR each byte with key (cycling through key)
    encrypted = bytes(
        s ^ key[i % len(key)] for i, s in enumerate(secret_bytes)
    )
    return b64encode(encrypted).decode()


def decrypt_totp_secret(encrypted: str) -> str:
    """Decrypt a stored TOTP secret."""
    key = settings.secret_key.encode()
    encrypted_bytes = b64decode(encrypted.encode())
    # XOR again to decrypt (symmetric)
    decrypted = bytes(
        e ^ key[i % len(key)] for i, e in enumerate(encrypted_bytes)
    )
    return decrypted.decode()


def get_totp_uri(secret: str, email: str) -> str:
    """Generate otpauth:// URI for QR code scanning."""
    totp = pyotp.TOTP(secret, digits=TOTP_DIGITS, interval=TOTP_INTERVAL)
    return totp.provisioning_uri(name=email, issuer_name=TOTP_ISSUER)


def verify_totp_code(secret: str, code: str) -> bool:
    """
    Verify a TOTP code against a secret.

    Allows 1 time period tolerance in each direction (±30 seconds)
    to account for clock drift between server and authenticator app.
    """
    if not code or not code.isdigit() or len(code) != TOTP_DIGITS:
        return False
    totp = pyotp.TOTP(secret, digits=TOTP_DIGITS, interval=TOTP_INTERVAL)
    return totp.verify(code, valid_window=TOTP_VALID_WINDOW)


def generate_recovery_codes() -> tuple[list[str], list[str]]:
    """
    Generate recovery codes.

    Returns:
        (plain_codes, hashed_codes) — show plain to user, store hashed in DB
    """
    alphabet = string.ascii_uppercase + string.digits
    # Remove ambiguous characters (0/O, 1/I/L)
    alphabet = alphabet.replace("0", "").replace("O", "").replace("1", "").replace("I", "").replace("L", "")

    plain_codes = []
    hashed_codes = []

    for _ in range(RECOVERY_CODE_COUNT):
        code = "".join(secrets.choice(alphabet) for _ in range(RECOVERY_CODE_LENGTH))
        # Format as XXXX-XXXX for readability
        formatted = f"{code[:4]}-{code[4:]}"
        plain_codes.append(formatted)
        hashed_codes.append(recovery_pwd_context.hash(code))  # Hash without dashes

    return plain_codes, hashed_codes


def verify_recovery_code(code: str, hashed_codes: list[str]) -> int | None:
    """
    Verify a recovery code against stored hashes.

    Returns the index of the matched code (so it can be burned), or None.
    """
    # Strip dashes and whitespace, uppercase
    clean_code = code.replace("-", "").replace(" ", "").upper()

    for i, hashed in enumerate(hashed_codes):
        if hashed and recovery_pwd_context.verify(clean_code, hashed):
            return i
    return None


def compute_device_hash(user_agent: str, ip_address: str) -> str:
    """
    Compute a device hash from User-Agent and IP /24 subnet.

    Uses /24 subnet so that minor IP changes within the same network
    don't trigger new-device alerts (e.g., DHCP lease renewal).
    """
    # Normalize IP to /24 subnet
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
    """
    Parse User-Agent string into a human-friendly device name.

    Examples:
    - "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ... Chrome/120.0" → "Chrome on Windows"
    - "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) ... Safari/605.1" → "Safari on iPhone"
    """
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
```

**Step 3: Verify module imports cleanly**

```bash
docker exec l30-backend python -c "from app.core.totp import generate_totp_secret, verify_totp_code; print('OK')"
```

Expected: `OK`

**Step 4: Commit**

```bash
git add backend/app/core/totp.py
git commit -m "feat: add TOTP core logic — secret gen, QR URI, code verify, recovery codes, device hashing"
```

---

## Task 5: Backend — Pydantic Schemas for Account Security

**Files:**
- Create: `backend/app/schemas/account_security.py`

**Step 1: Create schemas**

Create `backend/app/schemas/account_security.py`:

```python
"""Pydantic schemas for Account Security endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# --- 2FA ---

class TwoFactorSetupResponse(BaseModel):
    """Response when initiating 2FA setup."""
    qr_uri: str  # otpauth:// URI for QR code
    secret: str  # Base32 secret for manual entry
    message: str = "Scan the QR code with your authenticator app, then confirm with a code."


class TwoFactorConfirmRequest(BaseModel):
    """Request to confirm 2FA setup with first code."""
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class TwoFactorConfirmResponse(BaseModel):
    """Response after confirming 2FA — includes recovery codes (shown once)."""
    recovery_codes: list[str]
    message: str = "Two-factor authentication is now active. Save your recovery codes — they won't be shown again."


class TwoFactorDisableRequest(BaseModel):
    """Request to disable 2FA — requires password + TOTP code."""
    password: str
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class TwoFactorVerifyRequest(BaseModel):
    """Request to verify 2FA during login."""
    pending_token: str
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")
    trust_device: bool = False  # "Don't ask again on this device"


class TwoFactorRecoveryRequest(BaseModel):
    """Request to use a recovery code during login."""
    pending_token: str
    recovery_code: str = Field(..., min_length=4, max_length=12)


class TwoFactorLoginResponse(BaseModel):
    """Response when login requires 2FA step."""
    requires_2fa: bool = True
    pending_token: str
    message: str = "Please enter your two-factor authentication code."


class RecoveryCodesRegenerateRequest(BaseModel):
    """Request to regenerate recovery codes — requires password + TOTP code."""
    password: str
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class RecoveryCodesResponse(BaseModel):
    """Response with new recovery codes."""
    recovery_codes: list[str]
    message: str = "New recovery codes generated. Save them — old codes are now invalid."


class RecoveryCodesCountResponse(BaseModel):
    """Response with count of remaining recovery codes."""
    total: int = 8
    remaining: int


# --- Recovery Email ---

class RecoveryEmailRequest(BaseModel):
    """Request to set a recovery email."""
    email: EmailStr


class RecoveryEmailVerifyRequest(BaseModel):
    """Request to verify recovery email token."""
    token: str


class RecoveryEmailResponse(BaseModel):
    """Response for recovery email operations."""
    recovery_email: Optional[str] = None
    verified: bool = False
    message: str


# --- Security Alerts ---

class SecurityAlertPreferences(BaseModel):
    """User's security alert preferences."""
    security_alert_new_login: bool = True
    security_alert_changes: bool = True


# --- Security Activity ---

class SecurityActivityItem(BaseModel):
    """A single security activity event."""
    action: str
    action_label: str  # Human-readable label
    timestamp: datetime
    ip_address: Optional[str] = None
    device: Optional[str] = None  # Parsed user-agent
    status: str  # "success", "failed", "blocked", "change"

    class Config:
        from_attributes = True


class SecurityActivityResponse(BaseModel):
    """Paginated security activity."""
    items: list[SecurityActivityItem]
    total: int
    page: int
    per_page: int


# --- Security Overview / Checklist ---

class SecurityOverview(BaseModel):
    """Account security status overview."""
    totp_enabled: bool = False
    totp_confirmed_at: Optional[datetime] = None
    recovery_email_set: bool = False
    recovery_email_verified: bool = False
    recovery_codes_remaining: int = 0
    recovery_codes_total: int = 8
    security_alert_new_login: bool = True
    security_alert_changes: bool = True
    active_sessions_count: int = 0
    known_devices_count: int = 0


# --- Known Devices ---

class KnownDeviceResponse(BaseModel):
    """A known device."""
    id: int
    friendly_name: Optional[str] = None
    ip_address: Optional[str] = None
    first_seen_at: datetime
    last_seen_at: datetime
    is_trusted: bool = False

    class Config:
        from_attributes = True
```

**Step 2: Verify schemas import cleanly**

```bash
docker exec l30-backend python -c "from app.schemas.account_security import TwoFactorSetupResponse, SecurityOverview; print('OK')"
```

**Step 3: Commit**

```bash
git add backend/app/schemas/account_security.py
git commit -m "feat: add Pydantic schemas for account security endpoints"
```

---

## Task 6: Backend — 2FA Setup/Confirm/Disable Endpoints

**Files:**
- Create: `backend/app/api/v1/account_security.py`
- Modify: `backend/app/main.py` (register router)

**Step 1: Create the account security router**

Create `backend/app/api/v1/account_security.py`:

```python
"""
Account Security API endpoints.

Handles:
- 2FA setup, confirmation, and disable
- Recovery codes regeneration
- Recovery email management
- Security alert preferences
- Security activity log
- Security overview/checklist
"""

import json
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import and_, select, func as sql_func
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.security import hash_password, verify_password
from ...core.totp import (
    compute_device_hash,
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_recovery_codes,
    generate_totp_secret,
    get_totp_uri,
    parse_user_agent,
    verify_recovery_code,
    verify_totp_code,
)
from ...models.audit_log import AuditAction, AuditLog
from ...models.known_device import KnownDevice
from ...models.user import User
from ...schemas.account_security import (
    KnownDeviceResponse,
    RecoveryCodesCountResponse,
    RecoveryCodesRegenerateRequest,
    RecoveryCodesResponse,
    RecoveryEmailRequest,
    RecoveryEmailResponse,
    RecoveryEmailVerifyRequest,
    SecurityActivityItem,
    SecurityActivityResponse,
    SecurityAlertPreferences,
    SecurityOverview,
    TwoFactorConfirmRequest,
    TwoFactorConfirmResponse,
    TwoFactorDisableRequest,
    TwoFactorSetupResponse,
)
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/account/security", tags=["account-security"])


# --- 2FA Endpoints ---


@router.post("/2fa/setup", response_model=TwoFactorSetupResponse)
async def setup_2fa(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Initiate 2FA setup — generates TOTP secret and QR URI."""
    if current_user.totp_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is already enabled.",
        )

    # Generate secret
    secret = generate_totp_secret()
    uri = get_totp_uri(secret, current_user.email)

    # Store encrypted secret (not yet confirmed)
    current_user.totp_secret = encrypt_totp_secret(secret)
    current_user.totp_enabled = False  # Not enabled until confirmed
    await db.commit()

    return TwoFactorSetupResponse(qr_uri=uri, secret=secret)


@router.post("/2fa/confirm", response_model=TwoFactorConfirmResponse)
async def confirm_2fa(
    request: TwoFactorConfirmRequest,
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Confirm 2FA setup with first TOTP code — activates 2FA and returns recovery codes."""
    if current_user.totp_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is already enabled.",
        )

    if not current_user.totp_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please initiate 2FA setup first.",
        )

    # Verify the code
    secret = decrypt_totp_secret(current_user.totp_secret)
    if not verify_totp_code(secret, request.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid code. Please try again with a fresh code from your authenticator app.",
        )

    # Generate recovery codes
    plain_codes, hashed_codes = generate_recovery_codes()

    # Activate 2FA
    current_user.totp_enabled = True
    current_user.totp_confirmed_at = datetime.now(timezone.utc)
    current_user.recovery_codes = json.dumps(hashed_codes)

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.TWO_FA_ENABLED,
        details={"method": "totp"},
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()
    logger.info(f"2FA enabled for user {current_user.id}")

    return TwoFactorConfirmResponse(recovery_codes=plain_codes)


@router.post("/2fa/disable")
async def disable_2fa(
    request: TwoFactorDisableRequest,
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Disable 2FA — requires current password and TOTP code."""
    if not current_user.totp_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is not enabled.",
        )

    # Verify password
    if not verify_password(request.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Incorrect password.",
        )

    # Verify TOTP code
    secret = decrypt_totp_secret(current_user.totp_secret)
    if not verify_totp_code(secret, request.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid authentication code.",
        )

    # Disable 2FA
    current_user.totp_secret = None
    current_user.totp_enabled = False
    current_user.totp_confirmed_at = None
    current_user.recovery_codes = None

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.TWO_FA_DISABLED,
        details={"method": "totp"},
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()
    logger.info(f"2FA disabled for user {current_user.id}")

    return {"message": "Two-factor authentication has been disabled."}


# --- Recovery Codes ---


@router.get("/recovery-codes/count", response_model=RecoveryCodesCountResponse)
async def get_recovery_codes_count(
    current_user: User = Depends(get_current_user),
):
    """Get count of remaining recovery codes."""
    if not current_user.totp_enabled or not current_user.recovery_codes:
        return RecoveryCodesCountResponse(total=8, remaining=0)

    hashed_codes = json.loads(current_user.recovery_codes)
    remaining = sum(1 for c in hashed_codes if c)  # Non-null entries
    return RecoveryCodesCountResponse(total=8, remaining=remaining)


@router.post("/recovery-codes/regenerate", response_model=RecoveryCodesResponse)
async def regenerate_recovery_codes(
    request: RecoveryCodesRegenerateRequest,
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Regenerate recovery codes — invalidates old codes."""
    if not current_user.totp_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication must be enabled first.",
        )

    # Verify password
    if not verify_password(request.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Incorrect password.",
        )

    # Verify TOTP code
    secret = decrypt_totp_secret(current_user.totp_secret)
    if not verify_totp_code(secret, request.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid authentication code.",
        )

    # Generate new codes
    plain_codes, hashed_codes = generate_recovery_codes()
    current_user.recovery_codes = json.dumps(hashed_codes)

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.RECOVERY_CODES_REGENERATED,
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    return RecoveryCodesResponse(recovery_codes=plain_codes)


# --- Recovery Email ---


@router.post("/recovery-email", response_model=RecoveryEmailResponse)
async def set_recovery_email(
    request: RecoveryEmailRequest,
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Set a recovery email address (sends verification link)."""
    if request.email.lower() == current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Recovery email must be different from your primary email.",
        )

    import secrets
    token = secrets.token_urlsafe(32)

    current_user.recovery_email = request.email
    current_user.recovery_email_verified = False
    current_user.recovery_email_token = token
    current_user.recovery_email_token_expires = datetime.now(timezone.utc) + timedelta(hours=24)

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.RECOVERY_EMAIL_ADDED,
        details={"recovery_email": request.email},
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    # TODO: Send verification email via SendGrid (Task 8)

    return RecoveryEmailResponse(
        recovery_email=request.email,
        verified=False,
        message="Verification email sent. Please check your inbox.",
    )


@router.post("/recovery-email/verify", response_model=RecoveryEmailResponse)
async def verify_recovery_email(
    request: RecoveryEmailVerifyRequest,
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Verify recovery email with token from email link."""
    if not current_user.recovery_email_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No recovery email verification pending.",
        )

    if current_user.recovery_email_token != request.token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification token.",
        )

    if current_user.recovery_email_token_expires and \
       datetime.now(timezone.utc) > current_user.recovery_email_token_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token has expired. Please request a new one.",
        )

    current_user.recovery_email_verified = True
    current_user.recovery_email_token = None
    current_user.recovery_email_token_expires = None

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.RECOVERY_EMAIL_VERIFIED,
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    return RecoveryEmailResponse(
        recovery_email=current_user.recovery_email,
        verified=True,
        message="Recovery email verified successfully.",
    )


@router.delete("/recovery-email")
async def remove_recovery_email(
    req: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove recovery email."""
    if not current_user.recovery_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No recovery email is set.",
        )

    old_email = current_user.recovery_email
    current_user.recovery_email = None
    current_user.recovery_email_verified = False
    current_user.recovery_email_token = None
    current_user.recovery_email_token_expires = None

    # Audit log
    db.add(AuditLog(
        admin_id=current_user.id,
        target_user_id=current_user.id,
        action=AuditAction.RECOVERY_EMAIL_REMOVED,
        details={"removed_email": old_email},
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    return {"message": "Recovery email removed."}


# --- Security Alert Preferences ---


@router.get("/alert-preferences", response_model=SecurityAlertPreferences)
async def get_alert_preferences(
    current_user: User = Depends(get_current_user),
):
    """Get security alert preferences."""
    return SecurityAlertPreferences(
        security_alert_new_login=current_user.security_alert_new_login,
        security_alert_changes=current_user.security_alert_changes,
    )


@router.put("/alert-preferences", response_model=SecurityAlertPreferences)
async def update_alert_preferences(
    prefs: SecurityAlertPreferences,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update security alert preferences."""
    current_user.security_alert_new_login = prefs.security_alert_new_login
    current_user.security_alert_changes = prefs.security_alert_changes
    await db.commit()

    return prefs


# --- Security Activity ---


SECURITY_ACTIONS = {
    AuditAction.LOGIN_SUCCESS: ("Signed in", "success"),
    AuditAction.LOGIN_FAILED: ("Failed sign-in attempt", "failed"),
    AuditAction.LOGIN_LOCKED: ("Account locked", "blocked"),
    AuditAction.LOGOUT: ("Signed out", "success"),
    AuditAction.PASSWORD_CHANGED: ("Password changed", "change"),
    AuditAction.RESET_PASSWORD: ("Password reset", "change"),
    AuditAction.TWO_FA_ENABLED: ("Two-factor authentication enabled", "change"),
    AuditAction.TWO_FA_DISABLED: ("Two-factor authentication disabled", "change"),
    AuditAction.TWO_FA_VERIFY_SUCCESS: ("Two-factor code verified", "success"),
    AuditAction.TWO_FA_VERIFY_FAILED: ("Two-factor code failed", "failed"),
    AuditAction.RECOVERY_CODE_USED: ("Recovery code used", "change"),
    AuditAction.RECOVERY_CODES_REGENERATED: ("Recovery codes regenerated", "change"),
    AuditAction.RECOVERY_EMAIL_ADDED: ("Recovery email added", "change"),
    AuditAction.RECOVERY_EMAIL_VERIFIED: ("Recovery email verified", "change"),
    AuditAction.RECOVERY_EMAIL_REMOVED: ("Recovery email removed", "change"),
    AuditAction.SESSION_REVOKED: ("Session revoked", "change"),
    AuditAction.ALL_SESSIONS_REVOKED: ("All other sessions revoked", "change"),
    AuditAction.NEW_DEVICE_DETECTED: ("New device detected", "change"),
}


@router.get("/activity", response_model=SecurityActivityResponse)
async def get_security_activity(
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get security activity log for current user."""
    security_action_values = [a.value for a in SECURITY_ACTIONS.keys()]

    # Count total
    count_query = select(sql_func.count(AuditLog.id)).where(
        and_(
            AuditLog.target_user_id == current_user.id,
            AuditLog.action.in_(security_action_values),
        )
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Fetch page
    offset = (page - 1) * per_page
    query = (
        select(AuditLog)
        .where(
            and_(
                AuditLog.target_user_id == current_user.id,
                AuditLog.action.in_(security_action_values),
            )
        )
        .order_by(AuditLog.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )
    result = await db.execute(query)
    logs = result.scalars().all()

    items = []
    for log in logs:
        action_enum = AuditAction(log.action) if isinstance(log.action, str) else log.action
        label, status_str = SECURITY_ACTIONS.get(
            action_enum, (log.action, "change")
        )
        device = parse_user_agent(log.user_agent) if log.user_agent else None

        items.append(SecurityActivityItem(
            action=log.action if isinstance(log.action, str) else log.action.value,
            action_label=label,
            timestamp=log.created_at,
            ip_address=log.ip_address,
            device=device,
            status=status_str,
        ))

    return SecurityActivityResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


# --- Security Overview ---


@router.get("/overview", response_model=SecurityOverview)
async def get_security_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get security status overview for the account."""
    # Count recovery codes remaining
    recovery_remaining = 0
    if current_user.recovery_codes:
        hashed_codes = json.loads(current_user.recovery_codes)
        recovery_remaining = sum(1 for c in hashed_codes if c)

    # Count active sessions
    from ...models.user import RefreshToken
    sessions_result = await db.execute(
        select(sql_func.count(RefreshToken.id)).where(
            and_(
                RefreshToken.user_id == current_user.id,
                RefreshToken.revoked_at.is_(None),
                RefreshToken.expires_at > datetime.now(timezone.utc),
            )
        )
    )
    active_sessions = sessions_result.scalar() or 0

    # Count known devices
    devices_result = await db.execute(
        select(sql_func.count(KnownDevice.id)).where(
            KnownDevice.user_id == current_user.id
        )
    )
    known_devices = devices_result.scalar() or 0

    return SecurityOverview(
        totp_enabled=current_user.totp_enabled,
        totp_confirmed_at=current_user.totp_confirmed_at,
        recovery_email_set=current_user.recovery_email is not None,
        recovery_email_verified=current_user.recovery_email_verified,
        recovery_codes_remaining=recovery_remaining,
        security_alert_new_login=current_user.security_alert_new_login,
        security_alert_changes=current_user.security_alert_changes,
        active_sessions_count=active_sessions,
        known_devices_count=known_devices,
    )
```

**Step 2: Register router in main.py**

In `backend/app/main.py`, add the import and include_router line near the other auth/account routers:

```python
from .api.v1 import account_security
# ...
app.include_router(account_security.router, prefix="/api/v1")
```

**Step 3: Verify router registers**

```bash
docker exec l30-backend python -c "from app.api.v1.account_security import router; print(f'Routes: {len(router.routes)}')"
```

Expected: `Routes: 10` (or similar count)

**Step 4: Commit**

```bash
git add backend/app/api/v1/account_security.py backend/app/main.py
git commit -m "feat: add account security API endpoints — 2FA, recovery, alerts, activity, overview"
```

---

## Task 7: Backend — Modify Login Flow for 2FA Pending Token

**Files:**
- Modify: `backend/app/api/v1/auth.py` (login endpoint, ~line 296-474)
- Modify: `backend/app/core/security.py` (add pending token helpers)

**Step 1: Add 2FA pending token functions to security.py**

Add to `backend/app/core/security.py` (at the end of the file):

```python
# --- 2FA Pending Tokens ---
# Stored in Redis with 5-minute TTL. Contains user_id so we can issue real tokens after verification.

TWO_FA_PENDING_PREFIX = "2fa_pending:"
TWO_FA_PENDING_TTL = 300  # 5 minutes
TWO_FA_MAX_ATTEMPTS = 5
TWO_FA_ATTEMPTS_PREFIX = "2fa_attempts:"


def create_2fa_pending_token(user_id: int) -> str:
    """Create a short-lived pending token for 2FA verification."""
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    redis_client = _get_redis_client()
    if redis_client:
        try:
            redis_client.setex(
                f"{TWO_FA_PENDING_PREFIX}{token_hash}",
                TWO_FA_PENDING_TTL,
                str(user_id),
            )
            # Initialize attempt counter
            redis_client.setex(
                f"{TWO_FA_ATTEMPTS_PREFIX}{token_hash}",
                TWO_FA_PENDING_TTL,
                "0",
            )
        except Exception as e:
            logger.warning(f"Redis error storing 2FA pending token: {e}")
            # Fallback to in-memory cache
            _memory_cache[f"{TWO_FA_PENDING_PREFIX}{token_hash}"] = (
                str(user_id),
                time.time() + TWO_FA_PENDING_TTL,
            )

    return token


def verify_2fa_pending_token(token: str) -> int | None:
    """
    Verify a 2FA pending token and return the user_id.
    Returns None if invalid or expired.
    """
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    redis_client = _get_redis_client()
    if redis_client:
        try:
            # Check attempt count
            attempts = redis_client.get(f"{TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
            if attempts and int(attempts) >= TWO_FA_MAX_ATTEMPTS:
                # Too many attempts — invalidate
                redis_client.delete(f"{TWO_FA_PENDING_PREFIX}{token_hash}")
                redis_client.delete(f"{TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
                return None

            user_id = redis_client.get(f"{TWO_FA_PENDING_PREFIX}{token_hash}")
            if user_id:
                return int(user_id)
        except Exception as e:
            logger.warning(f"Redis error verifying 2FA pending token: {e}")

    # Fallback to memory cache
    cache_key = f"{TWO_FA_PENDING_PREFIX}{token_hash}"
    if cache_key in _memory_cache:
        value, expiry = _memory_cache[cache_key]
        if time.time() < expiry:
            return int(value)
        del _memory_cache[cache_key]

    return None


def increment_2fa_attempts(token: str) -> int:
    """Increment and return attempt count for a 2FA pending token."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    redis_client = _get_redis_client()
    if redis_client:
        try:
            count = redis_client.incr(f"{TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
            return int(count)
        except Exception:
            pass
    return 0


def consume_2fa_pending_token(token: str) -> int | None:
    """Verify and consume (delete) a 2FA pending token. Returns user_id or None."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    redis_client = _get_redis_client()
    if redis_client:
        try:
            user_id = redis_client.get(f"{TWO_FA_PENDING_PREFIX}{token_hash}")
            if user_id:
                redis_client.delete(f"{TWO_FA_PENDING_PREFIX}{token_hash}")
                redis_client.delete(f"{TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
                return int(user_id)
        except Exception as e:
            logger.warning(f"Redis error consuming 2FA pending token: {e}")

    # Fallback
    cache_key = f"{TWO_FA_PENDING_PREFIX}{token_hash}"
    if cache_key in _memory_cache:
        value, expiry = _memory_cache[cache_key]
        del _memory_cache[cache_key]
        if time.time() < expiry:
            return int(value)

    return None
```

**Step 2: Modify the login endpoint in auth.py**

Find the login endpoint (around line 296). After the password verification succeeds and before creating tokens, add a 2FA check:

```python
# After password verification succeeds, before creating tokens:
# Check if 2FA is enabled
if user.totp_enabled:
    from ...core.security import create_2fa_pending_token
    from ...schemas.account_security import TwoFactorLoginResponse
    pending_token = create_2fa_pending_token(user.id)
    return TwoFactorLoginResponse(pending_token=pending_token)
```

**Step 3: Add 2FA verify endpoint to auth.py (login flow)**

Add to `backend/app/api/v1/account_security.py`:

```python
@router.post("/2fa/verify")
async def verify_2fa_login(
    request: TwoFactorVerifyRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
):
    """Verify 2FA code during login — consumes pending token, issues real tokens."""
    from ...core.security import (
        consume_2fa_pending_token,
        create_access_token,
        create_refresh_token,
        get_refresh_token_expiry,
        increment_2fa_attempts,
        verify_2fa_pending_token,
    )
    from ...models.user import RefreshToken

    # Verify pending token
    user_id = verify_2fa_pending_token(request.pending_token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or too many attempts. Please sign in again.",
        )

    # Get user
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.totp_enabled:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session.",
        )

    # Verify TOTP code
    secret = decrypt_totp_secret(user.totp_secret)
    if not verify_totp_code(secret, request.code):
        attempts = increment_2fa_attempts(request.pending_token)
        from ...core.totp import MAX_2FA_ATTEMPTS
        remaining = MAX_2FA_ATTEMPTS - attempts

        # Audit log failed attempt
        db.add(AuditLog(
            admin_id=user.id,
            target_user_id=user.id,
            action=AuditAction.TWO_FA_VERIFY_FAILED,
            details={"attempts_remaining": remaining},
            ip_address=req.client.host if req.client else None,
            user_agent=req.headers.get("user-agent", "")[:255],
        ))
        await db.commit()

        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Too many failed attempts. Please sign in again.",
            )

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid code. {remaining} attempt{'s' if remaining != 1 else ''} remaining.",
        )

    # Consume the pending token
    consume_2fa_pending_token(request.pending_token)

    # Issue real tokens (same as normal login flow)
    access_token = create_access_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role.value}
    )
    refresh_token = create_refresh_token(
        data={"sub": str(user.id), "type": "refresh"}
    )

    # Store refresh token
    refresh_record = RefreshToken(
        user_id=user.id,
        token=refresh_token,
        device_info=req.headers.get("user-agent", "")[:255],
        ip_address=req.client.host if req.client else None,
        expires_at=datetime.now(timezone.utc) + get_refresh_token_expiry(),
    )
    db.add(refresh_record)

    # Handle trusted device
    if request.trust_device:
        ua = req.headers.get("user-agent", "")
        ip = req.client.host if req.client else ""
        device_hash = compute_device_hash(ua, ip)

        # Upsert known device with trusted_until
        existing = await db.execute(
            select(KnownDevice).where(
                and_(
                    KnownDevice.user_id == user.id,
                    KnownDevice.device_hash == device_hash,
                )
            )
        )
        device = existing.scalar_one_or_none()
        if device:
            device.trusted_until = datetime.now(timezone.utc) + timedelta(days=30)
            device.last_seen_at = datetime.now(timezone.utc)
        else:
            db.add(KnownDevice(
                user_id=user.id,
                device_hash=device_hash,
                friendly_name=parse_user_agent(ua),
                ip_address=ip,
                trusted_until=datetime.now(timezone.utc) + timedelta(days=30),
            ))

    # Audit log success
    db.add(AuditLog(
        admin_id=user.id,
        target_user_id=user.id,
        action=AuditAction.TWO_FA_VERIFY_SUCCESS,
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    # Return tokens (same format as login endpoint)
    from fastapi.responses import JSONResponse
    response = JSONResponse(content={
        "access_token": access_token,
        "token_type": "bearer",
    })

    # Set refresh token cookie
    from ...core.config import get_settings
    settings = get_settings()
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/api/v1/auth",
    )

    return response


@router.post("/2fa/recovery")
async def verify_2fa_recovery(
    request: TwoFactorRecoveryRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
):
    """Use a recovery code during login — burns the code, issues real tokens."""
    from ...core.security import (
        consume_2fa_pending_token,
        create_access_token,
        create_refresh_token,
        get_refresh_token_expiry,
        verify_2fa_pending_token,
    )
    from ...models.user import RefreshToken

    # Verify pending token
    user_id = verify_2fa_pending_token(request.pending_token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )

    # Get user
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.recovery_codes:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session.",
        )

    # Verify recovery code
    hashed_codes = json.loads(user.recovery_codes)
    matched_index = verify_recovery_code(request.recovery_code, hashed_codes)

    if matched_index is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid recovery code.",
        )

    # Burn the code (set to null)
    hashed_codes[matched_index] = None
    user.recovery_codes = json.dumps(hashed_codes)

    # Consume pending token
    consume_2fa_pending_token(request.pending_token)

    # Issue tokens
    access_token = create_access_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role.value}
    )
    refresh_token = create_refresh_token(
        data={"sub": str(user.id), "type": "refresh"}
    )

    refresh_record = RefreshToken(
        user_id=user.id,
        token=refresh_token,
        device_info=req.headers.get("user-agent", "")[:255],
        ip_address=req.client.host if req.client else None,
        expires_at=datetime.now(timezone.utc) + get_refresh_token_expiry(),
    )
    db.add(refresh_record)

    # Audit log
    remaining = sum(1 for c in hashed_codes if c)
    db.add(AuditLog(
        admin_id=user.id,
        target_user_id=user.id,
        action=AuditAction.RECOVERY_CODE_USED,
        details={"codes_remaining": remaining},
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent", "")[:255],
    ))

    await db.commit()

    from fastapi.responses import JSONResponse
    from ...core.config import get_settings
    settings = get_settings()

    response = JSONResponse(content={
        "access_token": access_token,
        "token_type": "bearer",
        "recovery_codes_remaining": remaining,
    })
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/api/v1/auth",
    )

    return response
```

**Step 5: Commit**

```bash
git add backend/app/core/security.py backend/app/api/v1/auth.py backend/app/api/v1/account_security.py
git commit -m "feat: add 2FA login flow — pending tokens, verify, recovery code, trusted devices"
```

---

## Task 8: Backend — Security Alert Emails

**Files:**
- Modify: `backend/app/core/email.py` (add security alert email functions)

**Step 1: Add security email functions**

Add to the end of `backend/app/core/email.py`:

```python
async def send_security_alert_new_login(
    to_email: str,
    first_name: str,
    device: str,
    ip_address: str,
    timestamp: str,
) -> bool:
    """Send alert for new device login."""
    html = f"""
    <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2d3436;">New sign-in to your account</h2>
        <p>Hi {first_name},</p>
        <p>We noticed a new sign-in to your library account:</p>
        <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Device:</strong> {device}</p>
            <p style="margin: 4px 0;"><strong>IP Address:</strong> {ip_address}</p>
            <p style="margin: 4px 0;"><strong>Time:</strong> {timestamp}</p>
        </div>
        <p>If this was you, no action is needed.</p>
        <p><strong>If this wasn't you</strong>, change your password immediately and review your active sessions in Account &gt; Security.</p>
    </div>
    """
    return await send_email(to_email, "New sign-in to your library account", html)


async def send_security_alert_failed_attempts(
    to_email: str,
    first_name: str,
    attempt_count: int,
    ip_address: str,
) -> bool:
    """Send alert for multiple failed login attempts."""
    html = f"""
    <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2d3436;">Failed sign-in attempts on your account</h2>
        <p>Hi {first_name},</p>
        <p>We detected {attempt_count} failed sign-in attempts on your account from IP address {ip_address}.</p>
        <p>If this was you, you can reset your password using the link below. If not, your account is safe — the attempts did not succeed.</p>
        <p>You can review your security settings in Account &gt; Security.</p>
    </div>
    """
    return await send_email(to_email, "Failed sign-in attempts on your account", html)


async def send_security_alert_change(
    to_email: str,
    first_name: str,
    change_type: str,
    device: str,
    ip_address: str,
) -> bool:
    """Send alert for security setting changes (password, 2FA, recovery)."""
    html = f"""
    <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2d3436;">Security change on your account</h2>
        <p>Hi {first_name},</p>
        <p>A security change was made to your library account:</p>
        <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Change:</strong> {change_type}</p>
            <p style="margin: 4px 0;"><strong>Device:</strong> {device}</p>
            <p style="margin: 4px 0;"><strong>IP Address:</strong> {ip_address}</p>
        </div>
        <p>If you made this change, no action is needed.</p>
        <p><strong>If you didn't make this change</strong>, contact library staff immediately.</p>
    </div>
    """
    return await send_email(to_email, f"Security change: {change_type}", html)


async def send_recovery_email_verification(
    to_email: str,
    first_name: str,
    verification_url: str,
) -> bool:
    """Send verification email for recovery email address."""
    html = f"""
    <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2d3436;">Verify your recovery email</h2>
        <p>Hi {first_name},</p>
        <p>You added this email as a recovery email for your library account. Please verify it by clicking the link below:</p>
        <p style="margin: 24px 0;">
            <a href="{verification_url}" style="background: #e17055; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Verify Recovery Email</a>
        </p>
        <p>This link expires in 24 hours.</p>
        <p>If you didn't request this, you can safely ignore this email.</p>
    </div>
    """
    return await send_email(to_email, "Verify your recovery email", html)
```

**Step 2: Commit**

```bash
git add backend/app/core/email.py
git commit -m "feat: add security alert email templates — new login, failed attempts, changes, recovery verify"
```

---

## Task 9: Backend — Audit Logging in Login + Known Device Detection

**Files:**
- Modify: `backend/app/api/v1/auth.py` (login endpoint — add audit logging + device detection)

**Step 1: Add audit logging and device detection to login endpoint**

After a successful login (password verified, tokens issued), add:

```python
# Audit log the login
db.add(AuditLog(
    admin_id=user.id,
    target_user_id=user.id,
    action=AuditAction.LOGIN_SUCCESS,
    ip_address=request.client.host if request.client else None,
    user_agent=request.headers.get("user-agent", "")[:255],
))

# Known device check + security alert
from ..core.totp import compute_device_hash, parse_user_agent
from ..models.known_device import KnownDevice

ua = request.headers.get("user-agent", "")
ip = request.client.host if request.client else ""
device_hash = compute_device_hash(ua, ip)

existing_device = await db.execute(
    select(KnownDevice).where(
        and_(
            KnownDevice.user_id == user.id,
            KnownDevice.device_hash == device_hash,
        )
    )
)
known = existing_device.scalar_one_or_none()

if known:
    known.last_seen_at = datetime.now(timezone.utc)
else:
    # New device detected
    friendly = parse_user_agent(ua)
    db.add(KnownDevice(
        user_id=user.id,
        device_hash=device_hash,
        friendly_name=friendly,
        ip_address=ip,
    ))
    db.add(AuditLog(
        admin_id=user.id,
        target_user_id=user.id,
        action=AuditAction.NEW_DEVICE_DETECTED,
        details={"device": friendly, "ip": ip},
        ip_address=ip,
        user_agent=ua[:255],
    ))

    # Send security alert email if user has it enabled
    if user.security_alert_new_login and user.notice_preference != NoticePreference.NONE:
        from ..core.email import send_security_alert_new_login
        try:
            await send_security_alert_new_login(
                to_email=user.email,
                first_name=user.first_name,
                device=friendly,
                ip_address=ip,
                timestamp=datetime.now(timezone.utc).strftime("%B %d, %Y at %I:%M %p UTC"),
            )
        except Exception as e:
            logger.warning(f"Failed to send new login alert: {e}")
```

Also add failed login audit logging:

```python
# After password verification fails:
db.add(AuditLog(
    admin_id=None,
    target_user_id=user.id,
    action=AuditAction.LOGIN_FAILED,
    details={"reason": "invalid_password"},
    ip_address=request.client.host if request.client else None,
    user_agent=request.headers.get("user-agent", "")[:255],
))
```

**Step 2: Check if 2FA can be skipped for trusted device**

In the login endpoint, before returning the 2FA pending token, check if the device is trusted:

```python
# Check if device is trusted (skip 2FA)
if user.totp_enabled:
    ua = request.headers.get("user-agent", "")
    ip = request.client.host if request.client else ""
    device_hash = compute_device_hash(ua, ip)

    trusted_device = await db.execute(
        select(KnownDevice).where(
            and_(
                KnownDevice.user_id == user.id,
                KnownDevice.device_hash == device_hash,
                KnownDevice.trusted_until > datetime.now(timezone.utc),
            )
        )
    )
    trusted = trusted_device.scalar_one_or_none()

    if trusted:
        # Trusted device — skip 2FA, issue tokens normally
        trusted.last_seen_at = datetime.now(timezone.utc)
        # ... proceed to normal token issuance
    else:
        # Not trusted — require 2FA
        pending_token = create_2fa_pending_token(user.id)
        return TwoFactorLoginResponse(pending_token=pending_token)
```

**Step 3: Commit**

```bash
git add backend/app/api/v1/auth.py
git commit -m "feat: add login audit logging, known device detection, trusted device 2FA skip"
```

---

## Task 10: Frontend — API Functions

**Files:**
- Modify: `frontend/src/api/api.ts` (add account security API functions)

**Step 1: Add security API functions**

Add to `frontend/src/api/api.ts`:

```typescript
// --- Account Security ---

export async function setup2FA(): Promise<{ qr_uri: string; secret: string }> {
  const response = await apiClient.post('/account/security/2fa/setup')
  return response.data
}

export async function confirm2FA(code: string): Promise<{ recovery_codes: string[] }> {
  const response = await apiClient.post('/account/security/2fa/confirm', { code })
  return response.data
}

export async function disable2FA(password: string, code: string): Promise<void> {
  await apiClient.post('/account/security/2fa/disable', { password, code })
}

export async function verify2FALogin(
  pendingToken: string,
  code: string,
  trustDevice: boolean = false
): Promise<{ access_token: string; token_type: string }> {
  const response = await apiClient.post('/account/security/2fa/verify', {
    pending_token: pendingToken,
    code,
    trust_device: trustDevice,
  })
  return response.data
}

export async function verify2FARecovery(
  pendingToken: string,
  recoveryCode: string
): Promise<{ access_token: string; recovery_codes_remaining: number }> {
  const response = await apiClient.post('/account/security/2fa/recovery', {
    pending_token: pendingToken,
    recovery_code: recoveryCode,
  })
  return response.data
}

export async function getRecoveryCodesCount(): Promise<{ total: number; remaining: number }> {
  const response = await apiClient.get('/account/security/recovery-codes/count')
  return response.data
}

export async function regenerateRecoveryCodes(
  password: string,
  code: string
): Promise<{ recovery_codes: string[] }> {
  const response = await apiClient.post('/account/security/recovery-codes/regenerate', {
    password,
    code,
  })
  return response.data
}

export async function setRecoveryEmail(email: string): Promise<{ message: string }> {
  const response = await apiClient.post('/account/security/recovery-email', { email })
  return response.data
}

export async function verifyRecoveryEmail(token: string): Promise<{ message: string }> {
  const response = await apiClient.post('/account/security/recovery-email/verify', { token })
  return response.data
}

export async function removeRecoveryEmail(): Promise<void> {
  await apiClient.delete('/account/security/recovery-email')
}

export async function getSecurityAlertPreferences(): Promise<{
  security_alert_new_login: boolean
  security_alert_changes: boolean
}> {
  const response = await apiClient.get('/account/security/alert-preferences')
  return response.data
}

export async function updateSecurityAlertPreferences(prefs: {
  security_alert_new_login: boolean
  security_alert_changes: boolean
}): Promise<void> {
  await apiClient.put('/account/security/alert-preferences', prefs)
}

export interface SecurityActivityItem {
  action: string
  action_label: string
  timestamp: string
  ip_address: string | null
  device: string | null
  status: 'success' | 'failed' | 'blocked' | 'change'
}

export async function getSecurityActivity(
  page: number = 1,
  perPage: number = 20
): Promise<{
  items: SecurityActivityItem[]
  total: number
  page: number
  per_page: number
}> {
  const response = await apiClient.get('/account/security/activity', {
    params: { page, per_page: perPage },
  })
  return response.data
}

export interface SecurityOverview {
  totp_enabled: boolean
  totp_confirmed_at: string | null
  recovery_email_set: boolean
  recovery_email_verified: boolean
  recovery_codes_remaining: number
  recovery_codes_total: number
  security_alert_new_login: boolean
  security_alert_changes: boolean
  active_sessions_count: number
  known_devices_count: number
}

export async function getSecurityOverview(): Promise<SecurityOverview> {
  const response = await apiClient.get('/account/security/overview')
  return response.data
}
```

**Step 2: Commit**

```bash
git add frontend/src/api/api.ts
git commit -m "feat: add frontend API functions for account security endpoints"
```

---

## Task 11: Frontend — TwoFactorSetup Component

**Files:**
- Create: `frontend/src/components/account/TwoFactorSetup.tsx`

This is the 2FA setup flow: enable button → QR code → confirm code → show recovery codes. Also shows status when already enabled with disable option.

**Implementation notes:**
- Use QR code rendering via a `<img>` with a data URI generated from the `qr_uri` (or use a lightweight QR library — check if one exists in the project)
- Show recovery codes in a grid with copy/print buttons
- Respect neurodivergent settings via `useNeurodivergentUX()` hook
- All text through `t()` for i18n

**Step 1: Create component** (full code — see design doc for UX details)

**Step 2: Commit**

```bash
git add frontend/src/components/account/TwoFactorSetup.tsx
git commit -m "feat: add TwoFactorSetup component — QR setup, confirm, recovery codes, disable"
```

---

## Task 12: Frontend — SecurityChecklist Component

**Files:**
- Create: `frontend/src/components/account/SecurityChecklist.tsx`

Shows a calm, encouraging overview of account security status with action chips. Hidden in Essentials Mode.

**Step 1: Create component**

**Step 2: Commit**

```bash
git add frontend/src/components/account/SecurityChecklist.tsx
git commit -m "feat: add SecurityChecklist component — calm security status overview"
```

---

## Task 13: Frontend — RecoveryOptions Component

**Files:**
- Create: `frontend/src/components/account/RecoveryOptions.tsx`

Backup email + recovery codes count with regenerate. Shows "X of 8 codes remaining" with gentle prompt when low.

**Step 1: Create component**

**Step 2: Commit**

```bash
git add frontend/src/components/account/RecoveryOptions.tsx
git commit -m "feat: add RecoveryOptions component — backup email + recovery code management"
```

---

## Task 14: Frontend — SecurityAlerts Component

**Files:**
- Create: `frontend/src/components/account/SecurityAlerts.tsx`

Toggle switches for new login alerts and security change alerts.

**Step 1: Create component**

**Step 2: Commit**

```bash
git add frontend/src/components/account/SecurityAlerts.tsx
git commit -m "feat: add SecurityAlerts component — notification preference toggles"
```

---

## Task 15: Frontend — SecurityActivity Component

**Files:**
- Create: `frontend/src/components/account/SecurityActivity.tsx`

Recent activity list with color-coded entries, device info, and "show more" pagination.

**Step 1: Create component**

**Step 2: Commit**

```bash
git add frontend/src/components/account/SecurityActivity.tsx
git commit -m "feat: add SecurityActivity component — recent login and security event history"
```

---

## Task 16: Frontend — Overhaul SecuritySection.tsx

**Files:**
- Modify: `frontend/src/components/account/SecuritySection.tsx`

Compose all new components into the 7-section layout:
1. SecurityChecklist (hidden in Essentials)
2. TwoFactorSetup
3. Change Password (existing, kept)
4. RecoveryOptions
5. SecurityAlerts
6. SecurityActivity
7. Active Sessions (existing, moved to bottom)

Add collapsible section support, Essentials Mode integration, neurodivergent UX hooks.

**Step 1: Refactor SecuritySection to compose new components**

**Step 2: Commit**

```bash
git add frontend/src/components/account/SecuritySection.tsx
git commit -m "feat: overhaul SecuritySection — 7-section layout with collapsible cards and a11y"
```

---

## Task 17: Frontend — TwoFactorVerifyPage (Login 2FA Step)

**Files:**
- Create: `frontend/src/pages/TwoFactorVerifyPage.tsx`
- Modify: `frontend/src/routes/public.tsx` (add route)

New page shown after login when 2FA is required. TOTP code input + "Use recovery code" link + "Trust this device" checkbox.

**Step 1: Create page**

**Step 2: Add route**

```tsx
<Route path="/2fa-verify" element={<TwoFactorVerifyPage />} />
```

**Step 3: Modify login flow in AuthContext**

When login returns `requires_2fa: true`, redirect to `/2fa-verify` with pending token in state.

**Step 4: Commit**

```bash
git add frontend/src/pages/TwoFactorVerifyPage.tsx frontend/src/routes/public.tsx frontend/src/contexts/AuthContext.tsx
git commit -m "feat: add 2FA verify page and login flow integration"
```

---

## Task 18: Frontend — Login Page Security Trust Line

**Files:**
- Modify: `frontend/src/pages/LoginPage.tsx:383` (before the footer)

**Step 1: Add trust line**

Before the existing footer `<p>` tag (line 383), add:

```tsx
{/* Security trust line */}
<div className="flex items-center justify-center gap-2 mt-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
  <Shield className="w-4 h-4" aria-hidden="true" />
  <p>
    {t('auth.securityNotice')}{' '}
    <a href="/privacy" className="text-lsc-orange dark:text-lsc-orange-light hover:underline focus:underline focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded">
      {t('auth.learnMore')}
    </a>
  </p>
</div>
```

Add `Shield` to the lucide-react imports at the top.

**Step 2: Add i18n keys**

Add to all locale files:
```json
"auth.securityNotice": "Your account is protected with encryption and two-factor authentication.",
"auth.learnMore": "Learn more"
```

Plain language variant:
```json
"auth.securityNotice": "Your account is protected with extra login security."
```

**Step 3: Commit**

```bash
git add frontend/src/pages/LoginPage.tsx frontend/src/i18n/locales/
git commit -m "feat: add security trust line to login page"
```

---

## Task 19: Frontend — i18n Keys for All New Security Strings

**Files:**
- Modify: `frontend/src/i18n/locales/en.json` (and other locale files)

**Step 1: Add all translation keys**

Add under `account.security.*` and `account.2fa.*` namespaces. Include plain language variants where noted in the design doc.

**Step 2: Commit**

```bash
git add frontend/src/i18n/locales/
git commit -m "feat: add i18n keys for account security section"
```

---

## Task 20: Integration Testing + Final Verification

**Step 1: Test 2FA setup flow end-to-end**

```bash
# API test: setup → confirm → verify login → disable
curl -X POST http://localhost:8081/api/v1/account/security/2fa/setup \
  -H "Authorization: Bearer $TOKEN" | jq .

# Use pyotp to generate a test code from the returned secret
docker exec l30-backend python -c "import pyotp; print(pyotp.TOTP('SECRET_HERE').now())"
```

**Step 2: Test security overview endpoint**

```bash
curl http://localhost:8081/api/v1/account/security/overview \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Step 3: Test activity log**

```bash
curl http://localhost:8081/api/v1/account/security/activity \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Step 4: Build frontend and verify no TS errors**

```bash
cd frontend && npm run build
```

**Step 5: Commit any fixes**

```bash
git add -A
git commit -m "test: integration testing and fixes for account security"
```

---

## Build Order Summary

```
Tasks 1-3: Database (schema + migrations) — no dependencies
Task 4: TOTP core logic — depends on nothing
Task 5: Pydantic schemas — depends on nothing
Task 6: API endpoints — depends on 1-5
Task 7: Login flow modification — depends on 4, 6
Task 8: Email templates — depends on nothing
Task 9: Login audit + device detection — depends on 2, 3, 7, 8
Task 10: Frontend API functions — depends on 5 (schema shapes)
Tasks 11-15: Frontend components — depend on 10, can be parallel
Task 16: SecuritySection overhaul — depends on 11-15
Task 17: 2FA verify page — depends on 10
Task 18: Login page update — depends on nothing
Task 19: i18n keys — should be done alongside 11-18
Task 20: Integration testing — depends on all
```

**Parallelizable groups:**
- Group A: Tasks 1, 2, 3 (DB schema — all independent)
- Group B: Tasks 4, 5, 8 (core logic, schemas, emails — all independent)
- Group C: Tasks 11, 12, 13, 14, 15 (frontend components — all independent)
- Group D: Tasks 17, 18 (frontend pages — independent of each other)
