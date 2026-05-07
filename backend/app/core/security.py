# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import asyncio
import hashlib
import logging
import re
import secrets
import time
from collections import OrderedDict
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any, Optional

try:
    import redis as redis_module

    REDIS_AVAILABLE = True
except ImportError:
    redis_module = None
    REDIS_AVAILABLE = False

if TYPE_CHECKING:
    import redis

import jwt
from jwt.exceptions import PyJWTError as JWTError
import bcrypt

from .cache_strategies import CacheTTL

from .config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()


def generate_library_card() -> str:
    """Generate a unique library card number."""
    import string

    # Format: LSC-XXXX-XXXX where X is alphanumeric
    # SECURITY: Use secrets module for cryptographically secure generation
    alphabet = string.ascii_uppercase + string.digits
    part1 = ''.join(secrets.choice(alphabet) for _ in range(4))
    part2 = ''.join(secrets.choice(alphabet) for _ in range(4))
    return f"{branding.CARD_PREFIX}-{part1}-{part2}"

# Number of previous passwords to check for password reuse prevention
PASSWORD_HISTORY_COUNT = 5

# Common weak passwords to block
COMMON_PASSWORDS = {
    "password",
    "password123",
    "password123!",
    "123456",
    "12345678",
    "qwerty",
    "abc123",
    "monkey",
    "1234567",
    "letmein",
    "trustno1",
    "dragon",
    "baseball",
    "iloveyou",
    "master",
    "sunshine",
    "ashley",
    "foobar",
    "passw0rd",
    "shadow",
    "123123",
    "654321",
    "superman",
    "qazwsx",
    "michael",
    "football",
    "password1",
    "password12",
    "princess",
    "admin",
    "welcome",
}

# Redis client for token revocation list
_redis_client: Optional["redis.Redis"] = None

# In-memory cache for graceful Redis degradation (circuit breaker)
# Maps token_hash -> timestamp_verified
_TOKEN_VERIFY_CACHE: OrderedDict[str, float] = OrderedDict()
_TOKEN_CACHE_MAX_SIZE = 10000
_TOKEN_CACHE_TTL_SECONDS = CacheTTL.MEDIUM  # 5 minutes — accept this security window during Redis outage
_redis_available = True
_redis_last_check = 0.0
_REDIS_RETRY_INTERVAL = 10.0  # seconds between Redis reconnection attempts
_redis_last_warning = 0.0
_REDIS_WARNING_INTERVAL = 60.0  # seconds between Redis warning log messages


def get_redis_client() -> Optional["redis.Redis"]:
    """Get or create Redis client for token revocation list.

    Returns:
        redis.Redis: Redis client instance or None if Redis not available
    """
    global _redis_client
    if not REDIS_AVAILABLE:
        return None

    if _redis_client is None:
        try:
            _redis_client = redis_module.from_url(settings.redis_url, decode_responses=True)
            _redis_client.ping()
        except Exception as e:
            logger.warning("Failed to connect to Redis for token revocation list: %s", e)
            _redis_client = None

    return _redis_client


def _token_revocation_key(token: str) -> str:
    """Derive a Redis key for token revocation using SHA-256.

    SECURITY: Using a hash instead of the raw JWT prevents leaking full tokens
    in Redis key space and keeps keys a fixed, compact size.
    """
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    return f"token_revocation:{token_hash}"


def _get_token_hash(token: str) -> str:
    """Extract the hash portion used for cache keys.

    Returns the SHA-256 hex digest of the token, which matches the hash
    used in _token_revocation_key().
    """
    return hashlib.sha256(token.encode()).hexdigest()


def _cache_put(token_hash: str, timestamp: float) -> None:
    """Add a verified token to the in-memory cache, evicting oldest if full."""
    # Move to end if already present (LRU behavior)
    if token_hash in _TOKEN_VERIFY_CACHE:
        _TOKEN_VERIFY_CACHE.move_to_end(token_hash)
    _TOKEN_VERIFY_CACHE[token_hash] = timestamp
    # Evict oldest entries if cache exceeds max size
    while len(_TOKEN_VERIFY_CACHE) > _TOKEN_CACHE_MAX_SIZE:
        _TOKEN_VERIFY_CACHE.popitem(last=False)


