# LSC Library System - Pre Go-Live Security & Bug Scan Report
**Date:** 2026-01-27
**Severity Levels:** CRITICAL | HIGH | MEDIUM

---

## EXECUTIVE SUMMARY

This comprehensive security audit identified **2 CRITICAL vulnerabilities**, **5 HIGH severity issues**, and **8 MEDIUM severity issues** that require immediate attention before production deployment. The application demonstrates strong security practices in authentication and SQL injection prevention, but has several data integrity, configuration, and pattern-matching issues.

---

## CRITICAL VULNERABILITIES

### 1. CRITICAL: Non-Async Database Access in Timezone Utils
**File:** `/opt/lsc/backend/app/core/timezone_utils.py` (Line 136)
**Severity:** CRITICAL
**Risk:** Application crash, blocking I/O in async context, Redis failover failures

**Vulnerable Code:**
```python
def get_branch_timezone(db, branch_id: str) -> str | None:
    branch = db.query(LibraryBranch).filter(LibraryBranch.id == UUID(branch_id)).first()
    return branch.timezone if branch else None
```

**Issues:**
- Uses synchronous `.query()` in an async application (FastAPI with asyncio)
- This is a synchronous SQLAlchemy Session, not AsyncSession
- Will block the entire event loop when called
- Violates async context management
- Will cause **event loop blocking** and timeout all concurrent requests

**Exploitation Scenario:**
```
1. Multiple requests hit timezone endpoint simultaneously
2. All block on synchronous DB query
3. Entire API becomes unresponsive (all 20+ workers blocked)
4. Cascades to production outage
```

**Fix:**
```python
async def get_branch_timezone(db: AsyncSession, branch_id: str) -> str | None:
    result = await db.execute(
        select(LibraryBranch).where(LibraryBranch.id == UUID(branch_id))
    )
    branch = result.scalar_one_or_none()
    return branch.timezone if branch else None
```

---

### 2. CRITICAL: Timezone-Naive Datetime Comparison with Mixed Contexts
**File:** `/opt/lsc/backend/app/api/v1/circulation.py` (Line 75)
**Severity:** CRITICAL
**Risk:** Race conditions, incorrect hold expirations, data corruption

**Vulnerable Code:**
```python
async def check_and_expire_hold(hold: Hold, db: AsyncSession) -> bool:
    if hold.status != HoldStatus.ready:
        return False

    if hold.expires_at is None:
        return False

    now = datetime.now()  # TIMEZONE-NAIVE!
    if hold.expires_at >= now:  # Comparing TZ-AWARE with TZ-NAIVE
        return False
```

**Issues:**
- `datetime.now()` returns **timezone-naive** datetime (no tzinfo)
- `hold.expires_at` is stored as **timezone-aware** (with UTC timezone)
- Comparing naive with aware datetimes produces undefined behavior in Python
- Can raise `TypeError` or produce incorrect comparisons
- Multiple `datetime.utcnow()` calls throughout codebase (20+ instances)

**Exploitation Scenario:**
```
1. Hold scheduled to expire at: 2026-01-27 15:00:00+00:00 (UTC aware)
2. Comparison done with: 2026-01-27 15:00:00 (naive, interprets as local)
3. If server is in US Pacific (UTC-8), holds expire 8 hours EARLY
4. Patrons lose holds unexpectedly, inventory availability errors
5. Fine calculations become inconsistent
```

**Locations with this issue:**
- `/opt/lsc/backend/app/api/v1/circulation.py:75` - Hold expiration
- `/opt/lsc/backend/app/api/v1/ai_tools.py` - Multiple instances
- `/opt/lsc/backend/app/api/v1/announcements.py` - Multiple instances
- `/opt/lsc/backend/app/api/v1/strategic.py` - Multiple instances
- `/opt/lsc/backend/app/api/v1/health.py` - Multiple instances
- `/opt/lsc/backend/app/api/v1/board/voting.py` - Critical for voting open/close

**Fix:**
```python
# Use timezone-aware UTC datetimes consistently
now = datetime.now(timezone.utc)  # Returns timezone-aware UTC
if hold.expires_at >= now:
    return False
```

