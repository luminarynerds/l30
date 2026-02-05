# LSC Data Permission Filtering - Debug Report

## Executive Summary

The LSC (Little Schitt Creek Library System) implements a **multi-layer permission system** with:
1. **Role-Based Access Control (RBAC)** - 9 user roles with hierarchical permissions
2. **JWT Token Authentication** - Access tokens with claims verification
3. **Role Settings** - Fine-grained circulation and access rules per role
4. **Query-Level Data Filtering** - Role/user-based filtering in SQLAlchemy queries
5. **Request/Response Security** - Status-based visibility filters (is_public, is_active, status)

---

## 1. AUTHENTICATION REQUIREMENTS ✅

### Does Endpoint Require Authentication?

**YES** - All endpoints follow a strict authentication pattern:

```python
# File: backend/app/api/v1/auth.py:113-146

async def get_current_user(
    token: str = Depends(oauth2_scheme),  # Requires Bearer token
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Extracts and validates JWT token.

    Security Checks:
    1. Token format validation (3 parts separated by dots)
    2. Signature verification using HS256 algorithm
    3. Token expiry validation (exp claim)
    4. Blacklist check (redis) for logout enforcement
    5. Required claims validation (sub, email)
    6. User existence verification
    7. User active status check

    Returns: User object from database if all checks pass
    Raises: 401 Unauthorized if any check fails
    """
    payload = verify_token(token, check_blacklist=True)
    user_id = payload.get("sub")  # Extract user ID from JWT

    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if user is None or not user.is_active:
        raise credentials_exception  # 401

    return user
```

### Public Endpoints (No Auth Required)

**Few endpoints are truly public** - Board governance endpoints are publicly readable:

```python
# File: backend/app/api/v1/board.py:58-100

@router.get("/members")  # PUBLIC - No authentication required
async def get_board_members(current_only: bool = Query(True)):
    """Get public board member directory."""
    query = select(BoardMember)
    if current_only:
        query = query.where(BoardMember.is_current == True)
    return result.scalars().all()

@router.get("/meetings")  # PUBLIC - No authentication required
async def get_public_meetings(upcoming_only: bool = Query(False)):
    """Get public meeting schedule."""
    query = select(BoardMeeting).where(BoardMeeting.is_cancelled == False)
    if upcoming_only:
        query = query.where(BoardMeeting.scheduled_date >= datetime.now(timezone.utc))
    return result.scalars().all()

@router.get("/documents")  # PUBLIC with FILTERS
async def get_public_documents(document_type: Optional[str] = None):
    """Get public board documents."""
    query = select(BoardDocument).where(
        and_(
            BoardDocument.is_public == True,  # FILTER 1: is_public
            BoardDocument.status == "published"  # FILTER 2: status
        )
    )
    return result.scalars().all()
```

---

## 2. USER ROLES & PERMISSIONS ✅

### Role Hierarchy

```python
# File: backend/app/models/user.py

class UserRole(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"      # Full system access
    ADMIN = "ADMIN"                  # Administrative access
    DIRECTOR = "DIRECTOR"            # Library director
    LEGAL = "LEGAL"                  # Legal counsel
    STAFF = "STAFF"                  # Daily operations
    PATRON = "PATRON"                # Standard patron
    CHILD = "CHILD"                  # Child with parental controls
    BOOKMOBILE = "BOOKMOBILE"        # Bookmobile service
    HOMEBOND = "HOMEBOND"            # Homebound delivery service
```

### Role-Based Authorization Dependencies

```python
# File: backend/app/api/v1/dependencies.py:38-105

async def require_authenticated(current_user: User = Depends(get_current_user)) -> User:
    """Any authenticated user (all roles)"""
    return current_user

async def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """STAFF, ADMIN, or SUPER_ADMIN"""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff or admin role required")
    return current_user

async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """ADMIN or SUPER_ADMIN only"""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """SUPER_ADMIN only"""
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Super admin access required")
    return current_user
```

### Verification: Age-Gated Content

```python
# File: backend/app/api/v1/dependencies.py:157-194

async def get_age_verified_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Cannabis content endpoint protection.

    Enforces age verification (21+) for cannabis strain information.
    Uses dependency injection on endpoints that serve age-restricted content.

    Example usage:
        @router.get("/strains")
        async def list_strains(verified_user: User = Depends(get_age_verified_user)):
            # guaranteed to be 21+ verified
    """
    verification = await CannabisStrainService.check_age_verification(
        db, current_user.id
    )
    if not verification:
        raise HTTPException(
            status_code=403,
            detail="Age verification required. Must confirm you are 21+ to access cannabis strain information."
        )
    return current_user
```

