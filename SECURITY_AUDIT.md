# Security Audit Report: LSC Library System

**Date**: 2026-02-21
**Scope**: Full codebase security review - backend/app/, scripts/, configuration
**Framework**: FastAPI + SQLAlchemy (async) + PostgreSQL + Redis

---

## Executive Summary

This audit identified **22 security findings** across the LSC Library System backend.
The most critical issue is an **authentication bypass fallback** that grants SUPER_ADMIN
access to all requests when the auth module fails to import. A malicious actor would
exploit this first, as it requires zero authentication and grants complete system control.

| Severity | Count |
|----------|-------|
| CRITICAL | 2     |
| HIGH     | 7     |
| MEDIUM   | 8     |
| LOW      | 5     |
| **Total** | **22** |

---

## CRITICAL Findings

### C1. Authentication Bypass via Import Fallback (CVSS ~10.0)

**File**: `backend/app/api/v1/dependencies.py:28-42`
**What a malicious actor exploits first.**

```python
try:
    from .auth import get_current_user, get_optional_user
except ImportError:
    async def get_current_user(token: str = None) -> User:
        user = User()
        user.id = 1
        user.email = "admin@library.test"
        user.role = UserRole.SUPER_ADMIN
        return user
```

**Impact**: If the auth module fails to import for ANY reason (missing dependency,
syntax error, circular import, file corruption), every request to every protected
endpoint is automatically granted SUPER_ADMIN access with no authentication. This
is a fail-open design that grants maximum privileges on failure.

**Attack vector**: An attacker who can cause an ImportError in the auth module (e.g.,
via dependency confusion, file manipulation, or even a transient import issue during
deployment) gains full administrative access to the entire system.

**Recommendation**: Remove the fallback entirely. Auth failures must raise exceptions
that prevent the application from starting or serving requests:

```python
from .auth import get_current_user, get_optional_user  # No try/except
```

---

### C2. SQL Injection in Debug/Seed Scripts with Database Access

**Files**:
- `backend/debug_seeded_data.py:93,393-440,473,580,622-683`
- `backend/scripts/seed_helpers.py:96,143`
- `backend/scripts/seed_ugc_data.py:717`
- `backend/scripts/verify_seed_data.py:79`
- `backend/app/core/query_analyzer.py:291`

```python
# debug_seeded_data.py - Direct f-string SQL interpolation
result = await conn.execute(text(f"""
    SELECT id, email, first_name, last_name
    FROM "user" WHERE email LIKE '%{email_match}%'
"""))

# query_analyzer.py - User-supplied SQL in EXPLAIN
result = await db.execute(text(f"EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) {sql}"))
```

**Impact**: Multiple scripts and one application-level module (`query_analyzer.py`)
construct SQL queries using f-string interpolation instead of parameterized queries.
The `query_analyzer.py` finding is the most dangerous as it runs within the
application itself and can be triggered via API endpoints.

**Recommendation**: Use parameterized queries everywhere:
```python
result = await conn.execute(
    text("SELECT id, email FROM \"user\" WHERE email LIKE :pattern"),
    {"pattern": f"%{email_match}%"}
)
```

---

## HIGH Findings

### H1. Application-Level Rate Limiting Disabled

**File**: `backend/app/main.py:50-52`

```python
# Rate limiting (DISABLED for minimal v0.1 - no Redis available)
# app.state.limiter = limiter
# app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
```

**Impact**: The slowapi rate limiter decorators on auth endpoints (`@limiter.limit("5/minute")`)
have no effect because the limiter is not attached to the app state. All rate limits
are silently unenforced. Login brute-force, registration spam, and password reset
abuse are all unthrottled.

**Note**: The category-based `CategoryRateLimitMiddleware` IS active when
`rate_limit_enabled=True` and Redis is available, but the per-endpoint `@limiter.limit()`
decorators throughout auth.py are dead code.

**Recommendation**: Either re-enable the slowapi limiter or remove the decorators to
avoid false confidence. Ensure at least one rate-limiting mechanism is active.

---

### H2. Insecure Random for Library Card Generation

**Files**:
- `backend/app/api/v1/auth.py:190-199`
- `backend/app/core/security.py:27-35`