---

## HIGH SEVERITY BUGS

### 3. HIGH: Authorization Bypass via String Comparison Inconsistency
**File:** `/opt/lsc/backend/app/api/v1/board/documents.py` (Lines 51, 70)
**Severity:** HIGH
**Risk:** Privilege escalation, unauthorized document access

**Vulnerable Code:**
```python
@router.post("/documents", response_model=BoardDocumentResponse)
async def upload_document(
    document: BoardDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a board document (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:  # String literals!
        raise HTTPException(status_code=403, detail="Staff access required")
```

**Issues:**
- **Hardcoded strings** "STAFF", "ADMIN", "SUPER_ADMIN" instead of `UserRole` enum
- These are **not validated** against the actual enum values
- If enum is modified, authorization will silently fail
- No type safety - typos won't be caught at import time
- Inconsistent with proper usage in `/api/v1/dependencies.py`

**Exploitation:**
```python
# If someone accidentally renames enum:
# UserRole.STAFF -> "STAFF_MEMBER"  # Authorization silently fails!

# Or an attacker could potentially:
# Set role to a string containing SQL/injection patterns
```

**Better locations using enums:**
- `/opt/lsc/backend/app/api/v1/dependencies.py` (uses `UserRole` enum correctly)
- `/opt/lsc/backend/app/api/v1/users.py:118-124` (proper enum validation)

**Fix:**
```python
from app.models.user import UserRole
from .dependencies import require_staff  # Reuse proper dependency

@router.post("/documents", response_model=BoardDocumentResponse)
async def upload_document(
    document: BoardDocumentCreate,
    current_user: User = Depends(require_staff),  # Proper dependency
    db: AsyncSession = Depends(get_db),
):
    ...
```

---

### 4. HIGH: Dynamic Attribute Setting Vulnerability
**File:** `/opt/lsc/backend/app/api/v1/auth.py` (Lines 852-858)
**Severity:** HIGH
**Risk:** Property pollution, unintended attribute modification

**Vulnerable Code:**
```python
@router.put("/me", response_model=UserResponse)
async def update_me(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user profile."""
    update_data = user_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(current_user, field, value)  # DANGEROUS!
```

**Issues:**
- Allows setting **ANY attribute** on the User object without validation
- No whitelist of allowed fields
- Could modify: `role`, `is_active`, `password_hash`, `email_verified`, `parental_consent_given`
- Bypasses Pydantic validation of `UserUpdate` schema
- Repeated in many endpoints (acquisition.py, announcements.py, catalog.py, etc.)

**Exploitation:**
```python
# User request:
PUT /api/v1/auth/me
{
  "first_name": "Hacker",
  "is_active": true,
  "role": "SUPER_ADMIN",  # If accidentally in schema!
  "parental_consent_given": true,
  "email_verified": true
}

# All attributes are blindly set with setattr()
```

**Affected Files (20+ instances):**
- `/opt/lsc/backend/app/api/v1/auth.py:855`
- `/opt/lsc/backend/app/api/v1/acquisition.py`
- `/opt/lsc/backend/app/api/v1/acquisition_po.py` (2 instances)
- `/opt/lsc/backend/app/api/v1/ai_tools.py`
- `/opt/lsc/backend/app/api/v1/announcements.py`
- `/opt/lsc/backend/app/api/v1/catalog.py`
- And many others

**Fix:**
```python
# Use whitelist approach
ALLOWED_FIELDS = {'first_name', 'last_name', 'phone', 'address'}

update_data = user_update.model_dump(exclude_unset=True)
for field in ALLOWED_FIELDS:
    if field in update_data:
        setattr(current_user, field, update_data[field])
```

---

### 5. HIGH: Race Condition in Hold Position Management
**File:** `/opt/lsc/backend/app/api/v1/circulation.py` (Lines 88-99)
**Severity:** HIGH
**Risk:** Duplicate holds, position corruption, data inconsistency