---

## 3. JWT TOKEN CLAIMS ✅

### Token Creation

```python
# File: backend/app/api/v1/auth.py:358-360
# File: backend/app/core/security.py:251-308

# Login endpoint creates token with:
access_token = create_access_token(subject=user.id, email=user.email)

# Token structure:
{
    "sub": "<user_id>",                    # Subject (required) - used to lookup user
    "email": "<user_email>",               # Email claim (required)
    "exp": <unix_timestamp>,               # Expiry (15 minutes)
    "type": "access",                      # Token type identifier
    "iat": <unix_timestamp>                # Issued at time
}
```

### Token Validation

```python
# File: backend/app/core/security.py:372-454

def verify_token(token: str, check_blacklist: bool = True) -> dict[str, Any]:
    """
    Comprehensive JWT validation with security checks:

    1. ✅ Format validation - exactly 3 parts separated by dots
    2. ✅ Algorithm whitelisting - only HS256 allowed (prevents algorithm confusion)
    3. ✅ Signature verification - validates token wasn't tampered with
    4. ✅ Expiry validation - enforces exp claim with "verify_exp": True
    5. ✅ Required claims - validates sub and email exist
    6. ✅ Blacklist check - prevents use of logged-out tokens (Redis-backed)

    Returns: Decoded payload dict with all claims
    Raises:
        - JWTError for invalid signatures or format
        - jwt.ExpiredSignatureError for expired tokens
        - jwt.JWTClaimsError for missing required claims
    """

    # Validate format
    token_parts = token.split(".")
    if len(token_parts) != 3:
        raise JWTError("Invalid token format")

    # Check blacklist first
    if check_blacklist and is_token_blacklisted(token):
        raise JWTError("Token has been revoked (logged out)")

    # Decode with strict validation
    payload = jwt.decode(
        token,
        settings.secret_key,
        algorithms=[settings.algorithm],  # HS256 only
        options={"verify_exp": True}  # Must have exp claim
    )

    # Verify required claims
    if "sub" not in payload:
        raise jwt.JWTClaimsError("Missing 'sub' (subject) claim")
    if "email" not in payload:
        raise jwt.JWTClaimsError("Missing 'email' claim")

    return payload
```

### Important: Role Not in Token

⚠️ **CRITICAL**: The user's **role is NOT embedded in the JWT token**.

Instead:
1. Token contains `sub` (user_id) and `email`
2. On each request, user is looked up in database
3. Database User object contains current role
4. This prevents stale role data in tokens

```python
# File: backend/app/api/v1/auth.py:113-146

# User must be looked up from DB every request
result = await db.execute(select(User).where(User.id == int(user_id)))
user = result.scalar_one_or_none()  # Get fresh user data

# User.role is checked dynamically from DB, not from token
if current_user.role not in [UserRole.STAFF, ...]:
    raise HTTPException(403, "Staff or admin role required")
```

---

## 4. ROLE-BASED QUERY FILTERS ✅

### Pattern: User-Specific Data Scoping

Endpoints filter data to return only user-owned resources:

```python
# File: backend/app/api/v1/circulation.py:192-198

@router.post("/checkin")
async def checkin_item(
    checkout_id: int = Query(...),
    current_user: User = Depends(get_current_user),  # Dependency ensures auth
    db: AsyncSession = Depends(get_db),
):
    """Return checked out item - patron can only return their own items."""

    # PERMISSION FILTER: Scope to current user's checkouts only
    result = await db.execute(
        select(Checkout)
        .where(
            Checkout.id == checkout_id,
            Checkout.user_id == current_user.id  # ← USER SCOPING
        )
        .with_for_update()  # Lock for race condition prevention
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(404, "Checkout not found")  # 404 if not owner

    # Process return...
```

### Pattern: Check Hold Limits by Role

```python
# File: backend/app/api/v1/circulation.py:84-110

async def check_hold_limit(user, db):
    """Check if user can place another hold based on their role settings."""

    # PERMISSION FILTER: Get role-specific settings
    settings = await get_user_role_settings(user, db)
    max_holds = settings.max_holds if settings else 5

    # PERMISSION FILTER: Count only this user's active holds
    result = await db.execute(
        select(Hold.id)
        .where(
            Hold.user_id == user.id,  # ← USER SCOPING
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])  # ← STATUS FILTER
        )
        .with_for_update()
    )
    holds = result.scalars().all()
    current_count = len(holds)

    if current_count >= max_holds:
        raise HTTPException(400, f"You have {current_count} items on hold...")
```

