# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests for authentication API endpoints.
"""

import json
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
class TestAuthEndpoints:
    """Test authentication API endpoints."""

    async def test_register_new_user(self, client, test_user_data):
        """Test user registration."""
        response = await client.post("/api/v1/auth/register", json=test_user_data)
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["user"]["email"] == test_user_data["email"]
        assert data["user"]["role"] == "patron"

    async def test_register_duplicate_email(self, client, test_user_data, test_patron):
        """Test that registering with duplicate email fails."""
        response = await client.post("/api/v1/auth/register", json=test_user_data)
        assert response.status_code == 400
        data = response.json()
        assert "already" in data["detail"].lower() or "exists" in data["detail"].lower()

    async def test_register_weak_password(self, client):
        """Test that weak passwords are rejected."""
        weak_password_data = {
            "email": "test@example.com",
            "password": "weak",
            "first_name": "Test",
            "last_name": "User",
        }
        response = await client.post("/api/v1/auth/register", json=weak_password_data)
        assert response.status_code == 400
        assert "password" in response.json()["detail"].lower()

    async def test_register_invalid_email(self, client):
        """Test that invalid emails are rejected."""
        invalid_email_data = {
            "email": "not-an-email",
            "password": "ValidPassword123!",
            "first_name": "Test",
            "last_name": "User",
        }
        response = await client.post("/api/v1/auth/register", json=invalid_email_data)
        assert response.status_code == 400

    async def test_login_success(self, client, test_patron, test_user_data):
        """Test successful login."""
        login_data = {
            "username": test_user_data["email"],  # OAuth2 spec uses username
            "password": test_user_data["password"],
        }
        response = await client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    async def test_login_wrong_password(self, client, test_patron, test_user_data):
        """Test login with wrong password."""
        login_data = {
            "username": test_user_data["email"],
            "password": "WrongPassword123!",
        }
        response = await client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 401
        assert "credentials" in response.json()["detail"].lower()

    async def test_login_nonexistent_user(self, client):
        """Test login with non-existent user."""
        login_data = {
            "username": "nonexistent@example.com",
            "password": "ValidPassword123!",
        }
        response = await client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 401

    async def test_login_account_lockout(self, client, test_patron, test_user_data):
        """Test account lockout after failed login attempts."""
        login_data = {
            "username": test_user_data["email"],
            "password": "WrongPassword123!",
        }

        # Make 5 failed attempts
        for _ in range(5):
            response = await client.post("/api/v1/auth/login", json=login_data)
            assert response.status_code == 401

        # 6th attempt should be locked
        response = await client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 423  # Locked
        assert "locked" in response.json()["detail"].lower()

    async def test_refresh_token(self, client, test_patron, test_user_data):
        """Test token refresh endpoint."""
        # Login to get tokens
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = await client.post("/api/v1/auth/login", json=login_data)
        refresh_token = login_response.json()["refresh_token"]

        # Use refresh token to get new access token
        refresh_data = {"refresh_token": refresh_token}
        response = await client.post("/api/v1/auth/refresh", json=refresh_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    async def test_refresh_invalid_token(self, client):
        """Test refresh with invalid token."""
        refresh_data = {"refresh_token": "invalid.token.here"}
        response = await client.post("/api/v1/auth/refresh", json=refresh_data)
        assert response.status_code == 401

    async def test_logout(self, client, test_patron, test_user_data):
        """Test logout endpoint."""
        # Login first
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = await client.post("/api/v1/auth/login", json=login_data)
        access_token = login_response.json()["access_token"]

        # Logout
        response = await client.post(
            "/api/v1/auth/logout", headers={"Authorization": f"Bearer {access_token}"}
        )
        assert response.status_code == 200

    async def test_forgot_password_verified_email(
        self, client, test_patron, test_user_data, db
    ):
        """Test forgot password endpoint with verified email."""
        # Mark user email as verified
        from sqlalchemy import select

        from ...models.user import User

        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        user.email_verified = True
        db.commit()

        # Request password reset
        response = await client.post(
            "/api/v1/auth/forgot-password", json={"email": test_user_data["email"]}
        )
        assert response.status_code == 200
        assert (
            "reset link" in response.json()["message"].lower()
            or "verified" in response.json()["message"].lower()
        )

        # Verify token was set
        db.refresh(user)
        assert user.reset_token is not None
        assert user.reset_token_expires is not None

    async def test_forgot_password_unverified_email(self, client, test_user_data, db):
        """Test forgot password endpoint with unverified email."""
        from sqlalchemy import select

        from ...models.user import User

        # Create user with unverified email
        user_response = await client.post("/api/v1/auth/register", json=test_user_data)
        assert user_response.status_code == 201

        # Request password reset on unverified account
        response = await client.post(
            "/api/v1/auth/forgot-password", json={"email": test_user_data["email"]}
        )

        # Should still return 200 to prevent email enumeration
        assert response.status_code == 200

        # But token should NOT be set (reset not allowed)
        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        assert user.reset_token is None
        assert user.reset_token_expires is None

    async def test_forgot_password_nonexistent_email(self, client):
        """Test forgot password with non-existent email."""
        response = await client.post(
            "/api/v1/auth/forgot-password", json={"email": "nonexistent@example.com"}
        )
        # Should return 200 for security (don't leak email existence)
        assert response.status_code == 200

    async def test_reset_password_valid_token(self, client, test_patron, test_user_data, db):
        """Test reset password with valid token."""
        from sqlalchemy import select

        from ...models.user import User

        # Mark user as verified and generate reset token
        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        user.email_verified = True

        from ...core.security import create_reset_token, get_reset_token_expiry

        user.reset_token = create_reset_token()
        user.reset_token_expires = get_reset_token_expiry()
        db.commit()

        reset_token = user.reset_token
        new_password = "NewPassword123!"

        # Reset password
        response = await client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": new_password},
        )
        assert response.status_code == 200
        assert "successfully" in response.json()["message"].lower()

        # Verify token was cleared
        db.refresh(user)
        assert user.reset_token is None
        assert user.reset_token_expires is None

        # Verify new password works on login
        login_response = await client.post(
            "/api/v1/auth/login",
            data={"username": test_user_data["email"], "password": new_password},
        )
        assert login_response.status_code == 200
        assert "access_token" in login_response.json()

    async def test_reset_password_expired_token(
        self, client, test_patron, test_user_data, db
    ):
        """Test reset password with expired token."""
        from datetime import datetime, timedelta, timezone

        from sqlalchemy import select

        from ...models.user import User

        # Mark user as verified and generate expired reset token
        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        user.email_verified = True

        from ...core.security import create_reset_token

        user.reset_token = create_reset_token()
        user.reset_token_expires = datetime.now(timezone.utc) - timedelta(
            hours=2
        )  # Expired
        db.commit()

        reset_token = user.reset_token
        new_password = "NewPassword123!"

        # Try to reset password with expired token
        response = await client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": new_password},
        )
        assert response.status_code == 400
        assert "expired" in response.json()["detail"].lower()

    async def test_reset_password_invalid_token(self, client):
        """Test reset password with invalid token."""
        response = await client.post(
            "/api/v1/auth/reset-password",
            json={"token": "invalid-token-xyz", "new_password": "NewPassword123!"},
        )
        assert response.status_code == 400
        assert "invalid" in response.json()["detail"].lower()

    async def test_reset_password_weak_password(
        self, client, test_patron, test_user_data, db
    ):
        """Test reset password with weak password."""
        from sqlalchemy import select

        from ...models.user import User

        # Mark user as verified and generate reset token
        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        user.email_verified = True

        from ...core.security import create_reset_token, get_reset_token_expiry

        user.reset_token = create_reset_token()
        user.reset_token_expires = get_reset_token_expiry()
        db.commit()

        reset_token = user.reset_token

        # Try to reset with weak password (no number)
        response = await client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": "WeakPassword"},
        )
        assert response.status_code == 400
        assert "password" in response.json()["detail"].lower()

    async def test_reset_password_clears_lockout(
        self, client, test_patron, test_user_data, db
    ):
        """Test that password reset clears account lockout."""
        from datetime import datetime, timedelta, timezone

        from sqlalchemy import select

        from ...models.user import User

        # Trigger account lockout by failed login
        result = db.execute(select(User).where(User.email == test_user_data["email"]))
        user = result.scalar_one_or_none()
        user.email_verified = True
        user.failed_login_attempts = 5
        user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
        db.commit()

        # Generate reset token
        from ...core.security import create_reset_token, get_reset_token_expiry

        user.reset_token = create_reset_token()
        user.reset_token_expires = get_reset_token_expiry()
        db.commit()

        reset_token = user.reset_token
        new_password = "NewPassword123!"

        # Reset password
        response = await client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": new_password},
        )
        assert response.status_code == 200

        # Verify lockout was cleared
        db.refresh(user)
        assert user.failed_login_attempts == 0
        assert user.locked_until is None

    async def test_protected_endpoint_without_token(self, client):
        """Test accessing protected endpoint without token."""
        response = await client.get("/api/v1/profile")
        assert response.status_code == 401

    async def test_protected_endpoint_with_valid_token(
        self, client, test_patron, test_user_data
    ):
        """Test accessing protected endpoint with valid token."""
        # Login to get token
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = await client.post("/api/v1/auth/login", json=login_data)
        access_token = login_response.json()["access_token"]

        # Access protected endpoint
        response = await client.get(
            "/api/v1/profile", headers={"Authorization": f"Bearer {access_token}"}
        )
        assert response.status_code == 200
        assert response.json()["email"] == test_user_data["email"]

    async def test_protected_endpoint_with_invalid_token(self, client):
        """Test accessing protected endpoint with invalid token."""
        response = await client.get(
            "/api/v1/profile", headers={"Authorization": "Bearer invalid.token.here"}
        )
        assert response.status_code == 401
