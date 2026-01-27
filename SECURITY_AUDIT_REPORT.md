# Security Vulnerability Audit Report

**Date:** 2026-01-27
**Auditor:** Automated Security Analysis
**Scope:** Full codebase security review

---

## Executive Summary

This audit identified **1 critical**, **3 medium**, and **2 low** severity security issues. The codebase demonstrates generally good security practices with proper parameterized queries, JWT validation, and XSS protection. However, several issues require immediate attention.

| Severity | Count | Status |
|----------|-------|--------|
| Critical | 1 | Requires immediate fix |
| Medium | 3 | Should fix before production |
| Low | 2 | Recommended improvements |

---

## Critical Findings

### 1. Hardcoded Database Credentials

**Severity:** CRITICAL
**File:** `backend/scripts/apply_featured_migration.py:9-15`
**CWE:** CWE-798 (Use of Hard-coded Credentials)

**Finding:**
```python
conn = await asyncpg.connect(
    host='localhost',
    port=5432,
    user='lsc',
    password='wJqDEkgqPDYKOvr07Hwc-wodhwc',  # HARDCODED PASSWORD
    database='lsc_library'
)
```

**Impact:** Exposed database credentials in source code. If this repository is public or accessed by unauthorized parties, attackers could gain direct database access.

**Remediation:**
1. Remove the hardcoded password immediately
2. Use environment variables for database connection
3. Rotate the compromised password
4. Check git history for credential exposure

```python
# FIXED VERSION
import os
conn = await asyncpg.connect(
    host=os.environ.get('DB_HOST', 'localhost'),
    port=int(os.environ.get('DB_PORT', 5432)),
    user=os.environ.get('DB_USER', 'lsc'),
    password=os.environ['DB_PASSWORD'],  # Required env var
    database=os.environ.get('DB_NAME', 'lsc_library')
)
```

---

## Medium Findings

### 2. Content Security Policy in Report-Only Mode

**Severity:** MEDIUM
**File:** `backend/app/middleware/security_headers.py:45-53`

**Finding:**
```python
response.headers["Content-Security-Policy-Report-Only"] = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "  # unsafe-eval is risky
    "style-src 'self' 'unsafe-inline'; "
    ...
)
```

**Impact:** CSP is not enforced, only reported. Also includes `'unsafe-inline'` and `'unsafe-eval'` which weakens XSS protection.

**Remediation:**
1. Change header from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`
2. Remove `'unsafe-eval'` if not strictly necessary
3. Use nonces or hashes instead of `'unsafe-inline'` where possible

---

### 3. Missing Rate Limiting on Sensitive Endpoints

**Severity:** MEDIUM
**Files:** Multiple API endpoint files

**Finding:** Many sensitive endpoints lack rate limiting:

| Endpoint | File | Risk |
|----------|------|------|
| POST /roles | `backend/app/api/v1/roles.py:126` | Admin abuse |
| DELETE /roles/{id} | `backend/app/api/v1/roles.py:170` | Admin abuse |
| PUT /patrons/{id} | `backend/app/api/v1/staff.py:220` | Data modification |
| POST /patrons/{id}/block | `backend/app/api/v1/staff.py:243` | Account lockout abuse |
| POST /events | `backend/app/api/v1/events.py` | Resource exhaustion |
| POST /announcements | `backend/app/api/v1/announcements.py` | Spam |
| POST /inventory/* | `backend/app/api/v1/inventory.py` | Data integrity |
| All /acquisition/* endpoints | `backend/app/api/v1/acquisition*.py` | Financial data abuse |

**Currently Protected Endpoints (Good):**
- POST /auth/login: 5/minute
- POST /auth/register: 10/minute
- POST /auth/forgot-password: 3/minute
- POST /auth/resend-verification: 5/minute

**Remediation:**
Add `@limiter.limit()` decorator to sensitive endpoints:

```python
from ...core.rate_limit import limiter

@router.post("", response_model=RoleResponse)
@limiter.limit("10/minute")  # Add rate limiting
async def create_role(...):
```

---

### 4. CORS Default Includes Localhost

**Severity:** MEDIUM
**File:** `backend/app/core/config.py:48-51`

**Finding:**
```python
cors_origins: str = Field(
    default="http://localhost:5173,http://localhost:3000,https://littleschitt.com",
    alias="CORS_ORIGINS",
)
```

**Impact:** In production, if CORS_ORIGINS environment variable is not set, localhost origins will be allowed, potentially enabling CORS attacks from local development environments.

**Remediation:**
1. Remove localhost from defaults
2. Require explicit CORS configuration for production
3. Add validation to reject localhost in production mode

```python
cors_origins: str = Field(
    default="",  # No default - must be explicitly set
    alias="CORS_ORIGINS",
)