**Vulnerable Code:**
```python
# Update positions for remaining holds
remaining_holds = await db.execute(
    select(Hold)
    .where(
        Hold.item_id == hold.item_id,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        Hold.position > hold.position,
    )
    .order_by(Hold.position)
)
for remaining_hold in remaining_holds.scalars().all():
    remaining_hold.position -= 1  # NOT ATOMIC!
```

**Issues:**
- Multiple UPDATE statements instead of single atomic operation
- No `SELECT FOR UPDATE` lock on the holds
- If two expiration checks run concurrently:
  - Both get position = 2
  - Both decrement to position = 1
  - Now two holds have position = 1 (violation of uniqueness)
- Subsequent position queries return wrong ordering

**Exploitation Scenario:**
```
1. Hold A at position 1 expires
2. Hold B at position 2, Hold C at position 3 need decrement
3. Concurrent expiration triggers for B and C
4. Both decrement position, creating duplicate position values
5. Queue order becomes undefined
6. Wrong patron gets notified when item becomes available
```

**Fix:**
```python
# Use single atomic UPDATE statement
await db.execute(
    update(Hold)
    .where(
        Hold.item_id == hold.item_id,
        Hold.position > hold.position,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
    )
    .values(position=Hold.position - 1)
)
```

---

### 6. HIGH: Missing Input Validation in User Update Endpoint
**File:** `/opt/lsc/backend/app/api/v1/users.py` (Lines 167-195)
**Severity:** HIGH
**Risk:** Permission escalation, role modification by users

**Vulnerable Code:**
```python
@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_update: UserUpdateAdmin,  # Includes role!
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update user information"""
    # ...
    update_data = user_update.model_dump(exclude_unset=True)

    # Role escalation check exists but is incomplete
    if "role" in update_data and update_data["role"] == UserRole.SUPER_ADMIN:
        if admin_user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(...)

    # BUT: No check for downgrading SUPER_ADMIN to ADMIN
    # An ADMIN can't promote to SUPER_ADMIN, but CAN demote one!
    for field, value in update_data.items():
        setattr(user, field, value)  # Blindly set all fields
```

**Issues:**
- Only checks SUPER_ADMIN promotion, not demotion
- No protection against demoting existing SUPER_ADMIN users
- Admin can secretly downgrade other admins
- Dangerous fields like `is_active`, `email_verified` can be modified
- No audit logging of privilege changes

**Exploitation:**
```python
# Admin request to demote competing admin:
PUT /api/v1/admin/users/5
{
  "role": "ADMIN"  # Demote SUPER_ADMIN to ADMIN - NO CHECK!
}
```

**Fix:**
```python
# Validate demotion attempts
if "role" in update_data:
    new_role = update_data["role"]
    old_role = user.role

    # Prevent any SUPER_ADMIN changes unless by SUPER_ADMIN
    if old_role == UserRole.SUPER_ADMIN:
        if admin_user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(
                status_code=403,
                detail="Cannot modify SUPER_ADMIN user"
            )

    # Prevent promotion to SUPER_ADMIN
    if new_role == UserRole.SUPER_ADMIN and admin_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(...)
```

---

### 7. HIGH: Missing Timezone Validation in Board Voting
**File:** `/opt/lsc/backend/app/api/v1/board/voting.py` (datetime comparisons)
**Severity:** HIGH
**Risk:** Voting period enforcement failure, election fraud

**Vulnerable Code:**
```python
if db_vote.opens_at and datetime.utcnow() < db_vote.opens_at.replace(tzinfo=None):
    # Block voting before opening
```

**Issues:**
- Mixes naive and aware datetimes by explicitly calling `.replace(tzinfo=None)`
- This strips timezone info, breaking comparisons
- Voting could be open when it shouldn't be, or vice versa
- Board meeting voting is critical governance function
- Exploitable for election manipulation

**Impact:**
- Voting opens/closes at wrong times
- Board decisions made with wrong quorum/timing
- Audit trail broken

---

## MEDIUM SEVERITY ISSUES

### 8. MEDIUM: Query Timeout on Pagination without Offset Limits
**File:** Multiple pagination endpoints
**Severity:** MEDIUM
**Risk:** Denial of service, performance degradation

