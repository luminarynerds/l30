# LSC Sensitive Data Exposure Security Audit

**Date:** 2026-01-31
**Auditor:** Claude Code Security Scan
**Scope:** PII encryption, password handling, hardcoded secrets, error messages, cookie security

---

## Executive Summary

| Category | Status | Severity |
|----------|--------|----------|
| PII Encryption | NOT IMPLEMENTED | **CRITICAL** |
| Password Security | PARTIAL ISSUE | **HIGH** |
| Hardcoded Secrets | SECURE | LOW |
| Error Message Exposure | VULNERABLE | **HIGH** |
| Cookie Security | SECURE | LOW |

---

## CRITICAL Findings

### 1. PII Encryption Not Implemented

**Severity:** CRITICAL
**Status:** Infrastructure exists but NOT integrated

The codebase has encryption infrastructure (`backend/app/core/encryption.py`) with:
- `encrypt_pii()` / `decrypt_pii()` functions
- `EncryptedPIIField` descriptor
- `PII_ENCRYPTION_ENABLED` configuration flag

However, **none of these are being used**. All PII is stored in plaintext:

| Field | Model | Storage |
|-------|-------|---------|
| `phone` | User | Plaintext |
| `address` | User | Plaintext |
| `date_of_birth` | User | Plaintext |
| `parental_consent_email` | User | Plaintext |
| `emergency_contact_phone` | User | Plaintext |
| `delivery_address` | Homebound | Plaintext |
| `contact_phone` | Homebound | Plaintext |
| `recipient_phone` | SMS | Plaintext |

**Evidence** (`backend/app/api/v1/auth.py:217-218`):
```python
user = User(
    phone=user_in.phone,        # Direct plaintext assignment
    address=user_in.address,    # No encryption applied
)
```