### Pattern: Staff-Only Catalog Operations

```python
# File: backend/app/api/v1/catalog.py:44-50

async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency for staff-only operations."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Staff or admin role required"
        )
    return current_user

# Usage in endpoint:
@router.post("/items", response_model=CatalogItemResponse)
async def create_catalog_item(
    item_in: CatalogItemCreate,
    staff: User = Depends(require_staff_role),  # ← ENFORCES STAFF ROLE
    db: AsyncSession = Depends(get_db),
):
    """Create new catalog item - staff only."""
    # Only reachable if user has STAFF or ADMIN role
```

---

## 5. STATUS & VISIBILITY FILTERS ✅

### is_public Filter (Board Documents)

```python
# File: backend/app/api/v1/board.py:125-139

@router.get("/documents")
async def get_public_documents(document_type: Optional[str] = None):
    """Get public board documents."""
    query = select(BoardDocument).where(
        and_(
            BoardDocument.is_public == True,      # ← VISIBILITY FILTER
            BoardDocument.status == "published"   # ← STATUS FILTER
        )
    )
    if document_type:
        query = query.where(BoardDocument.document_type == document_type)

    result = await db.execute(query)
    return result.scalars().all()
```

### is_active Filter (Users)

```python
# File: backend/app/api/v1/auth.py:142

# get_current_user() checks:
if user is None or not user.is_active:  # ← ACTIVE STATUS CHECK
    raise credentials_exception
```

### is_cancelled Filter (Meetings)

```python
# File: backend/app/api/v1/board.py:86-100

@router.get("/meetings")
async def get_public_meetings(upcoming_only: bool = Query(False)):
    """Get public meeting schedule."""
    query = select(BoardMeeting).where(
        BoardMeeting.is_cancelled == False  # ← CANCELLED FILTER
    )
    if upcoming_only:
        query = query.where(
            BoardMeeting.scheduled_date >= datetime.now(timezone.utc)
        )

    result = await db.execute(query)
    return result.scalars().all()
```

### Hold Status Filter (Circulation)

```python
# File: backend/app/api/v1/circulation.py:94-102

result = await db.execute(
    select(Hold.id)
    .where(
        Hold.user_id == user.id,
        Hold.status.in_([
            HoldStatus.pending,   # ← STATUS FILTER
            HoldStatus.ready
        ])
    )
)
```

---

## 6. ROLE SETTINGS (Circulation Limits) ✅

### RoleSettings Model

```python
# File: backend/app/models/permission.py:47-86

class RoleSettings(Base):
    """Fine-grained settings for each role."""

    __tablename__ = "role_settings"

    role = Column(SQLEnum(UserRole), unique=True, index=True)

    # CIRCULATION LIMITS
    max_checkouts = Column(Integer, default=10)      # How many items can be checked out
    max_holds = Column(Integer, default=5)           # How many items can be on hold
    max_renewals = Column(Integer, default=2)        # How many times can renew

    # DURATIONS (in days)
    checkout_duration_days = Column(Integer, default=21)
    hold_duration_days = Column(Integer, default=7)

    # FINES
    max_fine_amount = Column(Integer, default=2500)  # in cents ($25.00)
    fine_exempt = Column(Boolean, default=False)     # Can skip fines

    # READING MINUTES (for children - alternative to fines)
    use_reading_minutes = Column(Boolean, default=False)

    # ACCESS FLAGS
    can_use_digital_resources = Column(Boolean, default=True)
    can_access_adult_content = Column(Boolean, default=True)
    can_book_meeting_rooms = Column(Boolean, default=False)
    can_use_3d_printer = Column(Boolean, default=False)

    # SPECIAL SETTINGS
    requires_guardian = Column(Boolean, default=False)
    home_delivery_eligible = Column(Boolean, default=False)
```

### Role Settings Enforcement Examples

**STAFF Role** (from test fixtures):
```python
# File: backend/tests/integration/test_permission_role_cascades.py:85-100

settings = RoleSettings(
    role=UserRole.STAFF,
    max_checkouts=50,                    # High limit
    max_holds=50,                        # High limit
    checkout_duration_days=365,          # Long duration
    fine_exempt=True,                    # Staff exempt from fines
    can_use_digital_resources=True,
    can_access_adult_content=True,
    can_book_meeting_rooms=True,
    can_use_3d_printer=True,
)
```

