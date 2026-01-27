# Privacy and Compliance Review Report
## LSC Library System

**Review Date:** January 27, 2026
**Reviewer:** Automated Code Audit
**Scope:** Data privacy, COPPA, GDPR readiness, data retention, API security

---

## Executive Summary

The LSC Library system has foundational privacy controls in place but requires significant enhancements for full regulatory compliance. While sensitive data is protected in transit and logs are sanitized, there are critical gaps in encryption at rest, COPPA compliance mechanisms, automated data retention, and GDPR data subject rights implementation.

### Risk Assessment

| Area | Status | Risk Level |
|------|--------|------------|
| PII Encryption at Rest | **PARTIAL** | HIGH |
| COPPA Compliance | **MISSING** | HIGH |
| Data Retention Automation | **MISSING** | MEDIUM |
| GDPR Export/Deletion | **PARTIAL** | MEDIUM |
| Reading History Privacy | **IMPLEMENTED** | LOW |
| API Data Exposure | **GOOD** | LOW |
| Log Sanitization | **GOOD** | LOW |

---

## 1. Patron PII Protection and Encryption at Rest

### Current State

**PII Fields Stored:**
- `backend/app/models/user.py:26-40`: email, first_name, last_name, phone, address
- `backend/app/models/user.py:106`: ip_address (in RefreshToken)
- Reading logs, checkout history, fine records

**Encryption Status:**

| Layer | Status | Notes |
|-------|--------|-------|
| Passwords | **SECURE** | bcrypt hashed (`backend/app/core/security.py:23`) |
| In-Transit | **SECURE** | HTTPS enforced in production via Nginx |
| Database TLS | **DOCUMENTED** | `SECURITY.md:214-220` mentions enabling SSL but not enforced in code |
| Field-Level Encryption | **NOT IMPLEMENTED** | PII fields stored in plaintext |
| Backup Encryption | **DOCUMENTED** | `SECURITY.md:225-228` mentions AES-256-CBC but manual |

### Issues Identified

1. **No Field-Level Encryption** (`backend/app/models/user.py`)
   - Email, phone, address stored as plaintext
   - If database is compromised, all PII is immediately accessible

2. **Database Connection Not Enforcing SSL** (`backend/app/core/database.py:9-26`)
   - No `sslmode` parameter in connection configuration
   - Connection string allows non-encrypted connections

3. **IP Addresses Stored in RefreshToken** (`backend/app/models/user.py:106`)
   - IP addresses are PII under GDPR
   - Stored indefinitely without automatic cleanup

### Recommendations

```python
# HIGH PRIORITY: Add to database.py
if "postgresql" in settings.database_url.lower():
    engine_kwargs["connect_args"] = {
        "ssl": "require"  # Enforce SSL connections
    }
```

```python
# HIGH PRIORITY: Implement field-level encryption for sensitive PII
# Consider using sqlalchemy-utils EncryptedType or Fernet encryption
from sqlalchemy_utils import EncryptedType
from sqlalchemy_utils.types.encrypted.encrypted_type import AesEngine

phone = Column(EncryptedType(String, settings.encryption_key, AesEngine, 'pkcs5'))
address = Column(EncryptedType(Text, settings.encryption_key, AesEngine, 'pkcs5'))
```

---

## 2. COPPA Compliance (Child Patron Accounts)

### Current State

**Child Role Defined:** `backend/app/models/user.py:17`
```python
class UserRole(str, Enum):
    CHILD = "CHILD"  # Child role exists
```

**Child-Specific Features:**
- Reading minutes tracking (`reading_minutes_owed`, `reading_minutes_logged`)
- Read to Reduce program (`backend/app/api/v1/reading.py`)
- Gamification/badges for children

### Critical COPPA Gaps

