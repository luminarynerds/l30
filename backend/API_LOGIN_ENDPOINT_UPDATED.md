# Login Endpoint API Documentation Update

## Endpoint: POST /api/v1/auth/login

### Overview
Authenticates a user and returns JWT access token. The refresh token is set as an httpOnly cookie for XSS protection.

### Request Body (Updated)

The login endpoint now accepts both 'email' and 'username' fields for flexibility and backwards compatibility.

```json
{
  "email": "user@example.com",      // (Optional) Email address for login
  "username": "user@example.com",   // (Optional) Alias for email, for backwards compatibility
  "password": "SecurePassword123!"  // (Required) User password
}
```

### Request Field Specifications

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | No | Email address for login. Takes precedence over 'username' if both provided. |
| `username` | string | No | Username/email for login (for backwards compatibility). Used if 'email' is not provided. |
| `password` | string | Yes | User password (minimum 8 characters, requires uppercase, lowercase, number, and special character). |

#### Field Rules
- At least one of 'email' or 'username' must be provided
- If both 'email' and 'username' are provided, 'email' takes precedence
- Both fields support whitespace stripping (leading/trailing spaces are removed)
- Empty strings are treated as if the field was not provided

### Response

#### Success Response (200 OK)
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Response Fields:**
- `access_token` (string): JWT token for authenticating subsequent requests
- `token_type` (string): Always "bearer" for Bearer token authentication

**Cookies Set:**
- `refresh_token` (httpOnly): Refresh token for obtaining new access tokens without re-authenticating
  - HttpOnly flag prevents JavaScript access (XSS protection)
  - Secure flag set in production (HTTPS only)
  - SameSite: lax (CSRF protection)

#### Error Responses

**400 Bad Request** - Missing required credentials
```json
{
  "detail": "Either email or username must be provided"
}
```

**401 Unauthorized** - Invalid credentials
```json
{
  "detail": "Incorrect email or password"
}
```

**423 Locked** - Account locked due to too many failed login attempts
```json
{
  "detail": "Your account is locked for 30 minutes due to multiple failed login attempts. You can try again after 30 minutes, or call (613) 555-1234 for immediate help."
}
```

### Usage Examples

#### Example 1: Login with Email Field (Recommended)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "password": "MySecurePassword123!"
  }'
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

#### Example 2: Login with Username Field (Backwards Compatible)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john.doe@example.com",
    "password": "MySecurePassword123!"
  }'
```

**Response:** (Same as Example 1)

#### Example 3: Both Fields Provided (Email Takes Precedence)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "primary@example.com",
    "username": "backup@example.com",
    "password": "MySecurePassword123!"
  }'
```

**Behavior:** Will authenticate using `primary@example.com` (email field takes precedence)

#### Example 4: Using Returned Access Token
```bash
curl -X GET http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Rate Limiting
- **Limit:** 5 requests per minute per IP address
- **Rate Limit Headers:** Returned in response
- **Behavior:** Returns 429 Too Many Requests when limit exceeded

### Security Considerations

#### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character (!@#$%^&*)
- Cannot be a common password

#### Account Lockout
- After 5 failed login attempts, account is locked for 30 minutes
- Can be reset by:
  - Waiting 30 minutes
  - Successful password reset
  - Admin unlock (if available)

#### Token Security
- **Access Token:**
  - JWT format (asymmetrically signed)
  - 15 minutes expiry by default
  - Returned in response body (can be stored in memory)
  - Should be included in Authorization header as Bearer token

- **Refresh Token:**
  - Random string (not JWT)
  - 7 days expiry by default
  - Stored in httpOnly cookie
  - Protected from XSS attacks
  - Can be exchanged for new access token via `/auth/refresh`

#### Logging
- Successful logins are logged with timestamp and IP address
- Failed login attempts are logged for security monitoring
- Account lockouts are logged as security events

### Authentication Flow

1. **Send Login Request**
   ```
   POST /api/v1/auth/login
   Content-Type: application/json

   {
     "email": "user@example.com",
     "password": "SecurePassword123!"
   }
   ```

2. **Receive Tokens**
   - Access token in response body
   - Refresh token in httpOnly cookie

3. **Use Access Token**
   ```
   GET /api/v1/auth/me
   Authorization: Bearer <access_token>
   ```

4. **Refresh When Needed**
   ```
   POST /api/v1/auth/refresh
   Cookie: refresh_token=<token>
   ```

### Related Endpoints

- **POST /api/v1/auth/register** - Create a new account
- **POST /api/v1/auth/refresh** - Get new access token using refresh token
- **POST /api/v1/auth/logout** - Logout and revoke tokens
- **GET /api/v1/auth/me** - Get current user profile
- **POST /api/v1/auth/forgot-password** - Request password reset
- **POST /api/v1/auth/reset-password** - Reset password with token

### Backwards Compatibility Notes

The login endpoint maintains full backwards compatibility:
- **Old implementations** using 'username' field continue to work unchanged
- **New implementations** should prefer 'email' field for clarity
- **Mixed usage** is supported (email takes precedence)
- **No database migrations** required
- **No breaking changes** to existing clients

### Client Implementation Guide

#### JavaScript/Fetch API
```javascript
async function login(email, password) {
  const response = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include httpOnly cookies
    body: JSON.stringify({
      email: email,
      password: password
    })
  });

  if (response.ok) {
    const data = await response.json();
    // Store access token in memory (not localStorage for XSS protection)
    sessionStorage.setItem('accessToken', data.access_token);
    return true;
  } else {
    const error = await response.json();
    console.error('Login failed:', error.detail);
    return false;
  }
}

// Using the token
async function getProfile() {
  const token = sessionStorage.getItem('accessToken');
  const response = await fetch('/api/v1/auth/me', {
    headers: {
      'Authorization': `Bearer ${token}`
    },
    credentials: 'include' // Include httpOnly refresh token cookie
  });
  return response.json();
}
```

#### Python/Requests
```python
import requests

def login(email, password):
    response = requests.post(
        'http://localhost:8000/api/v1/auth/login',
        json={
            'email': email,
            'password': password
        }
    )

    if response.status_code == 200:
        data = response.json()
        access_token = data['access_token']
        return access_token
    else:
        error = response.json()
        raise Exception(f"Login failed: {error['detail']}")

# Using the token
def get_profile(access_token):
    headers = {'Authorization': f'Bearer {access_token}'}
    response = requests.get(
        'http://localhost:8000/api/v1/auth/me',
        headers=headers
    )
    return response.json()
```

#### cURL
```bash
# Login with email
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "Pass123!"}' \
  -c cookies.txt

# Use access token for authenticated request
curl -X GET http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer <access_token>" \
  -b cookies.txt
```

### Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| 400 Bad Request | Neither email nor username provided | Include at least one of `email` or `username` |
| 401 Unauthorized | Wrong password or non-existent user | Verify email/password combination, check /auth/forgot-password |
| 423 Locked | Too many failed attempts | Wait 30 minutes or use password reset |
| Token not included in requests | Cookies not sent | Ensure `credentials: 'include'` in fetch or equivalent |
| CORS error | Cross-origin request blocked | Check CORS configuration |

### Version History

- **v1.1** (2026-02-02) - Added email field support, maintained username backwards compatibility
- **v1.0** - Initial implementation using OAuth2PasswordRequestForm with username field