**Compliance Impact:**
- GDPR Article 32 violation (encryption at rest required)
- CCPA Section 1798.100 violation (reasonable security measures)
- COPPA violation (children's data like `date_of_birth`)

**Remediation:**
1. Integrate `encrypt_pii()` calls in User creation endpoints
2. Migrate database columns to support encrypted data sizes
3. Set `PII_ENCRYPTION_ENABLED=true` in production

---

### 2. Reset Token Stored in Plaintext

**Severity:** HIGH
**Location:** `backend/app/api/v1/staff_patrons_account.py:235-236`

```python
patron.reset_token = reset_token  # VULNERABLE - plain text storage
patron.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=24)
```

**Correct implementation exists elsewhere** (`auth.py:515`):
```python
user.reset_token = hash_reset_token(reset_token)  # Properly hashed
```

**Impact:** Database compromise enables full account takeover via unhashed reset tokens.

**Remediation:** Change line 235 to:
```python
patron.reset_token = hash_reset_token(reset_token)
```

---

## HIGH Severity Findings

### 3. Exception Details Exposed in API Responses

**Severity:** HIGH
**Instances Found:** 90+

Raw exception strings (`str(e)`) are returned directly to API clients:

| File | Lines |
|------|-------|
| `makerspace.py` | 204, 341, 396, 601, 629 |
| `homebound_deliveries.py` | 81, 276, 304, 549, 577, 631, 822, 872 |
| `homebound_applications.py` | 75, 246, 294, 458 |
| `homebound_volunteers.py` | 62, 298, 535 |
| `streaming.py` | 456, 490, 522, 528, 534, 560, 636, 672, 696 |
| `sms.py` | 150, 188 |
| `auth.py` | 134, 206, 599, 805 |
| `acquisition.py` | 267 |
| `indie_lending.py` | 65, 142 |

**Vulnerable Pattern:**
```python
except Exception as e:
    raise HTTPException(status_code=400, detail=str(e))  # VULNERABLE
```

**Risk:** Exposes database schema, file paths, internal error codes, and SQL snippets to attackers.

**Remediation:** Replace with generic messages:
```python
except Exception as e:
    logger.error(f"Operation failed: {e}")  # Log internally
    raise HTTPException(status_code=400, detail="Operation failed. Please try again.")
```

---

### 4. PII (Email Addresses) Logged

**Severity:** MEDIUM-HIGH
**Locations:**

- `backend/app/api/v1/auth.py:233`
  ```python
  logger.warning(f"Failed to send verification email to {user.email}: {e}")
  ```

- `backend/app/api/v1/auth.py:531`
  ```python
  logger.warning(f"Failed to send password reset email to {user.email}: {e}")
  ```

- `backend/app/api/v1/privacy.py:381, 769, 858, 902`

**Impact:** User email addresses combined with error context in logs expose user activity patterns.

**Remediation:** Use user IDs instead:
```python
logger.warning(f"Failed to send verification email to user_id={user.id}: {e}")
```

---

## MEDIUM Severity Findings

### 5. Database Schema Exposure in Code Logic

**Severity:** MEDIUM
**Location:** `backend/app/api/v1/organization_features.py:66-79`

```python
except ProgrammingError as e:
    if "organization_features" in str(e) or "relation" in str(e).lower():
```

Checking exception messages for table names reveals database schema structure.

**Remediation:** Use specific exception types or error codes.

---

### 6. Password Validation Details Exposed

**Severity:** MEDIUM
**Location:** `backend/app/api/v1/auth.py:203-206`

```python
except PasswordValidationError as e:
    raise HTTPException(status_code=400, detail=str(e))
```

**Impact:** Detailed password policy messages could help attackers craft targeted password attacks.

**Remediation:** Return generic message:
```python
raise HTTPException(status_code=400, detail="Password does not meet requirements")
```

---

## Secure Findings (LOW Severity)

### 7. Hardcoded Secrets - SECURE

**Status:** No issues found

- All secrets use environment variables via Pydantic config
- `.env.example` contains only placeholders
- Docker Compose uses `${...}` variable substitution
- Automated secret scanning via GitHub workflow (`secrets-scan.yml`)
- Test files use clearly marked test-only values

---

### 8. Cookie Security - SECURE

**Status:** Properly configured

| Attribute | Value | Status |
|-----------|-------|--------|
| `httpOnly` | `True` | XSS Protection |
| `secure` | `True` (production) | HTTPS Only |
| `sameSite` | `"lax"` | CSRF Protection |
| `path` | `/api/v1/auth` | Restricted |
| `max_age` | 7 days | Appropriate |

CORS correctly configured with `allow_credentials=True`.
Frontend uses `credentials: 'include'` for cookie transmission.

---

### 9. Password Hashing - SECURE

**Status:** Properly implemented

- BCrypt via `passlib` library
- Strong validation (8+ chars, digits, common password blocklist)
- Password history prevents reuse of last 5 passwords
- Account lockout after 5 failed attempts (30-min duration)
- Passwords never returned in API responses
- No passwords logged anywhere

---

## Remediation Priority Matrix

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| P0 | PII encryption integration | High | Critical compliance |
| P0 | Hash staff reset tokens | Low | Account takeover prevention |
| P1 | Remove `str(e)` from responses | Medium | Information disclosure |
| P2 | Remove emails from logs | Low | Privacy improvement |
| P3 | Generic password validation errors | Low | Security hardening |

---

## Files Requiring Modification

### Critical Priority
- `backend/app/api/v1/auth.py` - PII encryption in registration
- `backend/app/api/v1/users.py` - PII encryption in user management
- `backend/app/api/v1/staff_patrons_account.py:235` - Hash reset token
- `backend/app/models/user.py` - Column size changes for encryption

### High Priority
- `backend/app/api/v1/makerspace.py`
- `backend/app/api/v1/homebound_deliveries.py`
- `backend/app/api/v1/homebound_applications.py`
- `backend/app/api/v1/homebound_volunteers.py`
- `backend/app/api/v1/streaming.py`
- `backend/app/api/v1/sms.py`
- `backend/app/api/v1/acquisition.py`
- `backend/app/api/v1/indie_lending.py`

---

## Conclusion

The LSC codebase has strong foundations in certain areas (cookie security, password hashing, secret management) but has critical gaps in PII encryption implementation and error message handling. The encryption infrastructure exists and is documented, but the actual integration into data flows was never completed, leaving sensitive user data exposed in plaintext.

Immediate action is required on the CRITICAL and HIGH severity findings before production deployment.