1. **No Age Verification** - No `date_of_birth` field or age check during registration
2. **No Parental Consent Mechanism** - No parent/guardian linking or consent workflow
3. **No Parental Access Controls** - Parents cannot view/manage child accounts
4. **No Special Data Protection** - Child data treated same as adult data
5. **Children Can Self-Register** - No mechanism to prevent children under 13 from registering

### Missing Fields (Should Add to User Model)

```python
# backend/app/models/user.py - COPPA compliance fields
date_of_birth = Column(Date, nullable=True)  # Age verification
parent_guardian_id = Column(Integer, ForeignKey("users.id"), nullable=True)
parental_consent_given = Column(Boolean, default=False)
parental_consent_date = Column(DateTime(timezone=True), nullable=True)
consent_document_url = Column(String(500), nullable=True)  # Stored consent record
```

### Missing Workflows

1. **Registration for Minors:**
   - Detect if registrant is under 13 based on date_of_birth
   - Require parent/guardian email for consent
   - Send verifiable parental consent request
   - Block account until consent received

2. **Parent/Guardian Portal:**
   - View child's activity
   - Manage privacy settings
   - Request data deletion
   - Revoke consent

### Reference: `SECURITY.md:564-570` Acknowledges Gap
```markdown
### COPPA (If serving children under 13)
**Note:** Current system serves public library patrons (mixed ages)
**If Children Are Users:**
- Parental consent required for registration
- No collection of personal information beyond necessary
```

---

## 3. Data Retention Policies

### Current State

**Documented Policy** (`SECURITY.md:255-261`):
```
Active accounts: Keep indefinitely (patron chooses)
Inactive accounts: Archive after 3 years
Completed checkouts: 7 years (audit trail)
Fines/Payments: Indefinite (financial records)
```

### Implementation Status: **NOT IMPLEMENTED**

| Data Type | Documented Retention | Actual Implementation |
|-----------|---------------------|----------------------|
| Inactive accounts | 3 years → archive | **None** - kept forever |
| Completed checkouts | 7 years | **None** - kept forever |
| Reading logs | Not specified | **None** - kept forever |
| Session tokens | Token expiry | Expiry exists but old tokens not purged |
| Password history | 5 entries | **Implemented** (`security.py:37`) |
| Reading exports | 1 year | **Implemented** (`reading.py:560`) |

### Missing Implementation

1. **No Automated Cleanup Jobs** - No scheduled tasks to purge old data
2. **No Account Archival Process** - Inactive accounts remain with full data
3. **No Checkout History Purging** - All checkouts retained indefinitely
4. **Refresh Token Cleanup** - Expired/revoked tokens stay in database

### Recommendation: Add Data Retention Service

```python
# backend/app/services/data_retention_service.py
async def purge_expired_data(db: AsyncSession):
    """Run periodically via scheduler to enforce retention policies."""

    # Purge expired refresh tokens
    await db.execute(
        delete(RefreshToken).where(
            or_(
                RefreshToken.expires_at < utc_now() - timedelta(days=30),
                RefreshToken.revoked_at.isnot(None)
            )
        )
    )

    # Archive old checkouts (keep last 7 years)
    cutoff = utc_now() - timedelta(days=365*7)
    # Anonymize patron data but keep circulation stats

    # Deactivate accounts inactive for 3+ years
    three_years_ago = utc_now() - timedelta(days=365*3)
    # Mark inactive, notify, eventually purge
```

---

## 4. GDPR-Style Data Export/Deletion Capabilities

### Current State

#### Data Portability (Right to Access/Export)

**Partial Implementation:**
- `GET /api/v1/auth/me` - Returns user profile (`auth.py:808-811`)
- `POST /api/v1/reading/export` - Exports reading history (`reading.py:516-595`)

**Missing:**
- No comprehensive data export endpoint
- Cannot export checkout history, holds, fines, event registrations
- No machine-readable format (JSON export of all user data)

#### Right to Erasure (Deletion)