```python
import random
random_digits = ''.join(str(random.randint(0, 9)) for _ in range(6))
return f"LSC{random_digits}"
```

**Impact**: Python's `random` module uses a Mersenne Twister PRNG, which is
deterministic and predictable. Library card numbers (only 1M possible values in
auth.py, 36^8 in security.py) can be enumerated or predicted, enabling IDOR
attacks against patron accounts.

**Recommendation**: Replace with `secrets` module:
```python
import secrets
random_digits = ''.join(str(secrets.randbelow(10)) for _ in range(6))
```

---

### H3. User Enumeration via Registration and Duplicate-Check Endpoints

**Files**:
- `backend/app/api/v1/auth.py:213` - `"Email already registered"`
- `backend/app/api/v1/auth.py:932-958` - `/check-duplicate` endpoint
- `backend/app/api/v1/auth.py:354` - `"Account is inactive"`

**Impact**: The registration endpoint confirms whether an email exists. The
`/check-duplicate` endpoint explicitly reveals if emails and phone numbers are
registered (HTTP 409). The login endpoint distinguishes between inactive accounts
and wrong credentials. This enables attackers to build a list of valid user emails.

**Recommendation**: Return generic errors for auth endpoints. If `/check-duplicate`
is needed for UX, rate-limit it aggressively and consider requiring a CAPTCHA.

---

### H4. Stripe OAuth Callback Lacks State Token Validation

**File**: `backend/app/api/v1/indie_stripe_connect.py:65-98`

```python
@router.get("/stripe/callback")
async def stripe_oauth_callback(
    code: str = Query(...),
    state: str = Query(...),
    ...
):
    # State token passed to service but no validation shown here
    success, message = await StripeConnectService.complete_oauth_flow(
        code=code, state=state, author_id=author.id, db=db
    )
```

**Impact**: If the `StripeConnectService.complete_oauth_flow` doesn't properly validate
the state token against a stored value tied to the user's session, this is vulnerable
to CSRF attacks. An attacker could trick a user into linking an attacker-controlled
Stripe account.

Additionally, the `message` from the service is injected directly into the redirect
URL (`url=f"/author/earnings?stripe_error=true&message={message}"`), which could allow
parameter injection or XSS if the message contains special characters.

**Recommendation**: Validate state token server-side. URL-encode the message parameter.

---

### H5. Verification Tokens Stored in Plaintext

**File**: `backend/app/api/v1/auth.py:245-246`

```python
user = User(
    ...
    verification_token=verification_token,  # Plaintext!
    verification_token_expires=get_verification_token_expiry(),
)
```

**Impact**: Password reset tokens are properly hashed with SHA-256 before storage
(`hash_reset_token()`), but email verification tokens are stored in plaintext. If the
database is compromised (SQL injection, backup leak), attackers can verify any
unverified account.

**Recommendation**: Hash verification tokens the same way reset tokens are hashed.

---

### H6. Token Revocation Fails Open When Redis is Unavailable

**File**: `backend/app/core/security.py:99-143`

```python
def is_token_revoked(token: str) -> bool:
    redis_client = get_redis_client()
    if redis_client is None:
        # Return False to allow JWT signature validation to proceed
        return False  # FAIL-OPEN
```

**Impact**: When Redis is unavailable, token revocation checks are skipped entirely.
Logged-out users retain access. An attacker who can cause Redis to become unavailable
(e.g., resource exhaustion) can prevent logout from working across the entire system.

**Recommendation**: Consider maintaining a secondary revocation mechanism (DB-backed)
or failing closed for sensitive operations. At minimum, alert operations when Redis
is down.

---

### H7. CSP Allows unsafe-inline for Scripts

**File**: `backend/app/middleware/security_headers.py:129-139`

```python
"script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net ...;"
```

**Impact**: `unsafe-inline` in the script-src CSP directive negates much of CSP's
XSS protection. If an attacker finds any injection point that reflects content into
an HTML page, inline scripts will execute.

**Recommendation**: Migrate to nonce-based CSP. The codebase already documents this
as accepted risk with a remediation plan - prioritize this work.

---

## MEDIUM Findings