def _cache_check(token_hash: str) -> bool | None:
    """Check if a token hash is in the in-memory cache and still valid.

    Returns:
        True if cached and still within TTL (token was recently verified as non-revoked).
        None if not cached or cache entry has expired.
    """
    if token_hash not in _TOKEN_VERIFY_CACHE:
        return None
    cached_time = _TOKEN_VERIFY_CACHE[token_hash]
    if time.monotonic() - cached_time > _TOKEN_CACHE_TTL_SECONDS:
        # Expired entry — remove it
        _TOKEN_VERIFY_CACHE.pop(token_hash, None)
        return None
    return True


def is_token_revoked(token: str) -> bool:
    """Check if token is in the revocation list.

    Uses a circuit breaker pattern with an in-memory LRU cache for graceful
    Redis degradation. When Redis is available, tokens are checked against
    the revocation list and non-revoked tokens are cached. When Redis is
    unavailable, recently-verified tokens are allowed through using the cache,
    while unknown tokens are still rejected (fail-secure).

    SECURITY: Fails CLOSED for tokens that were never verified — only tokens
    that were recently confirmed as non-revoked get a grace period during
    Redis outages. This balances availability (no mass logout) with security
    (unknown tokens are still rejected).

    Args:
        token: JWT token to check

    Returns:
        True if token is revoked OR revocation status cannot be determined
        for unknown tokens
    """
    global _redis_available, _redis_last_check, _redis_last_warning

    token_hash = _get_token_hash(token)
    now = time.monotonic()

    # --- Normal path: try Redis first ---
    if _redis_available or (now - _redis_last_check >= _REDIS_RETRY_INTERVAL):
        try:
            redis_client = get_redis_client()
            if redis_client is None:
                raise ConnectionError("Redis client unavailable")

            revocation_key = _token_revocation_key(token)
            is_revoked = redis_client.exists(revocation_key) > 0

            # Redis is working — mark as available
            if not _redis_available:
                logger.info("Redis connection restored for token revocation checks")
            _redis_available = True

            # Cache non-revoked tokens for fallback during future outages
            if not is_revoked:
                _cache_put(token_hash, now)

            return is_revoked

        except Exception as e:
            # Redis failed — enter degraded mode
            _redis_last_check = now
            if _redis_available or (now - _redis_last_warning >= _REDIS_WARNING_INTERVAL):
                logger.warning(
                    f"Redis unavailable for token revocation check: {str(e)} — "
                    f"falling back to in-memory cache for recently verified tokens"
                )
                _redis_last_warning = now
            _redis_available = False

    # --- Degraded path: Redis is down, use in-memory cache ---
    cache_result = _cache_check(token_hash)
    if cache_result is True:
        # Token was recently verified as non-revoked — allow it through
        return False

    # Unknown or expired token — fail-secure
    return True


def revoke_token(token: str, expiry_seconds: int) -> None:
    """Add token to revocation list with expiry matching token expiry.

    Args:
        token: JWT token to revoke
        expiry_seconds: Time in seconds until token expires

    Raises:
        Exception: If Redis is unavailable or revocation fails

    Security Note:
        This function raises exceptions on failure to ensure logout operations
        fail visibly when Redis is unavailable. This prevents the security risk
        of users believing they are logged out when their tokens are not actually
        revoked.
    """
    # Also remove from in-memory cache to ensure immediate logout
    token_hash = _get_token_hash(token)
    _TOKEN_VERIFY_CACHE.pop(token_hash, None)

    redis_client = get_redis_client()
    if redis_client is None:
        logger.error("Redis not available for token revocation - logout failed")
        raise Exception("Token revocation failed: Redis unavailable")

    try:
        revocation_key = _token_revocation_key(token)
        # Set with expiry so Redis automatically removes it
        redis_client.setex(revocation_key, expiry_seconds, "1")
        logger.debug("Token revoked with %ss expiry", expiry_seconds)
    except Exception as e:
        logger.error("Error revoking token: %s", e)
        # SECURITY: Raise exception to ensure logout fails visibly
        # Better to fail logout than silently allow continued access
        raise Exception(f"Token revocation failed: {str(e)}")


