import secrets
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import logging
try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False

from jose import jwt, JWTError
from passlib.context import CryptContext
from .config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Common weak passwords to block
COMMON_PASSWORDS = {
    "password", "password123", "123456", "12345678", "qwerty", "abc123",
    "monkey", "1234567", "letmein", "trustno1", "dragon", "baseball",
    "iloveyou", "master", "sunshine", "ashley", "foobar", "passw0rd",
    "shadow", "123123", "654321", "superman", "qazwsx", "michael",
    "football", "password1", "password12", "princess", "admin", "welcome"
}

# Redis client for token blacklist
_redis_client: Optional[redis.Redis] = None


def get_redis_client() -> Optional[redis.Redis]:
    """Get or create Redis client for token blacklist.

    Returns:
        redis.Redis: Redis client instance or None if Redis not available
    """
    global _redis_client
    if not REDIS_AVAILABLE:
        return None

    if _redis_client is None:
        try:
            _redis_client = redis.from_url(settings.redis_url, decode_responses=True)
            _redis_client.ping()
        except Exception as e:
            logger.warning(f"Failed to connect to Redis for token blacklist: {str(e)}")
            _redis_client = None

    return _redis_client


def is_token_blacklisted(token: str) -> bool:
    """Check if token is in the blacklist.

    Args:
        token: JWT token to check

    Returns:
        True if token is blacklisted, False otherwise
    """
    try:
        redis_client = get_redis_client()
        if redis_client is None:
            return False

        blacklist_key = f"token_blacklist:{token}"
        return redis_client.exists(blacklist_key) > 0
    except Exception as e:
        logger.warning(f"Error checking token blacklist: {str(e)}")
        # If Redis is unavailable, assume token is not blacklisted
        # This maintains availability over strict security
        return False


def blacklist_token(token: str, expiry_seconds: int) -> bool:
    """Add token to blacklist with expiry matching token expiry.

    Args:
        token: JWT token to blacklist
        expiry_seconds: Time in seconds until token expires

    Returns:
        True if token was successfully blacklisted, False otherwise
    """
    try:
        redis_client = get_redis_client()
        if redis_client is None:
            logger.debug("Redis not available, skipping token blacklist")
            return False

        blacklist_key = f"token_blacklist:{token}"
        # Set with expiry so Redis automatically removes it
        redis_client.setex(blacklist_key, expiry_seconds, "1")
        logger.debug(f"Token blacklisted with {expiry_seconds}s expiry")
        return True
    except Exception as e:
        logger.warning(f"Error blacklisting token: {str(e)}")
        # Log but don't fail if Redis is unavailable
        # This maintains availability
        return False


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
    
    if password.lower() in COMMON_PASSWORDS:
        raise PasswordValidationError("Password is too common, please choose a stronger one")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(subject: str | Any, expires_delta: timedelta | None = None, email: str | None = None, **kwargs) -> str:
    """Create a JWT access token with required claims.

    Args:
        subject: User ID, unique identifier, or dictionary of claims.
                 If dict with "sub" key, that becomes the subject.
                 Otherwise will be converted to string.
        expires_delta: Optional custom expiry duration. Defaults to configured access_token_expire_minutes
        email: Optional email address. If not provided, a placeholder will be used
        **kwargs: Additional claims to include in the token (e.g., role, permissions)

    Returns:
        str: Encoded JWT token

    Note:
        The token will always include:
        - sub: subject (user ID)
        - exp: expiry timestamp
        - email: user email (required by verify_token)
        - type: "access" to indicate this is an access token
    """
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)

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
        **kwargs  # Include any additional claims
    }
    return jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)


def create_refresh_token() -> str:
    """Generate a secure random refresh token."""
    return secrets.token_urlsafe(32)


def create_reset_token() -> str:
    """Generate a secure random password reset token."""
    return secrets.token_urlsafe(32)


def create_verification_token() -> str:
    """Generate a secure random email verification token."""
    return secrets.token_urlsafe(32)


def decode_token(token: str) -> str | None:
    """Legacy function for backward compatibility.

    Decodes token and returns the 'sub' claim only.
    Use verify_token() for comprehensive validation.
    """
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        return payload.get("sub")
    except JWTError:
        return None


def verify_token(token: str, check_blacklist: bool = True) -> dict[str, Any]:
    """Verify and validate JWT token with comprehensive security checks.

    This function performs strict validation of JWT tokens including:
    - Token format and structure verification
    - Signature validation with the correct key
    - Token expiry verification (exp claim)
    - Required claims validation (sub, email)
    - Algorithm whitelisting (HS256 only, rejects "none" algorithm)
    - Token blacklist check (if enabled)

    Args:
        token: The JWT token string to verify
        check_blacklist: Whether to check if token is blacklisted (default: True)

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
        - Checks token blacklist when check_blacklist=True

    Example:
        >>> payload = verify_token(access_token)
        >>> user_id = payload["sub"]
        >>> user_email = payload["email"]
    """
    if not token or not isinstance(token, str):
        raise JWTError("Token must be a non-empty string")

    # Check if token is blacklisted (logout)
    if check_blacklist and is_token_blacklisted(token):
        raise JWTError("Token has been revoked (logged out)")

    # Validate token format (should be three parts: header.payload.signature)
    token_parts = token.split(".")
    if len(token_parts) != 3:
        raise JWTError("Invalid token format. Expected 3 parts separated by dots.")

    # Decode with strict algorithm validation
    # Only allow HS256 to prevent algorithm confusion attacks
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],  # Only accept configured algorithm (HS256)
        )
    except jwt.ExpiredSignatureError:
        # Re-raise expired signature errors explicitly
        raise
    except JWTError as e:
        # Catch any JWT errors (invalid signature, malformed, decode errors, algorithm errors, etc.)
        raise JWTError(f"Token validation failed: {str(e)}")

    # Verify required claims exist
    if "sub" not in payload:
        raise jwt.JWTClaimsError("Token missing required 'sub' (subject) claim")

    if "email" not in payload:
        raise jwt.JWTClaimsError("Token missing required 'email' claim")

    # Verify token has expiry information
    if "exp" not in payload:
        raise jwt.JWTClaimsError("Token missing required 'exp' (expiry) claim")

    # Note: jwt.decode() automatically checks expiry, but we document it here
    # If we reach here, the token has passed all validations

    return payload


def get_refresh_token_expiry() -> datetime:
    """Get the expiry datetime for a new refresh token."""
    return datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)


def get_reset_token_expiry() -> datetime:
    """Get the expiry datetime for a password reset token (1 hour)."""
    return datetime.now(timezone.utc) + timedelta(hours=1)
