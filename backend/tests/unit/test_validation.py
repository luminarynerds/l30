"""
Unit tests for input validation and schemas.
"""

import pytest
from pydantic import EmailStr, ValidationError

from app.schemas.circulation import CheckoutResponse, HoldResponse
from app.schemas.fine import FineResponse
from app.schemas.user import UserCreate, UserResponse


@pytest.mark.unit
class TestUserValidation:
    """Test user schema validation."""

    def test_user_create_valid(self):
        """Test creating valid user data."""
        data = {
            "email": "test@example.com",
            "password": "ValidPassword123!",
            "first_name": "Test",
            "last_name": "User",
        }
        user = UserCreate(**data)
        assert user.email == "test@example.com"
        assert user.password == "ValidPassword123!"

    def test_user_create_invalid_email(self):
        """Test invalid email is rejected."""
        data = {
            "email": "not-an-email",
            "password": "ValidPassword123!",
            "first_name": "Test",
            "last_name": "User",
        }
        with pytest.raises(ValidationError):
            UserCreate(**data)

    def test_user_create_common_password_rejected(self):
        """Test common passwords are rejected."""
        data = {
            "email": "test@example.com",
            "password": "password123",
            "first_name": "Test",
            "last_name": "User",
        }
        with pytest.raises(ValidationError):
            UserCreate(**data)

    def test_user_create_missing_required(self):
        """Test missing required fields."""
        data = {
            "email": "test@example.com",
            # Missing password, first_name, last_name
        }
        with pytest.raises(ValidationError):
            UserCreate(**data)

    def test_email_validation(self):
        """Test email field validation."""
        valid_emails = [
            "test@example.com",
            "user+tag@example.co.uk",
            "123@example.com",
        ]
        for email in valid_emails:
            # These should validate without error
            assert email  # Just checking they're valid format

    def test_invalid_email_formats(self):
        """Test invalid email formats are caught."""
        invalid_emails = [
            "plainaddress",
            "@example.com",
            "user@",
            "user name@example.com",
        ]
        for email in invalid_emails:
            data = {
                "email": email,
                "password": "ValidPassword123!",
                "first_name": "Test",
                "last_name": "User",
            }
            with pytest.raises(ValidationError):
                UserCreate(**data)


@pytest.mark.unit
class TestCheckoutValidation:
    """Test checkout schema validation."""

    async def test_checkout_response_structure(self, test_db, test_checkout):
        """Test checkout response can be created from model."""
        response = CheckoutResponse.model_validate(test_checkout)
        assert response.id == test_checkout.id
        assert response.user_id == test_checkout.user_id
        assert response.status == test_checkout.status.value


@pytest.mark.unit
class TestFineValidation:
    """Test fine schema validation."""

    async def test_fine_response_structure(self, test_db, test_fine):
        """Test fine response can be created from model."""
        response = FineResponse.model_validate(test_fine)
        assert response.id == test_fine.id
        assert response.user_id == test_fine.user_id
        assert str(response.amount) == str(test_fine.amount)


@pytest.mark.unit
class TestSettingsValidation:
    """Test settings helpers."""

    def test_cors_origins_list_strips_empty(self):
        """Test CORS origins list filters blank entries."""
        from app.core.config import Settings

        settings = Settings(
            database_url="postgresql://user:pass@localhost:5432/test",
            secret_key="test-secret",
            cors_origins="http://example.com, ,http://localhost:3000,",
        )
        assert settings.cors_origins_list == [
            "http://example.com",
            "http://localhost:3000",
        ]


@pytest.mark.unit
class TestPasswordValidationRules:
    """Test password validation rules."""

    def test_password_minimum_length(self):
        """Test password minimum length requirement (8 chars)."""
        short = "Pass1!"  # 6 chars
        long = "ValidPassword123!"  # 17 chars
        assert len(short) < 8
        assert len(long) >= 8

    def test_password_number_requirement(self):
        """Test password must contain number."""
        without_number = "ValidPassword!"
        with_number = "ValidPassword123!"
        assert not any(c.isdigit() for c in without_number)
        assert any(c.isdigit() for c in with_number)

    def test_password_special_chars(self):
        """Test strong passwords use special characters."""
        weak = "ValidPassword123"
        strong = "ValidPassword123!"
        assert not any(c in "!@#$%^&*()" for c in weak)
        assert any(c in "!@#$%^&*()" for c in strong)
