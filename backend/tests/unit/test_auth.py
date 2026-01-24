"""
Unit tests for authentication module.
"""

from datetime import datetime, timedelta

import pytest
from jose import jwt

from app.core.config import get_settings
from app.core.security import (blacklist_token, create_access_token,
                               create_refresh_token, decode_token,
                               hash_password, is_token_blacklisted,
                               verify_password, verify_token)


@pytest.mark.unit
class TestPasswordHashing:
    """Test password hashing and verification."""

    def test_hash_password_creates_hash(self):
        """Test that hashing a password creates a hash."""
        password = "TestPassword123!"
        hashed = hash_password(password)
        assert hashed != password
        assert len(hashed) > 20

    def test_verify_password_valid(self):
        """Test verifying a correct password."""
        password = "TestPassword123!"
        hashed = hash_password(password)
        assert verify_password(password, hashed) is True

    def test_verify_password_invalid(self):
        """Test verifying an incorrect password."""
        password = "TestPassword123!"
        wrong_password = "WrongPassword123!"
        hashed = hash_password(password)
        assert verify_password(wrong_password, hashed) is False

    def test_different_passwords_produce_different_hashes(self):
        """Test that same password hashed twice produces different hashes (due to salt)."""
        password = "TestPassword123!"
        hash1 = hash_password(password)
        hash2 = hash_password(password)
        assert hash1 != hash2  # Different salts
        assert verify_password(password, hash1) is True
        assert verify_password(password, hash2) is True


@pytest.mark.unit
class TestTokenGeneration:
    """Test JWT token generation and validation."""

    def test_create_access_token(self):
        """Test creating an access token."""
        subject = "test@example.com"
        token = create_access_token(subject)
        assert isinstance(token, str)
        assert len(token) > 0

    def test_create_refresh_token(self):
        """Test creating a refresh token."""
        subject = "test@example.com"
        token = create_refresh_token(subject)
        assert isinstance(token, str)
        assert len(token) > 0

    def test_decode_access_token(self):
        """Test decoding a valid access token."""
        subject = "test@example.com"
        token = create_access_token(subject)
        payload = decode_token(token)
        assert payload["sub"] == subject
        assert payload["type"] == "access"

    def test_decode_refresh_token(self):
        """Test decoding a valid refresh token."""
        subject = "test@example.com"
        token = create_refresh_token(subject)
        payload = decode_token(token)
        assert payload["sub"] == subject
        assert payload["type"] == "refresh"

    def test_access_token_expiry(self):
        """Test that access tokens have correct expiry time."""
        settings = get_settings()
        subject = "test@example.com"
        token = create_access_token(subject)
        payload = decode_token(token)

        # Check that expiry is set approximately to the configured duration
        exp_time = datetime.fromtimestamp(payload["exp"])
        now = datetime.utcnow()
        duration = (exp_time - now).total_seconds() / 60

        # Should be approximately the configured duration (allow 5 minute variance)
        assert (
            settings.access_token_expire_minutes - 5
            < duration
            < settings.access_token_expire_minutes + 1
        )

    def test_expired_token_raises_error(self):
        """Test that expired tokens raise TokenExpired."""
        # Create an expired token by using negative expiry
        subject = "test@example.com"
        expired_token = create_access_token(
            subject, expires_delta=timedelta(seconds=-1)
        )

        with pytest.raises(TokenExpired):
            decode_token(expired_token)

    def test_invalid_token_raises_error(self):
        """Test that invalid tokens raise InvalidToken."""
        invalid_token = "invalid.token.here"

        with pytest.raises(InvalidToken):
            decode_token(invalid_token)

    def test_tampered_token_raises_error(self):
        """Test that tampered tokens raise InvalidToken."""
        subject = "test@example.com"
        token = create_access_token(subject)
        # Tamper with the token
        tampered = token[:-10] + "tampered!!"

        with pytest.raises(InvalidToken):
            decode_token(tampered)


@pytest.mark.unit
class TestPasswordValidation:
    """Test password validation rules."""

    def test_password_length_requirement(self):
        """Test that passwords must meet minimum length."""
        from app.core.security import (PasswordValidationError,
                                       validate_password_strength)

        short_password = "Short1!"
        with pytest.raises(PasswordValidationError):
            validate_password_strength(short_password)

    def test_password_requires_number(self):
        """Test that passwords must contain at least one number."""
        from app.core.security import (PasswordValidationError,
                                       validate_password_strength)

        no_number = "ValidPassword!"
        with pytest.raises(PasswordValidationError):
            validate_password_strength(no_number)

    def test_strong_password_passes(self):
        """Test that strong passwords pass validation."""
        from app.core.security import validate_password_strength

        strong_password = "ValidPassword123!"
        # Should not raise
        validate_password_strength(strong_password)

    def test_common_password_rejected(self):
        """Test that common passwords are rejected."""
        from app.core.security import (PasswordValidationError,
                                       validate_password_strength)

        common_password = "password123"
        with pytest.raises(PasswordValidationError):
            validate_password_strength(common_password)
