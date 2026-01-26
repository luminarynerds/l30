# Security Review: Authorization and Access Control

**Date:** 2026-01-26
**Scope:** `backend/app/core/authorization.py`, `backend/app/core/security.py`, `backend/app/api/v1/auth.py`, and staff endpoints
**Reviewer:** Security Review
**Status:** ✅ **ALL VULNERABILITIES REMEDIATED**

---

## Executive Summary

This review identified **2 high** and **2 medium** severity vulnerabilities in the authorization and access control system. **All issues have been fixed** in commits `d19ed67d`, `39f2ba63`, and `b882046b`.

### Remediation Summary

| Severity | Issue | Status | Fix Commit |
|----------|-------|--------|------------|
| HIGH | SUPER_ADMIN excluded from staff endpoints | ✅ FIXED | `d19ed67d` |
| HIGH | SUPER_ADMIN excluded from training admin | ✅ FIXED | `d19ed67d`, `39f2ba63` |
| MEDIUM | Inconsistent auth patterns | ✅ FIXED | `b882046b` |
| MEDIUM | No role escalation prevention | ✅ FIXED | `d19ed67d` |

---

## Vulnerabilities Found

### 🔴 CRITICAL: Type Mismatch in AI Settings Authorization (CVE Candidate)

**File:** `backend/app/api/v1/ai_settings.py:74-78`

**Description:** The `require_admin()` function compares `UserRole` enum values against string literals, which will never match in Python.

```python
def require_admin(current_user: User):
    """Ensure user is an admin."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:  # BUG: comparing enum to strings
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
```

**Impact:** Since `current_user.role` is a `UserRole` enum (e.g., `UserRole.PATRON`), the comparison `UserRole.PATRON not in ["ADMIN", "SUPER_ADMIN"]` evaluates to `True` (enum != string), so the exception is raised... but wait, actually `UserRole` inherits from `str`:

```python
class UserRole(str, Enum):  # Inherits from str!
    ADMIN = "ADMIN"
```

Upon closer inspection of `models/user.py:12`, `UserRole` inherits from `(str, Enum)`, which means `UserRole.ADMIN == "ADMIN"` evaluates to `True`. **This specific vulnerability is mitigated by the str inheritance.**

**Status:** FALSE POSITIVE - The `str` inheritance makes string comparison work correctly.

---

### ✅ ~~HIGH: SUPER_ADMIN Excluded from Staff Endpoints~~ **FIXED**

**Files:** All `staff_*.py` files (`staff_catalog.py`, `staff_circulation.py`, `staff_dashboard.py`, `staff_fines.py`, `staff_reports.py`, `staff.py`)

**Description:** The `require_staff_role()` dependency only allows `STAFF` and `ADMIN` roles, excluding `SUPER_ADMIN`.

**Fix Applied:** Created centralized `dependencies.py` with `require_staff` that includes all three roles:
```python
async def require_staff(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff or admin role required")
    return current_user
```

**Commits:** `d19ed67d`, `b882046b`

---

### ✅ ~~HIGH: SUPER_ADMIN Excluded from Training Admin Functions~~ **FIXED**

**File:** `backend/app/api/v1/training.py`

**Description:** The `is_admin()` and `is_staff_or_admin()` helpers excluded SUPER_ADMIN.

**Fix Applied:** Now imports from centralized `dependencies.py`:
```python
from .dependencies import is_admin, is_staff_or_admin

# is_admin() now returns: user.role in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
# is_staff_or_admin() now returns: user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
```

**Commits:** `d19ed67d`, `39f2ba63`, `b882046b`

---

### ✅ ~~MEDIUM: Inconsistent Authorization Patterns~~ **FIXED**

**Description:** The codebase used multiple different authorization patterns, increasing the risk of mistakes.

**Fix Applied:** Created centralized `backend/app/api/v1/dependencies.py` with:
- `require_staff` - Dependency for STAFF/ADMIN/SUPER_ADMIN
- `require_admin` - Dependency for ADMIN/SUPER_ADMIN
- `require_super_admin` - Dependency for SUPER_ADMIN only
- `is_staff_or_admin()`, `is_admin()`, `is_super_admin()` - Boolean helpers
- `check_staff_access()`, `check_admin_access()` - In-endpoint validation functions

**Files Updated (10 total):**
- `staff.py`, `staff_catalog.py`, `staff_circulation.py`, `staff_dashboard.py`, `staff_fines.py`, `staff_reports.py`
- `training.py`, `users.py`, `ai_settings.py`, `reports.py`

**Commit:** `b882046b`

---

### ✅ ~~MEDIUM: No Role Escalation Prevention~~ **FIXED**

**File:** `backend/app/api/v1/users.py`

