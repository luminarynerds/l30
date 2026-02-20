# Authentication API

## Overview

The Authentication API handles user registration, login, password management, email verification, and session management. All endpoints are under `/api/v1/auth`.

> Legacy compatibility note: a small set of `GET` auth routes remain available for older clients and return `{"status":"ok"}` with deprecation headers. New and existing integrations should use the documented `POST` routes for `login`, `logout`, `forgot-password`, and `change-password` actions.

## Table of Contents

1. [Register](#register)
2. [Login](#login)
3. [Logout](#logout)
4. [Refresh Token](#refresh-token)
5. [Get Current User](#get-current-user)
6. [Update Profile](#update-profile)
7. [Change Password](#change-password)
8. [Forgot Password](#forgot-password)
9. [Reset Password](#reset-password)
10. [Verify Email](#verify-email)
11. [Resend Verification](#resend-verification)
12. [Session Management](#session-management)

---

## Register

Register a new patron account.

**Endpoint:** `POST /api/v1/auth/register`

**Rate Limit:** 10 requests/minute

**Authentication:** None (public endpoint)

### Request Body

```json
{
  "email": "patron@example.com",
  "password": "SecurePass123!",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1-613-555-1234",
  "address": "123 Main St, Ottawa, ON K1A 0A1"
}
```

**Fields:**
- `email` (string, required): Valid email address
- `password` (string, required): Minimum 8 characters, requires uppercase, lowercase, digit, and special character
- `first_name` (string, required): 1-100 characters
- `last_name` (string, required): 1-100 characters
- `phone` (string, optional): Phone number
- `address` (string, optional): Mailing address

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character (!@#$%^&*)
- Cannot match last 5 passwords

### Response

**Success (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "PATRON",
  "is_active": true,
  "library_card": "LSC-A1B2C3D4",
  "phone": "+1-613-555-1234",
  "address": "123 Main St, Ottawa, ON K1A 0A1",
  "email_verified": false,
  "track_reading_history": true,
  "created_at": "2024-01-15T10:30:00Z",
  "date_of_birth": null,
  "parental_consent_given": false,
  "deletion_scheduled_for": null
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Email already registered"
}
```

```json
{
  "detail": "Password must be at least 8 characters and contain uppercase, lowercase, digit, and special character"
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patron@example.com",
    "password": "SecurePass123!",
    "first_name": "John",
    "last_name": "Doe",
    "phone": "+1-613-555-1234",
    "address": "123 Main St, Ottawa, ON K1A 0A1"
  }'
```

### Notes

- A verification email is sent automatically upon registration
- Library card number is auto-generated (format: LSC-XXXXXXXX)
- Default role is PATRON
- Email must be verified to use password reset functionality

---

## Login

Authenticate and receive JWT tokens.

**Endpoint:** `POST /api/v1/auth/login`

**Rate Limit:** 5 requests/minute

**Authentication:** None (public endpoint)

### Request Body

Login uses OAuth2 password flow (form-encoded):

```
username=patron@example.com&password=SecurePass123!
```

**Fields:**
- `username` (string, required): Email address (field named "username" per OAuth2 spec)
- `password` (string, required): Account password

### Response

**Success (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Note:** The refresh token is automatically set as an httpOnly cookie named `refresh_token`.

**Cookie Set:**
```
Set-Cookie: refresh_token=<token>; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000; Path=/api/v1/auth
```

**Error (401 Unauthorized):**
```json
{
  "detail": "Incorrect email or password"
}
```

**Error (423 Locked):**
```json
{
  "detail": "Your account is locked for 30 minutes due to multiple failed login attempts. You can try again after 30 minutes, or call (613) 555-1234 for immediate help."
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Account is inactive"
}
```

**Error (403 Forbidden - Minor Account):**
```json
{
  "detail": "This account requires parental consent before it can be used. A consent request has been sent to the parent/guardian email on file."
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=patron@example.com&password=SecurePass123!" \
  -c cookies.txt
```

**Note:** Use `-c cookies.txt` to save cookies (including refresh token) for subsequent requests.

### Security Features

- **Account Lockout**: 5 failed attempts locks account for 30 minutes
- **Password Verification**: Secure bcrypt hashing
- **Token Security**: Access token expires in 15 minutes, refresh token in 30 days
- **httpOnly Cookie**: Refresh token stored securely to prevent XSS
- **Security Logging**: All login attempts are logged with IP address

---

## Logout

Logout and invalidate all tokens.

**Endpoint:** `POST /api/v1/auth/logout`

**Authentication:** Required (Bearer token)

### Request

No request body required. Include access token in Authorization header.

### Response

**Success (200 OK):**
```json
{
  "message": "Successfully logged out"
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/logout \
  -H "Authorization: Bearer <access_token>" \
  -b cookies.txt
```

### Notes

- Both access and refresh tokens are immediately revoked
- Refresh token cookie is cleared
- Tokens cannot be used after logout
- Logout invalidates the current session only (other sessions remain active)

---

## Refresh Token

Exchange refresh token for a new access token.

**Endpoint:** `POST /api/v1/auth/refresh`

**Rate Limit:** 30 requests/minute

**Authentication:** Refresh token (cookie or body)

### Request

The refresh token can be provided in two ways:

**Method 1: Cookie (Recommended)**
```bash
curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -b cookies.txt
```

**Method 2: Request Body (Backward Compatibility)**
```json
{
  "refresh_token": "the_refresh_token_string"
}
```

### Response

**Success (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Error (401 Unauthorized):**
```json
{
  "detail": "Refresh token not provided"
}
```

```json
{
  "detail": "Invalid or expired refresh token"
}
```

```json
{
  "detail": "User not found or inactive"
}
```

### cURL Example

```bash
# Using cookie from login
curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -b cookies.txt

# Or with body (legacy)
curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "your_refresh_token_here"}'
```

### Notes

- Access tokens expire after 15 minutes
- Refresh tokens expire after 30 days
- Use this endpoint when access token expires
- Refresh token remains valid and doesn't change

---

## Get Current User

Get authenticated user's profile.

**Endpoint:** `GET /api/v1/auth/me`

**Authentication:** Required (Bearer token)

### Response

**Success (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "PATRON",
  "is_active": true,
  "library_card": "LSC-A1B2C3D4",
  "phone": "+1-613-555-1234",
  "address": "123 Main St, Ottawa, ON K1A 0A1",
  "email_verified": true,
  "track_reading_history": true,
  "created_at": "2024-01-15T10:30:00Z",
  "date_of_birth": null,
  "parental_consent_given": false,
  "deletion_scheduled_for": null
}
```

### cURL Example

```bash
curl -X GET http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer <access_token>"
```

---

## Update Profile

Update current user's profile information.

**Endpoint:** `PUT /api/v1/auth/me`

**Authentication:** Required (Bearer token)

### Request Body

```json
{
  "first_name": "John",
  "last_name": "Smith",
  "phone": "+1-613-555-9999",
  "address": "456 Oak Ave, Ottawa, ON K1B 2C3",
  "track_reading_history": false
}
```

**Fields (all optional):**
- `first_name` (string): 1-100 characters
- `last_name` (string): 1-100 characters
- `phone` (string): Max 50 characters
- `address` (string): Max 500 characters
- `track_reading_history` (boolean): Enable/disable reading history tracking

### Response

**Success (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Smith",
  "role": "PATRON",
  "is_active": true,
  "library_card": "LSC-A1B2C3D4",
  "phone": "+1-613-555-9999",
  "address": "456 Oak Ave, Ottawa, ON K1B 2C3",
  "email_verified": true,
  "track_reading_history": false,
  "created_at": "2024-01-15T10:30:00Z",
  "date_of_birth": null,
  "parental_consent_given": false,
  "deletion_scheduled_for": null
}
```

### cURL Example

```bash
curl -X PUT http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Smith",
    "phone": "+1-613-555-9999"
  }'
```

### Notes

- Email cannot be changed through this endpoint
- Only provided fields are updated (partial updates supported)
- Setting `track_reading_history` to `false` prevents checkout history from being saved

---

## Change Password

Change password for authenticated user.

**Endpoint:** `POST /api/v1/auth/change-password`

**Authentication:** Required (Bearer token)

### Request Body

```json
{
  "current_password": "OldPass123!",
  "new_password": "NewPass456!"
}
```

**Fields:**
- `current_password` (string, required): Current password
- `new_password` (string, required): New password meeting requirements

### Response

**Success (200 OK):**
```json
{
  "message": "Password changed successfully"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Current password is incorrect"
}
```

```json
{
  "detail": "This password was used recently. For security, choose a password you have not used in your last 5 passwords."
}
```

```json
{
  "detail": "Password must be at least 8 characters and contain uppercase, lowercase, digit, and special character"
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/change-password \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "current_password": "OldPass123!",
    "new_password": "NewPass456!"
  }'
```

### Security Features

- Verifies current password before allowing change
- Enforces password complexity requirements
- Prevents reuse of last 5 passwords
- Password history is securely stored with bcrypt

---

## Forgot Password

Request password reset email.

**Endpoint:** `POST /api/v1/auth/forgot-password`

**Rate Limit:** 3 requests/minute

**Authentication:** None (public endpoint)

### Request Body

```json
{
  "email": "patron@example.com"
}
```

### Response

**Success (200 OK):**
```json
{
  "message": "If a verified account exists with that email, a reset link has been sent."
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email": "patron@example.com"}'
```

### Notes

- Only works for verified email accounts
- Generic success message prevents email enumeration
- Reset token expires after 1 hour
- Token is sent to email and must be used with reset endpoint
- Rate limited to prevent abuse

---

## Reset Password

Reset password using token from email.

**Endpoint:** `POST /api/v1/auth/reset-password`

**Rate Limit:** 5 requests/hour

**Authentication:** None (public endpoint)

### Request Body

```json
{
  "token": "abc123def456...",
  "new_password": "NewSecurePass789!"
}
```

**Fields:**
- `token` (string, required): Reset token from email
- `new_password` (string, required): New password meeting requirements

### Response

**Success (200 OK):**
```json
{
  "message": "Password has been reset successfully"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Invalid reset token"
}
```

```json
{
  "detail": "Reset token has expired"
}
```

```json
{
  "detail": "This password was used recently. For security, choose a password you have not used in your last 5 passwords."
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "abc123def456...",
    "new_password": "NewSecurePass789!"
  }'
```

### Security Features

- Reset tokens are hashed in database (prevents token theft)
- Tokens expire after 1 hour
- Prevents password reuse (last 5 passwords)
- Failed login attempts are reset after successful password reset
- Account unlock if it was locked

---

## Verify Email

Verify email address using token.

**Endpoint:** `POST /api/v1/auth/verify-email`

**Authentication:** None (public endpoint)

### Request Body

```json
{
  "token": "verification_token_from_email"
}
```

### Response

**Success (200 OK):**
```json
{
  "message": "Email verified successfully"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Invalid verification token"
}
```

```json
{
  "detail": "Verification token has expired"
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"token": "verification_token_from_email"}'
```

### Notes

- Verification token is sent automatically during registration
- Tokens expire after 24 hours
- Verified email required for password reset functionality

---

## Resend Verification

Resend email verification link.

**Endpoint:** `POST /api/v1/auth/resend-verification`

**Rate Limit:** 5 requests/minute

**Authentication:** None (public endpoint)

### Request Body

```json
{
  "email": "patron@example.com"
}
```

### Response

**Success (200 OK):**
```json
{
  "message": "If an unverified account exists, a verification email has been sent."
}
```

### cURL Example

```bash
curl -X POST http://localhost:8000/api/v1/auth/resend-verification \
  -H "Content-Type: application/json" \
  -d '{"email": "patron@example.com"}'
```

### Notes

- Generic success message prevents email enumeration
- New token is generated (old token becomes invalid)
- Only sends if account is unverified

---

## Session Management

### List Sessions

Get all active sessions for current user.

**Endpoint:** `GET /api/v1/auth/sessions`

**Authentication:** Required (Bearer token)

### Response

**Success (200 OK):**
```json
{
  "sessions": [
    {
      "id": 123,
      "device_info": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
      "ip_address": "192.168.1.100",
      "created_at": "2024-01-15T10:30:00Z",
      "is_current": true
    },
    {
      "id": 124,
      "device_info": "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0)...",
      "ip_address": "192.168.1.101",
      "created_at": "2024-01-14T15:20:00Z",
      "is_current": false
    }
  ]
}
```

### cURL Example

```bash
curl -X GET http://localhost:8000/api/v1/auth/sessions \
  -H "Authorization: Bearer <access_token>"
```

### Revoke Session

Revoke a specific session.

**Endpoint:** `DELETE /api/v1/auth/sessions/{session_id}`

**Authentication:** Required (Bearer token)

### Response

**Success (200 OK):**
```json
{
  "message": "Session revoked successfully"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Session not found"
}
```

### cURL Example

```bash
curl -X DELETE http://localhost:8000/api/v1/auth/sessions/123 \
  -H "Authorization: Bearer <access_token>"
```

### Notes

- Users can view and revoke their own sessions
- Revoking a session immediately invalidates its refresh token
- Current session is marked with `is_current: true`
- Session info includes device and IP for security auditing

---

## Common Workflows

### Complete Registration and Login Flow

```bash
# 1. Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "SecurePass123!",
    "first_name": "Jane",
    "last_name": "Smith"
  }'

# 2. Verify email (use token from email)
curl -X POST http://localhost:8000/api/v1/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"token": "token_from_email"}'

# 3. Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=newuser@example.com&password=SecurePass123!" \
  -c cookies.txt

# 4. Access protected resource
curl -X GET http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer <access_token_from_step_3>"
```

### Password Reset Flow

```bash
# 1. Request reset
curl -X POST http://localhost:8000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email": "patron@example.com"}'

# 2. Reset with token from email
curl -X POST http://localhost:8000/api/v1/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "reset_token_from_email",
    "new_password": "NewPassword123!"
  }'

# 3. Login with new password
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=patron@example.com&password=NewPassword123!"
```

### Token Refresh Flow

```bash
# 1. Login (tokens expire after 15 min)
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=patron@example.com&password=SecurePass123!" \
  -c cookies.txt

# 2. Use access token until it expires...

# 3. Refresh access token
curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -b cookies.txt

# 4. Use new access token
curl -X GET http://localhost:8000/api/v1/circulation/checkouts \
  -H "Authorization: Bearer <new_access_token>"
```
