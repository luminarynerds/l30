# LSC Library - Authentication Flow

## Registration → Login → Access Flow

```
1. User Registration
   POST /api/v1/auth/register
   {email, password, first_name, last_name}
   ↓
   Validate email & password
   Hash password with bcrypt
   Create user in database
   Send verification email
   ↓
   Response: {access_token, refresh_token, user}

2. Email Verification
   PATCH /api/v1/auth/verify-email?token=<token>
   ↓
   Mark email_verified = true
   ↓
   User can now fully access system

3. Login
   POST /api/v1/auth/login
   {username: email, password}
   ↓
   Look up user by email
   Verify password with bcrypt
   Check if account locked (>5 failed attempts)
   Generate access token (15 min expiry)
   Generate refresh token (7 day expiry)
   ↓
   Response: {access_token, refresh_token, token_type}

4. API Access
   GET /api/v1/users/me
   Header: Authorization: Bearer <access_token>
   ↓
   Validate token signature
   Check token expiry
   Look up user from token
   Return user data
   ↓
   Response: {id, email, role, ...}

5. Token Refresh (before expiry)
   POST /api/v1/auth/refresh
   {refresh_token}
   ↓
   Validate refresh token
   Generate new access token
   ↓
   Response: {access_token, token_type}

6. Logout
   POST /api/v1/auth/logout
   ↓
   Invalidate session (if stored)
   Frontend deletes tokens
   ↓
   Response: {ok: true}
```

---

## Token Structure

### Access Token
```json
{
  "sub": "user@example.com",
  "exp": 1705334400,  # Now + 15 minutes
  "type": "access",
  "iat": 1705333500
}
```

### Refresh Token
```json
{
  "sub": "user@example.com",
  "exp": 1705939200,  # Now + 7 days
  "type": "refresh",
  "iat": 1705333500
}
```

**Signing:** HS256 algorithm + SECRET_KEY

---

## User Roles & Permissions

### Role Hierarchy

```
PATRON (default)
├─ View own profile
├─ Search catalog
├─ Create checkouts/holds
├─ View own fines
└─ Manage own account

STAFF
├─ All PATRON permissions
├─ Process checkouts/returns
├─ Manage patrons
├─ View circulation reports
├─ Generate fines
└─ Manage inventory

ADMIN
├─ All STAFF permissions
├─ Manage staff users
├─ System configuration
├─ Access logs
└─ Financial reports

SUPER_ADMIN
└─ All permissions (use sparingly)
```

---

## Security Features

### Password Requirements
- Minimum 8 characters (configurable)
- Must contain at least one number
- Cannot be in common password blocklist
- Hashed with bcrypt (not reversible)

### Account Security
- Account lockout after 5 failed login attempts
- 15-minute lockout duration (configurable)
- Failed attempt logging for audit trail
- Email verification required for registration

### Token Management
- Access tokens: 15 minutes (short-lived)
- Refresh tokens: 7 days (longer-lived)
- Tokens signed with HS256 algorithm
- Token expiry enforced on every request
- Logout immediately invalidates tokens

---

## Authorization Enforcement

Every protected endpoint verifies:
1. User is authenticated (token valid)
2. Token is not expired
3. User has required role
4. User owns/has access to requested resource

### Implementation Example

```python
@router.get("/users/me")
async def get_current_user(
    current_user: User = Depends(get_current_active_user)
):
    return current_user

@router.get("/staff/dashboard")
async def staff_dashboard(
    current_user: User = Depends(require_role("staff"))
):
    # Only accessible by staff and above
    return {"message": "Staff dashboard"}
```

---

## Password Reset Flow

```
1. User Requests Reset
   POST /api/v1/auth/forgot-password
   {email}
   ↓
   Generate reset token (1 hour expiry)
   Send reset email with link
   ↓
   Response: {message: "Email sent"}

2. User Clicks Link
   GET /reset-password?token=<token>
   ↓
   Frontend validates token format
   Shows password reset form

3. User Submits New Password
   POST /api/v1/auth/reset-password
   {token, new_password}
   ↓
   Validate token (not expired, not used)
   Validate new password requirements
   Hash new password
   Update user record
   Mark token as used
   ↓
   Response: {message: "Password reset successful"}
```

---

## Session Management

### Frontend Token Storage
- Access token: Memory (React state)
- Refresh token: Secure localStorage
- Cleared on logout
- Auto-refresh before expiry

### Backend Token Validation
- Verify signature with SECRET_KEY
- Check expiry timestamp
- Decode user email from token
- Look up user in database

### Token Rotation
- Access token refreshed every 14 minutes
- Refresh token refreshed on use (optional)
- Old tokens immediately invalid

---

**Last Updated:** January 28, 2026
**See Also:**
- [Security Overview](/docs/security/overview.md)
- [Backend Architecture](./backend.md)
