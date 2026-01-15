"""
Integration tests for authentication API endpoints.
"""
import pytest
import json
from datetime import datetime, timedelta

from fastapi.testclient import TestClient


@pytest.mark.integration
class TestAuthEndpoints:
    """Test authentication API endpoints."""

    def test_register_new_user(self, client, test_user_data):
        """Test user registration."""
        response = client.post("/api/v1/auth/register", json=test_user_data)
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["user"]["email"] == test_user_data["email"]
        assert data["user"]["role"] == "patron"

    def test_register_duplicate_email(self, client, test_user_data, test_patron):
        """Test that registering with duplicate email fails."""
        response = client.post("/api/v1/auth/register", json=test_user_data)
        assert response.status_code == 400
        data = response.json()
        assert "already" in data["detail"].lower() or "exists" in data["detail"].lower()

    def test_register_weak_password(self, client):
        """Test that weak passwords are rejected."""
        weak_password_data = {
            "email": "test@example.com",
            "password": "weak",
            "first_name": "Test",
            "last_name": "User",
        }
        response = client.post("/api/v1/auth/register", json=weak_password_data)
        assert response.status_code == 400
        assert "password" in response.json()["detail"].lower()

    def test_register_invalid_email(self, client):
        """Test that invalid emails are rejected."""
        invalid_email_data = {
            "email": "not-an-email",
            "password": "ValidPassword123!",
            "first_name": "Test",
            "last_name": "User",
        }
        response = client.post("/api/v1/auth/register", json=invalid_email_data)
        assert response.status_code == 400

    def test_login_success(self, client, test_patron, test_user_data):
        """Test successful login."""
        login_data = {
            "username": test_user_data["email"],  # OAuth2 spec uses username
            "password": test_user_data["password"],
        }
        response = client.post("/api/v1/auth/login", data=login_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_wrong_password(self, client, test_patron, test_user_data):
        """Test login with wrong password."""
        login_data = {
            "username": test_user_data["email"],
            "password": "WrongPassword123!",
        }
        response = client.post("/api/v1/auth/login", data=login_data)
        assert response.status_code == 401
        assert "credentials" in response.json()["detail"].lower()

    def test_login_nonexistent_user(self, client):
        """Test login with non-existent user."""
        login_data = {
            "username": "nonexistent@example.com",
            "password": "ValidPassword123!",
        }
        response = client.post("/api/v1/auth/login", data=login_data)
        assert response.status_code == 401

    def test_login_account_lockout(self, client, test_patron, test_user_data):
        """Test account lockout after failed login attempts."""
        login_data = {
            "username": test_user_data["email"],
            "password": "WrongPassword123!",
        }

        # Make 5 failed attempts
        for _ in range(5):
            response = client.post("/api/v1/auth/login", data=login_data)
            assert response.status_code == 401

        # 6th attempt should be locked
        response = client.post("/api/v1/auth/login", data=login_data)
        assert response.status_code == 423  # Locked
        assert "locked" in response.json()["detail"].lower()

    def test_refresh_token(self, client, test_patron, test_user_data):
        """Test token refresh endpoint."""
        # Login to get tokens
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = client.post("/api/v1/auth/login", data=login_data)
        refresh_token = login_response.json()["refresh_token"]

        # Use refresh token to get new access token
        refresh_data = {"refresh_token": refresh_token}
        response = client.post("/api/v1/auth/refresh", json=refresh_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_refresh_invalid_token(self, client):
        """Test refresh with invalid token."""
        refresh_data = {"refresh_token": "invalid.token.here"}
        response = client.post("/api/v1/auth/refresh", json=refresh_data)
        assert response.status_code == 401

    def test_logout(self, client, test_patron, test_user_data):
        """Test logout endpoint."""
        # Login first
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = client.post("/api/v1/auth/login", data=login_data)
        access_token = login_response.json()["access_token"]

        # Logout
        response = client.post(
            "/api/v1/auth/logout",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        assert response.status_code == 200

    def test_forgot_password(self, client, test_patron, test_user_data):
        """Test forgot password endpoint."""
        response = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": test_user_data["email"]}
        )
        assert response.status_code == 200
        assert "check" in response.json()["message"].lower()

    def test_forgot_password_nonexistent_email(self, client):
        """Test forgot password with non-existent email."""
        response = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "nonexistent@example.com"}
        )
        # Should return 200 for security (don't leak email existence)
        assert response.status_code == 200

    def test_protected_endpoint_without_token(self, client):
        """Test accessing protected endpoint without token."""
        response = client.get("/api/v1/profile")
        assert response.status_code == 401

    def test_protected_endpoint_with_valid_token(self, client, test_patron, test_user_data):
        """Test accessing protected endpoint with valid token."""
        # Login to get token
        login_data = {
            "username": test_user_data["email"],
            "password": test_user_data["password"],
        }
        login_response = client.post("/api/v1/auth/login", data=login_data)
        access_token = login_response.json()["access_token"]

        # Access protected endpoint
        response = client.get(
            "/api/v1/profile",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        assert response.status_code == 200
        assert response.json()["email"] == test_user_data["email"]

    def test_protected_endpoint_with_invalid_token(self, client):
        """Test accessing protected endpoint with invalid token."""
        response = client.get(
            "/api/v1/profile",
            headers={"Authorization": "Bearer invalid.token.here"}
        )
        assert response.status_code == 401