### M1. Unauthenticated Database Health Endpoint Leaks Internals

**File**: `backend/app/main.py:372-436`

```python
@app.get("/api/v1/health/db")
async def database_health():
    # Returns connection pool size, checked out/in, overflow, query latency
```

**Impact**: Exposes database connection pool metrics, query latency, and error
messages to unauthenticated users. Useful for reconnaissance and timing attacks.

**Recommendation**: Require authentication or restrict to internal networks.

---

### M2. Weak Password Requirements

**File**: `backend/app/core/security.py:185-201`

Current requirements: 8+ characters, at least one number, not in common passwords list.

**Impact**: Missing uppercase/lowercase mix requirements and special character
requirements. 8-character minimum is below modern recommendations (12+).

**Recommendation**: Increase minimum to 12 characters. Consider adopting NIST SP 800-63B
guidelines (length-based entropy, check against breach databases).

---

### M3. Path Traversal Mitigation is Incomplete in Storage Service

**File**: `backend/app/services/storage_service.py:119-123`

```python
def _get_full_path(self, key: str) -> Path:
    safe_key = key.lstrip("/").replace("..", "")
    return self.base_path / safe_key
```

**Impact**: The `replace("..", "")` sanitization is insufficient. Inputs like
`"....//....//etc/passwd"` become `"..//..//etc/passwd"` after one pass of replacement.
The `lstrip("/")` only strips leading slashes.

**Recommendation**: Use `pathlib` resolve and verify the result is under `base_path`:
```python
def _get_full_path(self, key: str) -> Path:
    candidate = (self.base_path / key).resolve()
    if not str(candidate).startswith(str(self.base_path.resolve())):
        raise ValueError("Path traversal detected")
    return candidate
```

---

### M4. 7-Day Refresh Token Expiry

**File**: `backend/app/core/config.py:111`

```python
refresh_token_expire_days: int = Field(default=7, alias="REFRESH_TOKEN_EXPIRE_DAYS")
```

**Impact**: Compromised refresh tokens remain valid for a full week. Combined with
the fail-open Redis revocation (H6), stolen tokens provide extended access.

**Recommendation**: Reduce to 1-3 days. The existing token rotation on refresh
mitigates this partially.

---

### M5. PII Encryption Disabled by Default

**File**: `backend/app/core/config.py:38-39`

```python
pii_encryption_key: str = Field(default="", alias="PII_ENCRYPTION_KEY")
pii_encryption_enabled: bool = Field(default=False, alias="PII_ENCRYPTION_ENABLED")
```

**Impact**: Field-level PII encryption is disabled by default. While there's a
production validator that enforces it, development and staging environments store
PII in plaintext in the database.

**Recommendation**: Enable encryption in all non-local environments.

---

### M6. SIP2 Protocol Binds to 0.0.0.0

**File**: `backend/app/core/config.py:255`

```python
sip2_host: str = Field(default="0.0.0.0", alias="SIP2_HOST")
```

**Impact**: The SIP2 self-checkout kiosk protocol binds to all interfaces by default.
SIP2 is an older library protocol with limited security. Exposing it on public
interfaces could allow unauthorized checkouts.

**Recommendation**: Default to `127.0.0.1` and require explicit configuration for
external access. Ensure SIP2 TLS is enforced.

---

### M7. os.popen() Usage in Analysis Scripts

**File**: `backend/analyze_fk_indexes.py:133,182`

```python
report.append(f"**Generated**: {os.popen('date').read().strip()}")
```

**Impact**: Uses shell execution for date formatting. While the command is hardcoded,
this pattern is unsafe and should use Python's `datetime` module instead.

**Recommendation**: Replace with `datetime.now().strftime(...)`.

---

### M8. Subprocess in Audiobook Service Without Shell Escaping Review

**File**: `backend/app/services/indie_audiobook_service.py:269-284`

```python
result = subprocess.run(
    ["ffprobe", "-v", "quiet", "-print_format", "json",
     "-show_format", "-show_streams", str(file_path)],
    capture_output=True, text=True, timeout=10
)
```