**Current Implementation:** `backend/app/api/v1/users.py:195-214`
```python
@router.delete("/{user_id}")
async def deactivate_user(user_id: int, ...):
    """Deactivate user account"""
    user.is_active = False  # SOFT DELETE ONLY
```

**Critical Gap:** This is soft-delete, not erasure. Data remains in database.

### SECURITY.md Claims vs Reality

**Claimed** (`SECURITY.md:263-278`):
```
PATCH /api/v1/users/{id}/delete-account
# System removes: Personal info, transaction history, passwords, tokens
```

**Reality:** This endpoint does not exist. Only soft-delete is implemented.

### Required Implementation

```python
# backend/app/api/v1/users.py - GDPR Data Subject Rights

@router.get("/me/export")
async def export_my_data(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """GDPR Article 20 - Data Portability. Export all user data as JSON."""
    return {
        "profile": UserResponse.model_validate(current_user).model_dump(),
        "checkouts": [c.to_dict() for c in await get_all_checkouts(current_user.id, db)],
        "holds": [h.to_dict() for h in await get_all_holds(current_user.id, db)],
        "fines": [f.to_dict() for f in await get_all_fines(current_user.id, db)],
        "reading_logs": [r.to_dict() for r in await get_reading_logs(current_user.id, db)],
        "favorites": [...],
        "event_registrations": [...],
        "exported_at": datetime.utcnow().isoformat()
    }

@router.delete("/me", response_model=MessageResponse)
async def delete_my_account(
    confirmation: str,  # Require "DELETE" to confirm
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """GDPR Article 17 - Right to Erasure. Permanently delete account and data."""
    if confirmation != "DELETE":
        raise HTTPException(400, "Must confirm with 'DELETE'")

    # Anonymize circulation records (keep for library statistics)
    await anonymize_user_history(current_user.id, db)

    # Delete PII
    await db.execute(delete(RefreshToken).where(RefreshToken.user_id == current_user.id))
    await db.execute(delete(PasswordHistory).where(PasswordHistory.user_id == current_user.id))
    await db.execute(delete(User).where(User.id == current_user.id))

    await db.commit()
    return {"message": "Account permanently deleted"}
```

---

## 5. Reading History Privacy Controls

### Current State: **WELL IMPLEMENTED**

**Privacy Setting:** `backend/app/models/user.py:60`
```python
track_reading_history = Column(Boolean, default=False, nullable=False)
```

**Key Points:**
- **Opt-in by default** (privacy-first approach)
- User can toggle via `PUT /api/v1/auth/me`
- History endpoint respects setting: `backend/app/api/v1/circulation.py:729`

```python
@router.get("/history", response_model=List[CheckoutResponse])
async def get_checkout_history(...):
    """Get current user's checkout history. Returns empty list if user has disabled history tracking."""
    if not current_user.track_reading_history:
        return []  # Privacy control enforced
```

### Minor Gap

**Checkout records still stored** even when `track_reading_history=False`. The setting only controls API visibility, not data storage. For true privacy:

```python
# Consider: When track_reading_history is False, anonymize returned checkout records
# after a grace period (e.g., 30 days post-return)
```

---

## 6. Sensitive Data Exposure in APIs and Logs

### API Response Security: **GOOD**

**User Response Schema** (`backend/app/schemas/user.py:45-57`):
```python
class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    library_card: str | None
    phone: str | None
    address: str | None
    email_verified: bool
    track_reading_history: bool
    created_at: datetime
    # NOTE: password_hash is NOT included - GOOD
```

**Verified Exclusions:**
- `password_hash` - Never in API responses
- `reset_token` - Never exposed
- `verification_token` - Never exposed
- `failed_login_attempts` - Not in user response

### Log Sanitization: **GOOD**