**CHILD Role** (from test fixtures):
```python
# File: backend/tests/integration/test_permission_role_cascades.py:52-76

settings = RoleSettings(
    role=UserRole.CHILD,
    max_checkouts=5,                     # Limited
    max_holds=3,                         # Limited
    checkout_duration_days=14,           # Shorter
    can_use_digital_resources=False,     # Restricted
    can_access_adult_content=False,      # Age-restricted
    requires_guardian=True,              # Needs parental approval
)
```

---

## 7. PERMISSION CACHING & PERFORMANCE ✅

### Cache Strategy

```python
# File: backend/app/core/authorization.py:32-50

# In-memory cache with TTL
PERMISSION_CACHE_TTL = 300  # 5 minutes

_permissions_cache: dict[UserRole, tuple[set[str], datetime]] = {}
_role_settings_cache: dict[UserRole, tuple[RoleSettings, datetime]] = {}

# Stampede protection
_permissions_cache_lock = asyncio.Lock()
_role_settings_cache_lock = asyncio.Lock()
```

### Cache Metrics

```python
# File: backend/app/core/authorization.py:60-70

def get_permission_cache_metrics() -> dict:
    """Get cache hit/miss statistics."""
    return {
        "cache_hits": _permission_cache_hits,
        "cache_misses": _permission_cache_misses,
        "total_requests": total,
        "hit_rate_percent": round(hit_rate, 2),
        "ttl_seconds": PERMISSION_CACHE_TTL
    }
```

---

## 8. DATA FILTERING SUMMARY TABLE ✅

| Layer | Filter Type | Implementation | Examples |
|-------|-------------|-----------------|----------|
| **Authentication** | Token validation | JWT signature, expiry, blacklist | `verify_token()` |
| **Authorization** | Role checking | Dependency injection | `require_staff()`, `require_admin()` |
| **Query Filter** | User scoping | WHERE user_id = current_user.id | Circulation, favorites, reading lists |
| **Query Filter** | Role-based limits | SELECT from RoleSettings | max_checkouts, can_access_adult_content |
| **Query Filter** | Status filtering | WHERE status = "active" | Hold status, document status |
| **Query Filter** | Visibility filtering | WHERE is_public = True | Board documents |
| **Database** | Active user check | is_active column | Prevents login with disabled accounts |
| **Database** | Verification checks | email_verified, age_verified | Requires email/age verification |

---

## 9. TEST EXAMPLES - ROLE-BASED ACCESS ✅

### Test: Listing Roles Requires Admin

```python
# File: backend/tests/integration/test_roles_routes.py:68-76

def test_list_roles_requires_admin(self, client: TestClient, patron_token):
    """Test that listing roles requires admin privileges."""
    response = client.get(
        "/api/v1/roles",
        headers={"Authorization": f"Bearer {patron_token}"}
    )

    # Patron token should fail with 401 or 403
    assert response.status_code in [
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN
    ]
```

### Test: Creating Access Tokens with Claims

```python
# File: backend/tests/integration/test_roles_routes.py:18-28

@pytest.fixture
def admin_token(test_admin):
    """Create JWT token for admin user."""
    return create_access_token(
        subject=test_admin.id,     # ← User ID in 'sub' claim
        email=test_admin.email     # ← Email in 'email' claim
    )

@pytest.fixture
def patron_token(test_patron):
    """Create JWT token for patron user."""
    return create_access_token(
        subject=test_patron.id,
        email=test_patron.email
    )
```

---

## 10. SECURITY FEATURES SUMMARY ✅

### Password Security
- **Hashing**: bcrypt with automatic salt
- **Validation**: Minimum 12 chars, uppercase, lowercase, numbers, special chars
- **History**: Prevents reuse of last 5 passwords
- **Lockout**: 5 failed attempts → 30-minute lockout

### Token Security
- **Access Token**: 15-minute expiry
- **Refresh Token**: 30-day expiry in httpOnly cookies (XSS protection)
- **Blacklist**: Redis-backed revocation on logout
- **Algorithm**: HS256 only (prevents algorithm confusion attacks)

### Session Management
- Device tracking (User-Agent, IP address)
- Token revocation support
- Concurrent session limits
- Session-specific blacklisting

### Compliance
- **COPPA**: Parental consent for users under 13
- **CIPA**: Children's privacy compliance
- **GDPR**: User deletion and data export
- **FERPA**: Education records privacy