**Impact**: While the subprocess uses a list (not `shell=True`), the `file_path`
is derived from uploaded file handling. If an attacker can control the filename,
they could potentially inject arguments. The 10-second timeout mitigates DoS.

**Recommendation**: Validate that `file_path` exists and is within the expected
upload directory before passing to subprocess.

---

## LOW Findings

### L1. Health Endpoint Exposes Version and Environment

**File**: `backend/app/main.py:362-369`

Returns `app_version` and `environment` to unauthenticated users.

---

### L2. Duplicate `generate_library_card()` Functions

**Files**: `backend/app/api/v1/auth.py:190` and `backend/app/core/security.py:27`

Two different implementations with different formats (LSC+6digits vs LSC-XXXX-XXXX),
both using insecure `random` module. Creates confusion about which is used.

---

### L3. Legacy GET Endpoints for State-Changing Operations

**File**: `backend/app/api/v1/auth.py:1145-1195`

GET endpoints exist for `/register`, `/login`, `/logout`, `/reset-password`, etc.
While they return deprecation headers, GET requests for state-changing operations
violate HTTP semantics and may be cached by intermediaries.

---

### L4. Email Logged in Security Events

**File**: `backend/app/api/v1/auth.py:76-110`

Security event logging includes email addresses, which could constitute PII in logs
under GDPR.

---

### L5. `__import__()` Usage in Application Code

**Files**:
- `backend/app/api/v1/staff/safety.py:278-279`
- `backend/app/api/v1/patron_ws.py:72`
- `backend/app/services/checkout_resolution_service.py:362`

Dynamic `__import__()` calls in application code are an anti-pattern that makes
code harder to audit and could theoretically be exploited if the module name were
user-controlled.

---

## Positive Security Observations

The codebase demonstrates several good security practices:

1. **JWT validation** is thorough: algorithm allowlisting (HS256 only), expiry
   enforcement, required claims validation (`security.py:373-456`)
2. **bcrypt** for password hashing with passlib (`security.py:24`)
3. **Refresh token rotation** on each use prevents replay attacks (`auth.py:552-565`)
4. **Password history** prevents reuse of last 5 passwords
5. **Account lockout** after 5 failed attempts with configurable duration
6. **httpOnly, SameSite cookies** for refresh tokens (`auth.py:44-61`)
7. **Comprehensive security headers** middleware (HSTS, CSP, X-Frame-Options, etc.)
8. **Input validation module** with XSS, SQLi, and path traversal detection
9. **CORS validation** blocks wildcards and enforces HTTPS in production
10. **Sensitive endpoint cache prevention** (no-store headers on PII endpoints)
11. **Production validators** that enforce PII encryption and HTTPS CORS origins
12. **Security event logging** for authentication events
13. **Forgot-password** returns generic messages to prevent email enumeration

---

## Attack Priority (What Gets Exploited First)

If a malicious actor targets this system, the likely attack chain is:

1. **C1 - Auth bypass** - If the auth import can be disrupted, instant SUPER_ADMIN
2. **H3 - User enumeration** - Build a list of valid emails via `/check-duplicate`
3. **H1 - Brute force login** - No effective rate limiting on login endpoint
4. **H2 - IDOR via library cards** - Predictable card numbers enable account access
5. **C2 - SQL injection** - If query_analyzer endpoint is reachable, full DB access
6. **M3 - Path traversal** - Upload malicious files to escape storage directory

---

## Remediation Priority

1. **IMMEDIATE**: Remove auth fallback in `dependencies.py` (C1)
2. **IMMEDIATE**: Re-enable rate limiting or confirm CategoryRateLimitMiddleware covers auth (H1)
3. **HIGH**: Fix path traversal in storage service (M3)
4. **HIGH**: Replace `random` with `secrets` for library cards (H2)
5. **HIGH**: Parameterize SQL in query_analyzer.py (C2)
6. **HIGH**: Hash verification tokens (H5)
7. **MEDIUM**: Fix user enumeration in registration/check-duplicate (H3)
8. **MEDIUM**: Validate Stripe OAuth state and URL-encode redirect params (H4)
9. **MEDIUM**: Add auth to database health endpoint (M1)
10. **MEDIUM**: Fix storage path traversal bypass (M3)