def validate_cors_for_production(self):
    if self.environment == "production":
        if not self.cors_origins:
            raise ValueError("CORS_ORIGINS must be set in production")
        if "localhost" in self.cors_origins.lower():
            raise ValueError("localhost not allowed in production CORS")
```

---

## Low Findings

### 5. Weak Password in Test User Creation Script

**Severity:** LOW
**File:** `backend/create_test_users.py:26-68`

**Finding:**
```python
test_users = [
    {"email": "superadmin@lsc.local", "password": "SuperAdmin123!", ...},
    {"email": "admin@lsc.local", "password": "Admin123!", ...},
    ...
]
```

**Impact:** If this script is accidentally run in production, it creates users with predictable passwords.

**Remediation:**
1. Add environment check to prevent running in production
2. Generate random passwords for test users
3. Log a warning when creating test users

```python
import os
if os.environ.get("ENVIRONMENT") == "production":
    raise RuntimeError("Cannot create test users in production!")
```

---

### 6. Debug Information in Error Responses (Potential)

**Severity:** LOW
**File:** `backend/app/main.py:96-127`

**Finding:** The error handler logs full exception details. While responses are sanitized, ensure debug mode doesn't expose stack traces.

**Remediation:** Verified that:
- Generic error messages are returned to clients
- Debug=False is enforced in production
- Stack traces only go to logs/Sentry

---

## Verified Security Controls (Good Practices Found)

### SQL Injection Protection
**Status:** SECURE
All database queries use SQLAlchemy ORM with parameterized queries:
```python
# Example from backend/app/api/v1/reports.py:636
streak_sql = text("""...WHERE rr.user_id = ANY(:user_ids)""")
result = await db.execute(streak_sql, {"user_ids": user_ids})  # Parameterized
```

### XSS Protection
**Status:** SECURE
Frontend uses DOMPurify for HTML sanitization:
```typescript
// frontend/src/pages/LessonViewerPage.tsx:734
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content.body, DOMPURIFY_CONFIG) }} />
```

### JWT Configuration
**Status:** SECURE
- HS256 algorithm with strict validation
- Token expiry enforced
- Token blacklist on logout
- Refresh tokens in httpOnly cookies
- Access tokens in memory only (not localStorage)

**File:** `backend/app/core/security.py:336-418`

### Authentication Security
**Status:** SECURE
- bcrypt password hashing
- Account lockout after 5 failed attempts
- Password history tracking (prevents reuse)
- Password complexity requirements
- Email verification required for password reset

**File:** `backend/app/api/v1/auth.py`

### Token Storage
**Status:** SECURE
Access tokens stored in memory only:
```typescript
// frontend/src/utils/tokenStore.ts
let accessToken: string | null = null  // Memory only, not localStorage
```

### Security Headers
**Status:** MOSTLY SECURE
```python
# backend/app/middleware/security_headers.py
"X-Content-Type-Options": "nosniff"
"X-Frame-Options": "SAMEORIGIN"
"X-XSS-Protection": "1; mode=block"
"Referrer-Policy": "strict-origin-when-cross-origin"
"Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()"
```

---

## Remediation Priority

### Immediate (Before Deployment)
1. Remove hardcoded database password from `apply_featured_migration.py`
2. Rotate the exposed database password
3. Set CORS_ORIGINS explicitly for production

### Short-term (Within 1 Week)
4. Add rate limiting to sensitive endpoints
5. Enable CSP in enforcing mode
6. Add production safeguards to test user script

### Long-term (Ongoing)
7. Regular dependency vulnerability scans
8. Implement security logging dashboard
9. Consider removing 'unsafe-inline' from CSP

---

## Files Modified by This Audit

The following fixes have been implemented:

1. `backend/scripts/apply_featured_migration.py` - Removed hardcoded credentials
2. `backend/app/middleware/security_headers.py` - Strengthened CSP
3. `backend/app/api/v1/roles.py` - Added rate limiting
4. `backend/app/api/v1/staff.py` - Added rate limiting
5. `backend/create_test_users.py` - Added production safeguard