---

## 11. HOW TO DEBUG PERMISSIONS ✅

### Step 1: Check if Endpoint Requires Auth

```bash
# Test without token (should fail with 401)
curl -X GET http://localhost:8000/api/v1/admin/users

# Test with token (success or 403 if wrong role)
curl -X GET http://localhost:8000/api/v1/admin/users \
  -H "Authorization: Bearer $TOKEN"
```

### Step 2: Decode JWT Token to See Claims

```python
import jwt

token = "eyJ0eXAi..."
decoded = jwt.decode(token, options={"verify_signature": False})
print(decoded)
# Output:
# {
#     "sub": "123",           # User ID
#     "email": "user@lib.local",
#     "exp": 1707123456,
#     "type": "access"
# }
```

### Step 3: Check User Role in Database

```python
from sqlalchemy import select
from app.models.user import User

result = await db.execute(select(User).where(User.id == 123))
user = result.scalar_one()
print(f"User role: {user.role}")  # PATRON, STAFF, ADMIN, etc.
```

### Step 4: Check Role Settings

```python
from sqlalchemy import select
from app.models.permission import RoleSettings

result = await db.execute(
    select(RoleSettings).where(RoleSettings.role == user.role)
)
settings = result.scalar()
print(f"Max checkouts: {settings.max_checkouts}")
print(f"Can access adult content: {settings.can_access_adult_content}")
```

### Step 5: Check Database Query Filters

Look for `.where()` clauses in endpoints that scope data:
- `Checkout.user_id == current_user.id` - User's own checkouts
- `BoardDocument.is_public == True` - Public documents only
- `Hold.status.in_([HoldStatus.pending, ...])` - Specific statuses only

---

## 12. COMMON PERMISSION ERRORS

### 401 Unauthorized
- **Cause**: Missing or invalid JWT token
- **Check**: Token not provided, expired, blacklisted, or invalid signature
- **Debug**: Verify token claims using JWT decoder

### 403 Forbidden
- **Cause**: User authenticated but lacks required role/permission
- **Check**: User role doesn't match endpoint requirements
- **Debug**: Check `current_user.role` vs dependency requirements

### 404 Not Found
- **Cause**: User cannot access another user's data
- **Check**: Query filter scopes data to current user
- **Debug**: Verify `user_id` filter in WHERE clause matches `current_user.id`

### 400 Bad Request
- **Cause**: Circulation limit exceeded
- **Check**: max_checkouts, max_holds from RoleSettings
- **Debug**: Count active checkouts/holds for user vs limit

---

## Summary: Permission Check Flow

```
Request arrives
    ↓
OAuth2 scheme extracts Bearer token
    ↓
verify_token() validates JWT:
  ├─ Format check (3 parts)
  ├─ Signature verification
  ├─ Expiry check (exp claim)
  ├─ Required claims (sub, email)
  └─ Blacklist check (Redis)
    ↓
get_current_user() looks up User in database:
  ├─ Uses "sub" claim to find user by ID
  ├─ Verifies user is_active
  └─ Returns fresh User object (with current role)
    ↓
Dependency checks role (if endpoint has one):
  ├─ require_staff() → checks STAFF, ADMIN, SUPER_ADMIN
  ├─ require_admin() → checks ADMIN, SUPER_ADMIN
  └─ require_super_admin() → checks SUPER_ADMIN only
    ↓
Endpoint executes with current_user:
  ├─ Scopes queries to user_id (own data only)
  ├─ Applies role-based limits from RoleSettings
  ├─ Filters by status/visibility (is_public, status, etc.)
  └─ Returns filtered results
    ↓
Response sent with 200 (success) or 4xx error
```

---

## Files to Review for Permission Implementation

| File | Purpose |
|------|---------|
| `backend/app/api/v1/auth.py` | Token creation, get_current_user() |
| `backend/app/api/v1/dependencies.py` | Role-based authorization functions |
| `backend/app/core/security.py` | Token validation, verification |
| `backend/app/core/authorization.py` | Permission and role settings caching |
| `backend/app/models/user.py` | User model, UserRole enum |
| `backend/app/models/permission.py` | Permission, RolePermission, RoleSettings models |
| `backend/tests/integration/test_permission_role_cascades.py` | Permission test fixtures |
| `backend/tests/integration/test_roles_routes.py` | Role endpoint tests |

---

**Last Updated**: 2025-02-05
**Report Generated For**: LSC Permission Debugging Session
**Status**: Complete ✅