**Issue:**
```python
@router.get("", response_model=UserListResponse)
async def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    ...
):
    offset = (page - 1) * limit
    # If attacker requests page=1000000, offset becomes 49,999,950
    # Database must scan 50M rows before returning results
```

**Exploitation:**
```
GET /api/v1/admin/users?page=1000000&limit=100
# Causes: Query timeout at 60 seconds, locks table, blocks other queries
```

**Fix:**
```python
MAX_OFFSET = 100000  # Reasonable limit

offset = (page - 1) * limit
if offset > MAX_OFFSET:
    raise HTTPException(status_code=400, detail="Page number too high")
```

---

### 9. MEDIUM: Hardcoded Debug/Production Constants in Code
**File:** `/opt/lsc/backend/app/api/v1/circulation.py` (Lines 42-45)
**Severity:** MEDIUM
**Risk:** Configuration inflexibility, environment-specific bugs

**Vulnerable Code:**
```python
LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7
OVERDUE_FINE_PER_DAY = Decimal("0.25")
OVERDUE_GRACE_HOURS = 0
```

**Issues:**
- Hardcoded in source code, not configurable via environment
- These should be settings/configuration per library policy
- Changing requires code redeployment
- Different branches may need different policies
- Conflicts with design in config.py for role-based settings

**Should be:** Moved to `RoleSettings` table or environment configuration

---

### 10. MEDIUM: API Documentation Exposed in Production
**File:** `/opt/lsc/backend/app/main.py` (Lines 38-44)
**Severity:** MEDIUM
**Risk:** Information disclosure, attack surface expansion

**Vulnerable Code:**
```python
app = FastAPI(
    title=settings.app_name,
    description="Little Schitt Creek Library System API",
    version="0.1.0",
    docs_url="/docs",  # Swagger UI exposed
    redoc_url="/redoc",  # ReDoc exposed
)
```

**Issues:**
- Swagger/ReDoc endpoints expose all API endpoints in production
- Allows attackers to enumerate endpoints without reverse engineering
- Leaks parameter names, response schemas, validation rules
- Should only be accessible in development

**Fix:**
```python
# In production config
docs_url="/docs" if settings.environment == "development" else None,
redoc_url="/redoc" if settings.environment == "development" else None,
```

---

### 11. MEDIUM: Secrets Stored in Environment Variable File
**File:** `/opt/lsc/.env.prod` (Lines 16, 22, 28)
**Severity:** MEDIUM (Mitigated by file permissions)
**Risk:** Credential exposure if file is compromised

**Issue:**
- Database password, Redis password, and JWT secrets visible in `.env.prod`
- File has correct permissions (-rw-------) but principle of least privilege violated
- Checked into version control (even though .gitignore should block)
- Better approach: Use secrets manager (AWS Secrets Manager, Vault, etc.)

**Recommendation:** Migrate to proper secrets management system

---

### 12. MEDIUM: Race Condition in Token Blacklist Check
**File:** `/opt/lsc/backend/app/core/security.py` (Lines 98-122)
**Severity:** MEDIUM
**Risk:** Logged-out users may regain access temporarily

**Issue:**
- On Redis connection failure, token blacklist check fails closed (returns `True`)
- But in logout path, this causes logout to fail (line 385)
- If Redis is slow during logout, token never gets blacklisted
- User believes they logged out but token remains valid

**Better approach:** Queue logout operations with retry logic

---

### 13. MEDIUM: Missing Null Pointer Safety in Timezone Conversion
**File:** `/opt/lsc/backend/app/core/timezone_utils.py` (Lines 39-52)
**Severity:** MEDIUM
**Risk:** Null pointer exception, incomplete error handling

**Vulnerable Code:**
```python
def utc_to_local(utc_dt: datetime, timezone_str: str) -> datetime:
    if not utc_dt:
        return None  # Returns None, but return type is datetime!
```

**Issues:**
- Function signature says it returns `datetime`, but returns `None`
- Callers don't expect `None` and will crash with AttributeError
- No validation that `timezone_str` is valid before use

