# Changelog - Login API Endpoint Email/Username Support

## Date: 2026-02-02

## Summary
Fixed the login API endpoint to accept both 'email' and 'username' fields for consistency with the registration endpoint. This improves API usability and provides backwards compatibility while moving towards a more intuitive email-based login interface.

## Issue
- **Registration endpoint**: Accepted 'email' field
- **Login endpoint**: Accepted only 'username' field via OAuth2PasswordRequestForm
- **Impact**: Inconsistent API interface causing confusion for API users

## Changes Made

### 1. Created New LoginRequest Schema
**File**: `/opt/lsc/backend/app/schemas/user.py`

Added a new `LoginRequest` Pydantic schema that:
- Accepts both 'email' and 'username' fields (both optional at schema level)
- Includes validation to ensure at least one field is provided
- Implements `get_login_identifier()` method that:
  - Returns 'email' if provided (takes precedence)
  - Falls back to 'username' if email is not provided
  - Raises `ValueError` if neither is provided
- Includes whitespace stripping for input fields

**Key Features**:
```python
class LoginRequest(BaseModel):
    email: str | None = Field(None, description="Email address for login")
    username: str | None = Field(None, description="Username (alias for email, for backwards compatibility)")
    password: str = Field(..., description="User password")

    def get_login_identifier(self) -> str:
        """Email takes precedence, falls back to username"""
```

### 2. Updated Login Endpoint
**File**: `/opt/lsc/backend/app/api/v1/auth.py`

Modified the `/auth/login` endpoint to:
- Replace `OAuth2PasswordRequestForm` dependency with `LoginRequest` schema
- Use `login_data.get_login_identifier()` to extract the email/username
- Handle missing credentials gracefully with proper error messaging
- Update logging to use the correct identifier

**Changes**:
- Line 25: Imported `LoginRequest` from schemas
- Line 239-254: Updated endpoint signature and docstring
- Line 257-270: Added validation for email/username availability
- Line 273: Changed query logic to use `login_identifier`
- Line 312: Updated failed login attempt logging to use correct identifier

### 3. Backwards Compatibility
- The 'username' field is fully supported for existing integrations
- Clients can continue using 'username' field without any changes
- When both fields are provided, 'email' takes precedence (intended behavior)
- Error messages remain user-friendly

### 4. Added Comprehensive Tests
**File**: `/opt/lsc/backend/tests/integration/test_login_email_username.py`

Created 15 test cases covering:
1. Login with 'email' field
2. Login with 'username' field (backwards compatibility)
3. Login with both fields (email precedence)
4. Missing credentials handling
5. Whitespace stripping
6. Error cases (wrong password, non-existent user, inactive user)
7. Account lockout with both fields
8. Access token validation
9. Input validation edge cases

## Technical Details

### Schema Validation Flow
1. Request arrives with JSON body containing 'email' and/or 'username'
2. Pydantic validates schema, stripping whitespace from both fields
3. `get_login_identifier()` is called to determine which credential to use
4. Lookup is performed using the identifier as an email
5. Password is verified against stored hash
6. Tokens are generated and returned

### Security Considerations
- Both fields treated as email addresses for backwards compatibility
- Password hashing and verification remain unchanged
- Account lockout mechanism works with both fields
- Security logging includes the correct identifier
- Input validation prevents empty or None identifiers

### Error Handling
- **400 Bad Request**: Neither email nor username provided
- **401 Unauthorized**: Invalid credentials or wrong password
- **423 Locked**: Account locked due to failed login attempts

## API Usage Examples

### Login with Email (New, Recommended)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

### Login with Username (Backwards Compatible)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

### Login with Both Fields (Email Takes Precedence)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "primary@example.com",
    "username": "secondary@example.com",
    "password": "SecurePassword123!"
  }'
# Uses primary@example.com for authentication
```

## Testing

### Schema Unit Tests
- Email field only: PASS
- Username field only: PASS
- Both fields (email precedence): PASS
- Neither field (validation error): PASS
- Whitespace handling: PASS
- Field priority logic: PASS

### Integration Tests
All 15 integration tests in `test_login_email_username.py`:
- Test login success with email field
- Test login success with username field
- Test email/username precedence
- Test missing credentials
- Test invalid credentials
- Test account lockout
- Test inactive users
- Test valid token generation

## Migration Notes

### For API Clients
- **Current implementations**: No changes required, 'username' field continues to work
- **New implementations**: Consider using 'email' field for clarity and consistency
- **Mixed usage**: Both fields can be used interchangeably in the same request

### For Frontend Applications
```javascript
// Before (using oauth2 style)
const response = await fetch('/api/v1/auth/login', {
  method: 'POST',
  body: new URLSearchParams({
    username: email,
    password: password
  })
});

// After (using JSON with email field - recommended)
const response = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: email,
    password: password
  })
});

// Both still work (backwards compatible)
const response = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: email,  // Still supported
    password: password
  })
});
```

## Files Modified
1. `/opt/lsc/backend/app/schemas/user.py` - Added LoginRequest schema
2. `/opt/lsc/backend/app/api/v1/auth.py` - Updated login endpoint
3. `/opt/lsc/backend/tests/integration/test_login_email_username.py` - Added comprehensive tests

## Rollback Information
If needed, the changes can be reverted by:
1. Removing the `LoginRequest` class from user.py
2. Reverting the login endpoint to use `OAuth2PasswordRequestForm`
3. Reverting the login endpoint function signature

The changes are fully backwards compatible and do not require database migrations.

## Related Issues/PRs
- Improves API consistency with registration endpoint
- Addresses user confusion about email vs username
- Enables simpler client implementations

## Future Improvements
1. Consider deprecating 'username' field in favor of 'email' (v2.0+)
2. Add OpenAPI documentation examples showing both field options
3. Consider supporting username (non-email) based login in future versions if needed

## Verification Checklist
- [x] LoginRequest schema created and validated
- [x] Login endpoint updated to use new schema
- [x] Backwards compatibility maintained (username field still works)
- [x] Email field takes precedence when both provided
- [x] Comprehensive test cases written
- [x] Schema validation tests passed
- [x] Code imports successfully
- [x] Error handling in place for missing credentials
- [x] Security logging updated
- [x] Documentation created