**Sensitive Fields Masked** (`backend/app/middleware/logging_middleware.py:17-51`):
```python
SENSITIVE_FIELDS = {
    "password", "new_password", "current_password", "old_password",
    "password_hash", "hashed_password",
    "token", "access_token", "refresh_token", "reset_token",
    "secret", "secret_key", "api_key",
    "credit_card", "card_number", "cvv", "ssn", "social_security",
    ...
}
```

**Query Parameters Masked** (`logging_middleware.py:54-66`):
```python
SENSITIVE_QUERY_PARAMS = {
    "token", "access_token", "refresh_token", "reset_token",
    "key", "api_key", "secret", "password", "code",
}
```

### Minor Issues

1. **Email in Logs** (`logging_middleware.py:49`):
   ```python
   # Note: email intentionally excluded - useful for debugging
   ```
   - Email is PII under GDPR; consider masking in production

2. **IP Address in Logs** (`logging_middleware.py:128`):
   ```python
   "client": request.client[0] if request.client else None,
   ```
   - IP addresses logged for all requests
   - Consider hashing or truncating for privacy

3. **Staff Reports Expose Patron PII** (`backend/app/api/v1/reports.py:131-132`):
   ```python
   "patron_name": c.user.full_name if c.user else None,
   "patron_email": c.user.email if c.user else None,
   ```
   - Appropriate for staff access but ensure role checking is enforced

---

## 7. Additional Security Observations

### Token Security: **GOOD**
- Access tokens: 15 minutes expiry
- Refresh tokens: 7 days, stored in httpOnly cookies
- Token blacklisting on logout via Redis
- Fail-closed on Redis unavailability (`security.py:111-122`)

### Password Security: **GOOD**
- bcrypt hashing with automatic salting
- Password history prevents reuse (last 5)
- Common password blocklist
- Account lockout after 5 failed attempts

### Session Management: **GOOD**
- Users can view active sessions (`GET /api/v1/auth/sessions`)
- Users can revoke individual sessions
- Device info and IP tracked per session

---

## Summary of Required Actions

### HIGH Priority (Regulatory Risk)

| Issue | Location | Effort |
|-------|----------|--------|
| Implement COPPA parental consent workflow | New feature | Large |
| Add field-level encryption for PII | `models/user.py` | Medium |
| Enforce database SSL connections | `core/database.py` | Small |
| Implement true account deletion (GDPR Art. 17) | `api/v1/users.py` | Medium |

### MEDIUM Priority (Compliance Best Practices)

| Issue | Location | Effort |
|-------|----------|--------|
| Implement data retention automation | New service | Medium |
| Add comprehensive data export endpoint | `api/v1/users.py` | Medium |
| Add age verification at registration | `api/v1/auth.py` | Small |
| Purge expired refresh tokens | Scheduler task | Small |

### LOW Priority (Enhancements)

| Issue | Location | Effort |
|-------|----------|--------|
| Hash/truncate IP in logs | `logging_middleware.py` | Small |
| Anonymize old checkout records | Scheduler task | Medium |
| Add consent management UI | Frontend | Medium |

---

## Compliance Checklist

### GDPR Readiness
- [x] Legitimate basis for processing (library services)
- [x] Privacy by default (reading history opt-in)
- [x] Data minimization (only necessary fields)
- [ ] Right to access (partial - needs full export)
- [ ] Right to erasure (not implemented)
- [ ] Right to portability (partial)
- [x] Security of processing (TLS, hashing)
- [ ] Data retention policies (documented but not automated)

### COPPA Readiness
- [ ] Age verification mechanism
- [ ] Parental consent workflow
- [ ] Parent/guardian access portal
- [ ] Special handling for child data
- [x] CHILD role defined in system

### General Data Protection
- [x] Passwords properly hashed (bcrypt)
- [x] Sensitive data masked in logs
- [x] API responses exclude sensitive fields
- [ ] PII encrypted at rest
- [x] TLS for data in transit
- [ ] Automated data purging

---

*This report identifies compliance gaps based on code analysis. Legal review recommended before production deployment.*