def get_token_cache_status() -> dict:
    """Return token verification cache status for monitoring.

    Provides visibility into the circuit breaker state, which is useful
    for operational monitoring and alerting when Redis is degraded.

    Returns:
        dict with keys: redis_available, cached_tokens, cache_max_size, cache_ttl_seconds
    """
    return {
        "redis_available": _redis_available,
        "cached_tokens": len(_TOKEN_VERIFY_CACHE),
        "cache_max_size": _TOKEN_CACHE_MAX_SIZE,
        "cache_ttl_seconds": _TOKEN_CACHE_TTL_SECONDS,
    }


class PasswordValidationError(Exception):
    """Raised when password doesn't meet requirements."""

    pass


def validate_password(password: str) -> None:
    """Validate password meets security requirements.

    Raises PasswordValidationError if password is invalid.
    """
    if len(password) < settings.password_min_length:
        raise PasswordValidationError(
            f"Password must be at least {settings.password_min_length} characters"
        )

    if not re.search(r"\d", password):
        raise PasswordValidationError("Password must contain at least one number")

    if not re.search(r"[a-z]", password):
        raise PasswordValidationError("Password must contain at least one lowercase letter")

    if not re.search(r"[A-Z]", password):
        raise PasswordValidationError("Password must contain at least one uppercase letter")

    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        raise PasswordValidationError("Password must contain at least one special character")

    if password.lower() in COMMON_PASSWORDS:
        raise PasswordValidationError(
            "Password is too common, please choose a stronger one"
        )


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a hashed password.

    Args:
        plain_password: The plain text password to verify
        hashed_password: The bcrypt hashed password to verify against

    Returns:
        bool: True if passwords match, False otherwise

    Security:
        - Catches bcrypt/passlib exceptions and returns False
        - Does not expose implementation details in error messages
    """
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception as e:
        # Log the real error for debugging but don't expose to caller
        logger.warning("Password verification error: %s: %s", type(e).__name__, e)
        # Return False instead of raising - treats verification errors same as invalid password
        return False


def hash_password(password: str) -> str:
    """Hash a password using bcrypt.

    Args:
        password: The plain text password to hash

    Returns:
        str: The bcrypt hashed password

    Raises:
        PasswordValidationError: If password cannot be hashed

    Security:
        - Wraps bcrypt hashing in error handling to prevent crashes
        - Gracefully handles edge case characters including null bytes
    """
    try:
        # Bcrypt can handle most characters including null bytes via binary encoding
        return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
    except Exception as e:
        # Catch any hashing errors and convert to validation error
        logger.warning("Password hashing error: %s: %s", type(e).__name__, e)
        raise PasswordValidationError("Password cannot be hashed: invalid characters")


async def verify_password_async(plain_password: str, hashed_password: str) -> bool:
    """Async version of verify_password — offloads bcrypt to a thread pool.

    BCrypt verification is CPU-intensive (100-300ms). Running it on the event loop
    blocks all concurrent requests. This wrapper runs it in a thread.
    """
    return await asyncio.to_thread(verify_password, plain_password, hashed_password)


async def hash_password_async(password: str) -> str:
    """Async version of hash_password — offloads bcrypt to a thread pool."""
    return await asyncio.to_thread(hash_password, password)


def create_access_token(
    subject: str | Any,
    expires_delta: timedelta | None = None,
    email: str | None = None,
    role: str | None = None,
    staff_role: str | None = None,
    **kwargs,
) -> str:
    """Create a JWT access token with required claims.

    Args:
        subject: User ID, unique identifier, or dictionary of claims.
                 If dict with "sub" key, that becomes the subject.
                 Otherwise will be converted to string.
        expires_delta: Optional custom expiry duration. Defaults to configured access_token_expire_minutes
        email: Optional email address. If not provided, a placeholder will be used
        role: Optional user role (e.g., 'ADMIN', 'STAFF', 'PATRON')
        staff_role: Optional staff specialization role (e.g., 'front_desk', 'cataloger', 'youth_services', 'manager')
        **kwargs: Additional claims to include in the token (e.g., permissions)

    Returns:
        str: Encoded JWT token

    Note:
        The token will always include:
        - sub: subject (user ID)
        - exp: expiry timestamp
        - email: user email (required by verify_token)
        - type: "access" to indicate this is an access token
        - role: user role (if provided)
        - staff_role: staff specialization (if provided)

    Signing Key Selection:
        - Uses JWT_SECRET_KEY if configured (primary key for key rotation)
        - Falls back to SECRET_KEY for backwards compatibility
    """
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.access_token_expire_minutes
        )

    # Handle dictionary subject or extract claims
    if isinstance(subject, dict):
        # Merge dictionary claims into kwargs
        subject_dict = subject.copy()
        # Extract sub and email from the dictionary if present
        sub_value = subject_dict.pop("sub", str(subject_dict))
        email_value = subject_dict.pop("email", email)
        # Merge remaining claims
        kwargs = {**subject_dict, **kwargs}
    else:
        sub_value = str(subject)
        email_value = email

    # Ensure email is provided or use a sensible default
    if email_value is None:
        email_value = f"user-{sub_value}@library.local"

    to_encode = {
        "sub": sub_value,
        "exp": expire,
        "email": email_value,
        "type": "access",
    }

    # Add role if provided
    if role is not None:
        to_encode["role"] = role

    # Add staff_role if provided
    if staff_role is not None:
        to_encode["staff_role"] = staff_role

    # Include any additional claims
    to_encode.update(kwargs)

    # Use primary JWT key if configured, otherwise fall back to secret_key
    signing_key = settings.jwt_secret_key or settings.secret_key
    return jwt.encode(to_encode, signing_key, algorithm=settings.algorithm)


def create_refresh_token() -> str:
    """Generate a secure random refresh token."""
    return secrets.token_urlsafe(32)


def create_reset_token() -> str:
    """Generate a secure random password reset token."""
    return secrets.token_urlsafe(32)


def hash_reset_token(token: str) -> str:
    """Hash a password reset token using SHA-256.

    Args:
        token: The plain text reset token to hash

    Returns:
        str: The SHA-256 hex digest of the token

    Note:
        SHA-256 is used instead of bcrypt because:
        - Reset tokens are already cryptographically random (high entropy)
        - Fast lookup is acceptable since tokens can't be brute-forced
        - We need constant-time database lookups
    """
    return hashlib.sha256(token.encode()).hexdigest()

def hash_refresh_token(token: str) -> str:
    """Hash a refresh token using SHA-256 for secure storage."""
    return hashlib.sha256(token.encode()).hexdigest()


def verify_reset_token(plain_token: str, hashed_token: str) -> bool:
    """Verify a plain reset token against a hashed token.

    Args:
        plain_token: The plain text token from the user
        hashed_token: The hashed token stored in the database

    Returns:
        bool: True if tokens match, False otherwise

    Security:
        Uses constant-time comparison to reduce timing side channels.
    """
    computed_hash = hash_reset_token(plain_token)
    return secrets.compare_digest(computed_hash, hashed_token)


def create_verification_token() -> str:
    """Generate a secure random email verification token."""
    return secrets.token_urlsafe(32)


def decode_token(token: str) -> str | None:
    """Legacy function for backward compatibility.

    Decodes token and returns the 'sub' claim only.
    Use verify_token() for comprehensive validation.

    SECURITY: Enforces expiry validation to prevent accepting expired tokens.
    Supports key rotation by trying primary key first, then previous key.
    """
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key or settings.secret_key,
            algorithms=[settings.algorithm],
            options={"verify_exp": True},
        )
        return payload.get("sub")
    except (jwt.InvalidSignatureError, JWTError):
        # If primary key fails and previous key is configured, try it
        if settings.jwt_secret_key_previous:
            try:
                payload = jwt.decode(
                    token,
                    settings.jwt_secret_key_previous,
                    algorithms=[settings.algorithm],
                    options={"verify_exp": True},
                )
                user_id = payload.get("sub")
                if user_id:
                    logger.info(
                        "Token verified with previous key during rotation — user %s should refresh soon",
                        user_id
                    )
                return user_id
            except JWTError:
                return None
        return None


def verify_token(token: str, check_revocation: bool = True) -> dict[str, Any]:
    """Verify and validate JWT token with comprehensive security checks.

    This function performs strict validation of JWT tokens including:
    - Token format and structure verification
    - Signature validation with the correct key (tries primary, then previous key)
    - Token expiry verification (exp claim)
    - Required claims validation (sub, email)
    - Algorithm allowlisting (HS256 only, rejects "none" algorithm)
    - Token revocation check (if enabled)

    Args:
        token: The JWT token string to verify
        check_revocation: Whether to check if token is revoked (default: True)

    Returns:
        dict: The decoded token payload containing all claims

    Raises:
        JWTError: If token format is invalid or signature is invalid
        jwt.ExpiredSignatureError: If token has expired
        jwt.JWTClaimsError: If required claims are missing

    Security Notes:
        - Only accepts HS256 algorithm to prevent algorithm confusion attacks
        - Strictly validates token expiry using 'exp' claim
        - Requires both 'sub' and 'email' claims to be present
        - Rejects "none" algorithm and unsigned tokens
        - Does not accept tokens without expiry
        - Checks token revocation when check_revocation=True
        - Supports JWT key rotation: tries primary key first, then previous key

    Example:
        >>> payload = verify_token(access_token)
        >>> user_id = payload["sub"]
        >>> user_email = payload["email"]
    """
    if not token or not isinstance(token, str):
        raise JWTError("Token must be a non-empty string")

    # Validate token format (should be three parts: header.payload.signature)
    token_parts = token.split(".")
    if len(token_parts) != 3:
        raise JWTError("Invalid token format. Expected 3 parts separated by dots.")

    # Check if token is revoked (logout)
    # SECURITY: Check after format validation so malformed tokens fail first
    if check_revocation and is_token_revoked(token):
        raise JWTError("Token has been revoked (logged out)")

    # Build list of keys to try for verification (primary first, then previous)
    keys_to_try = [settings.jwt_secret_key or settings.secret_key]
    if settings.jwt_secret_key_previous:
        keys_to_try.append(settings.jwt_secret_key_previous)

    payload = None
    last_error = None
    used_previous_key = False

    # Try each key in order
    for key_index, key in enumerate(keys_to_try):
        try:
            payload = jwt.decode(
                token,
                key,
                algorithms=[settings.algorithm],  # Only accept configured algorithm (HS256 allowlist)
                options={
                    "verify_exp": True
                },  # SECURITY: Explicitly enforce expiry validation
            )
            used_previous_key = (key_index > 0)
            break  # Success, stop trying keys
        except jwt.ExpiredSignatureError:
            # Re-raise expired signature errors immediately — don't try other keys
            raise
        except jwt.InvalidSignatureError as e:
            # Signature invalid with this key, try next if available
            last_error = e
            continue
        except JWTError as e:
            # Other JWT errors, try next key
            last_error = e
            continue

    # If all keys failed, raise error
    if payload is None:
        error_msg = "Token signature invalid against all configured keys"
        if last_error:
            error_msg = f"Token validation failed: {str(last_error)}"
        raise JWTError(error_msg)

    # Log when token is verified with previous key during rotation
    if used_previous_key:
        user_id = payload.get("sub")
        if user_id:
            logger.info(
                "Token verified with previous key — user %s should refresh soon",
                user_id
            )

    # Verify required claims exist
    if "sub" not in payload:
        raise jwt.MissingRequiredClaimError("sub")

    if "email" not in payload:
        raise jwt.MissingRequiredClaimError("email")

    # Verify token has expiry information
    if "exp" not in payload:
        raise jwt.MissingRequiredClaimError("exp")

    # SECURITY: At this point, token expiry has been verified by jwt.decode()
    # with verify_exp=True option. Expired tokens will raise ExpiredSignatureError
    # before reaching this code. All security validations have passed.
    # Algorithm is restricted to HS256 only to prevent algorithm confusion attacks.

    return payload


def get_refresh_token_expiry() -> datetime:
    """Get the expiry datetime for a new refresh token."""
    return datetime.now(timezone.utc) + timedelta(
        days=settings.refresh_token_expire_days
    )


def get_reset_token_expiry() -> datetime:
    """Get the expiry datetime for a password reset token (1 hour)."""
    return datetime.now(timezone.utc) + timedelta(hours=1)


def get_verification_token_expiry() -> datetime:
    """Get the expiry datetime for an email verification token (24 hours)."""
    return datetime.now(timezone.utc) + timedelta(hours=24)


def create_magic_link_token() -> str:
    """Generate a secure random magic link token for passwordless login."""
    return secrets.token_urlsafe(32)


def hash_magic_link_token(token: str) -> str:
    """Hash a magic link token using SHA-256.

    Uses the same approach as reset tokens — SHA-256 is appropriate because
    magic link tokens are already cryptographically random (high entropy).
    """
    return hashlib.sha256(token.encode()).hexdigest()


def verify_magic_link_token(plain_token: str, hashed_token: str) -> bool:
    """Verify a plain magic link token against a hashed token.

    Uses constant-time comparison to prevent timing side channels.
    """
    computed_hash = hash_magic_link_token(plain_token)
    return secrets.compare_digest(computed_hash, hashed_token)


def get_magic_link_token_expiry() -> datetime:
    """Get the expiry datetime for a magic link token (15 minutes)."""
    return datetime.now(timezone.utc) + timedelta(minutes=15)


# ─── 2FA Pending Tokens ─────────────────────────────────────────────────────
# Stored in Redis with 5-minute TTL. Contains user_id for token issuance after 2FA.

_TWO_FA_PENDING_PREFIX = "2fa_pending:"
_TWO_FA_PENDING_TTL = 300  # 5 minutes
_TWO_FA_ATTEMPTS_PREFIX = "2fa_attempts:"

# In-memory fallback for 2FA pending tokens (maps key -> (value, expiry_time))
_2fa_memory_cache: dict[str, tuple[str, float]] = {}


def create_2fa_pending_token(user_id: int) -> str:
    """Create a short-lived pending token for 2FA verification."""
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    redis_client = get_redis_client()
    if redis_client:
        try:
            redis_client.setex(
                f"{_TWO_FA_PENDING_PREFIX}{token_hash}",
                _TWO_FA_PENDING_TTL,
                str(user_id),
            )
            redis_client.setex(
                f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}",
                _TWO_FA_PENDING_TTL,
                "0",
            )
            return token
        except Exception as e:
            logger.warning("Redis error storing 2FA pending token: %s", e)

    # Fallback to in-memory
    _2fa_memory_cache[f"{_TWO_FA_PENDING_PREFIX}{token_hash}"] = (
        str(user_id),
        time.time() + _TWO_FA_PENDING_TTL,
    )
    _2fa_memory_cache[f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}"] = (
        "0",
        time.time() + _TWO_FA_PENDING_TTL,
    )
    return token


def verify_2fa_pending_token(token: str) -> int | None:
    """Verify a 2FA pending token. Returns user_id or None if invalid/expired."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    key = f"{_TWO_FA_PENDING_PREFIX}{token_hash}"

    redis_client = get_redis_client()
    if redis_client:
        try:
            from .totp import MAX_2FA_ATTEMPTS
            attempts = redis_client.get(f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
            if attempts and int(attempts) >= MAX_2FA_ATTEMPTS:
                redis_client.delete(key)
                redis_client.delete(f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}")
                return None

            user_id = redis_client.get(key)
            if user_id:
                return int(user_id)
            return None
        except Exception as e:
            logger.warning("Redis error verifying 2FA pending token: %s", e)

    # Fallback to memory
    if key in _2fa_memory_cache:
        value, expiry = _2fa_memory_cache[key]
        if time.time() < expiry:
            return int(value)
        del _2fa_memory_cache[key]

    return None


def increment_2fa_attempts(token: str) -> int:
    """Increment and return attempt count for a 2FA pending token."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    attempts_key = f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}"

    redis_client = get_redis_client()
    if redis_client:
        try:
            return int(redis_client.incr(attempts_key))
        except Exception:
            logger.debug("Redis 2FA attempt tracking failed, using memory fallback", exc_info=True)

    # Fallback
    if attempts_key in _2fa_memory_cache:
        val, exp = _2fa_memory_cache[attempts_key]
        new_val = str(int(val) + 1)
        _2fa_memory_cache[attempts_key] = (new_val, exp)
        return int(new_val)
    return 0


def consume_2fa_pending_token(token: str) -> int | None:
    """Verify and consume (delete) a 2FA pending token. Returns user_id or None."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    key = f"{_TWO_FA_PENDING_PREFIX}{token_hash}"
    attempts_key = f"{_TWO_FA_ATTEMPTS_PREFIX}{token_hash}"

    redis_client = get_redis_client()
    if redis_client:
        try:
            user_id = redis_client.get(key)
            if user_id:
                redis_client.delete(key)
                redis_client.delete(attempts_key)
                return int(user_id)
            return None
        except Exception as e:
            logger.warning("Redis error consuming 2FA pending token: %s", e)

    # Fallback
    if key in _2fa_memory_cache:
        value, expiry = _2fa_memory_cache.pop(key)
        _2fa_memory_cache.pop(attempts_key, None)
        if time.time() < expiry:
            return int(value)

    return None