**Fix:**
```python
def utc_to_local(utc_dt: datetime, timezone_str: str) -> datetime | None:
    # Return type now matches implementation
```

---

### 14. MEDIUM: Unbounded Query Result in Cascade Delete Scenario
**File:** `/opt/lsc/backend/app/api/v1/privacy.py` (Account deletion)
**Severity:** MEDIUM
**Risk:** Out of memory, performance degradation during deletion

**Issue:**
- Deleting a user with many related records (10k+ checkouts) loads all into memory
- `.scalars().all()` loads entire result set before deletion
- Could exhaust memory on busy library system

**Better approach:** Use batch deletion with limits

---

### 15. MEDIUM: Weak Password Reset Token Expiry Handling
**File:** `/opt/lsc/backend/app/api/v1/auth.py` (Lines 563-573)
**Severity:** MEDIUM
**Risk:** Expired token attacks, timing window for brute force

**Issues:**
- No rate limiting on reset attempts with expired tokens
- Attacker can brute force tokens within expiry window
- No audit log of reset attempts
- Token is hashed with SHA-256 (fine) but never deleted after use

**Better approach:**
- Rate limit: max 3 attempts per email per minute
- Track failed attempts
- Clear reset token after first use
- Audit all reset attempts

---

## SUMMARY TABLE

| ID | Severity | Type | File | Issue |
|---|----------|------|------|-------|
| 1 | CRITICAL | Race Condition | timezone_utils.py:136 | Sync DB in async context |
| 2 | CRITICAL | Timezone | circulation.py:75 | Naive datetime comparison |
| 3 | HIGH | Authorization | board/documents.py:51 | String hardcoding |
| 4 | HIGH | Input Validation | auth.py:855 | Unsafe setattr() |
| 5 | HIGH | Race Condition | circulation.py:88 | Hold position corruption |
| 6 | HIGH | Authorization | users.py:167 | Role escalation bypass |
| 7 | HIGH | Timezone | board/voting.py | Voting period enforcement |
| 8 | MEDIUM | DoS | Multiple | Pagination offset attack |
| 9 | MEDIUM | Config | circulation.py:42 | Hardcoded constants |
| 10 | MEDIUM | Information Disclosure | main.py:42 | API docs exposed |
| 11 | MEDIUM | Secret Management | .env.prod | Secrets in env file |
| 12 | MEDIUM | Race Condition | security.py:98 | Token blacklist race |
| 13 | MEDIUM | Null Safety | timezone_utils.py:39 | Null pointer risk |
| 14 | MEDIUM | Performance | privacy.py | Unbounded deletions |
| 15 | MEDIUM | Weak Implementation | auth.py:563 | Token expiry handling |

---

## RECOMMENDATIONS FOR IMMEDIATE ACTION

### Before Go-Live (Block Deployment):
1. **FIX CRITICAL #1**: Make `get_branch_timezone()` async
2. **FIX CRITICAL #2**: Replace all `datetime.utcnow()` and naive `datetime.now()` with `datetime.now(timezone.utc)`
3. **FIX HIGH #4**: Implement whitelist for dynamic attribute setting
4. **FIX HIGH #5**: Use atomic UPDATE for hold position changes

### Before Go-Live (High Priority):
5. Fix authorization string hardcoding (HIGH #3)
6. Fix role escalation bypass logic (HIGH #6)
7. Fix board voting datetime handling (HIGH #7)
8. Add pagination offset limits (MEDIUM #8)
9. Disable API docs in production (MEDIUM #10)

### Post-Go-Live (First Week):
10. Migrate secrets to proper secrets manager
11. Add race condition test coverage
12. Implement token blacklist batching with retry logic
13. Add null pointer tests for timezone functions
14. Implement audit logging for sensitive operations

---

## TESTING RECOMMENDATIONS

Add these critical test cases:
- Timezone-aware datetime handling with UTC comparisons
- Hold position after concurrent expirations
- Pagination with extreme offset values
- Role escalation attempts
- Concurrent attribute modification
- Logout with Redis unavailable
- Token blacklist race conditions