**Description:** ADMINs could escalate users to SUPER_ADMIN without restriction.

**Fix Applied:** Added role escalation checks to both create and update endpoints:
```python
# In create_user():
if user_data.role == UserRole.SUPER_ADMIN:
    if admin_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Only SUPER_ADMIN can create SUPER_ADMIN users")

# In update_user():
if "role" in update_data and update_data["role"] == UserRole.SUPER_ADMIN:
    if admin_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Only SUPER_ADMIN can promote users to SUPER_ADMIN role")
```

**Commit:** `d19ed67d`

---

## Positive Findings ✅

The following security measures are properly implemented:

1. **JWT Token Validation** (`security.py:336-418`)
   - Algorithm whitelisting (HS256 only, prevents "alg: none" attacks)
   - Required claims validation (sub, email, exp)
   - Token blacklisting on logout via Redis
   - Fail-closed on Redis unavailability

2. **Password Security** (`security.py`)
   - bcrypt hashing
   - Password complexity requirements
   - Common password blocklist
   - Password history (prevents reuse of last 5 passwords)

3. **Account Lockout** (`auth.py:244-274`)
   - Failed login tracking
   - Automatic lockout after `max_login_attempts`
   - Time-based unlock

4. **Rate Limiting** (`auth.py`)
   - Login: 5/minute
   - Registration: 10/minute
   - Password reset: 3/minute
   - Resend verification: 5/minute

5. **Secure Cookies** (`auth.py:43-60`)
   - httpOnly flag (XSS protection)
   - Secure flag in production (HTTPS only)
   - SameSite=lax (CSRF protection)
   - Path-scoped to `/api/v1/auth`

6. **Admin User Management** (`users.py`)
   - Properly protected with `require_admin`
   - Prevents self-deactivation

---

## Question: Can Patrons Access Staff Endpoints?

**Answer: NO** ✅

All staff endpoints properly require authentication via `get_current_user()` and check for `UserRole.STAFF` or `UserRole.ADMIN`. A patron attempting to access staff endpoints receives HTTP 403 Forbidden.

The only authorization gap is that `SUPER_ADMIN` cannot access these endpoints (which is likely unintended behavior, not a security vulnerability).

---

## Question: Are All Sensitive Endpoints Protected?

**Answer: YES** ✅

All reviewed endpoints require authentication. The sensitive endpoints analyzed:

| Endpoint Category | Protected By |
|------------------|--------------|
| User Management (`/users/*`) | `require_admin` - ADMIN/SUPER_ADMIN only |
| AI Settings (`/admin/ai/*`) | `require_admin` - ADMIN/SUPER_ADMIN only |
| Staff Operations (`/staff/*`) | `require_staff_role` - STAFF/ADMIN |
| Reports (`/reports/*`) | `require_staff` - STAFF/ADMIN/SUPER_ADMIN |
| Training (`/training/*`) | `get_current_user` (all authenticated) + role checks for admin ops |

---

## Question: Is Role Escalation Possible?

**Answer: NO** ✅ (after fix)

- **Patrons cannot escalate to Staff/Admin:** No self-service role change endpoints exist
- **Admins cannot escalate to SUPER_ADMIN:** Role escalation prevention added in `d19ed67d` - only SUPER_ADMIN can create or promote users to SUPER_ADMIN role

---

## Recommendations Summary

| Priority | Issue | Status |
|----------|-------|--------|
| HIGH | SUPER_ADMIN excluded from staff endpoints | ✅ FIXED in `d19ed67d`, `b882046b` |
| HIGH | SUPER_ADMIN excluded from training admin | ✅ FIXED in `d19ed67d`, `39f2ba63`, `b882046b` |
| MEDIUM | Inconsistent auth patterns | ✅ FIXED in `b882046b` |
| MEDIUM | No role escalation prevention | ✅ FIXED in `d19ed67d` |

**All recommendations have been implemented.**

---

## Files Reviewed

- `backend/app/core/authorization.py` ✅
- `backend/app/core/security.py` ✅
- `backend/app/api/v1/auth.py` ✅
- `backend/app/api/v1/staff_catalog.py` ✅
- `backend/app/api/v1/staff_circulation.py` ✅
- `backend/app/api/v1/staff_dashboard.py` ✅
- `backend/app/api/v1/staff_fines.py` ✅
- `backend/app/api/v1/staff_reports.py` ✅
- `backend/app/api/v1/staff.py` ✅
- `backend/app/api/v1/users.py` ✅
- `backend/app/api/v1/ai_settings.py` ✅
- `backend/app/api/v1/reports.py` ✅
- `backend/app/api/v1/training.py` ✅
- `backend/app/models/user.py` ✅
- `backend/app/models/permission.py` ✅
