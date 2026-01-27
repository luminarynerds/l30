# Pre-Deployment Security Checklist
**Date:** 2026-01-27
**Status:** CRITICAL ISSUES IDENTIFIED - DO NOT DEPLOY

---

## BLOCKING ISSUES (MUST FIX)

### Critical Issue #1: Async Context Blocking
- [ ] **File:** `/opt/lsc/backend/app/core/timezone_utils.py` (Line 136)
- [ ] **Task:** Convert `get_branch_timezone()` to async function
- [ ] **Change:** Replace `db.query()` with `await db.execute()` + `select()`
- [ ] **Test:** Verify concurrent requests don't timeout
- [ ] **Estimated Time:** 15 minutes

### Critical Issue #2: Datetime Timezone Handling
- [ ] **Files:** 20+ files (see list below)
- [ ] **Task:** Global find/replace for all datetime handling
- [ ] **Changes:**
  - [ ] Replace `datetime.now()` → `datetime.now(timezone.utc)`
  - [ ] Replace `datetime.utcnow()` → `datetime.now(timezone.utc)`
  - [ ] Add `from datetime import timezone` imports
- [ ] **Locations to fix:**
  - [ ] `/opt/lsc/backend/app/api/v1/circulation.py` (Line 75 - critical)
  - [ ] `/opt/lsc/backend/app/api/v1/ai_tools.py` (multiple)
  - [ ] `/opt/lsc/backend/app/api/v1/announcements.py` (multiple)
  - [ ] `/opt/lsc/backend/app/api/v1/strategic.py` (multiple)
  - [ ] `/opt/lsc/backend/app/api/v1/health.py` (multiple)
  - [ ] `/opt/lsc/backend/app/api/v1/board/voting.py` (critical)
  - [ ] `/opt/lsc/backend/app/api/v1/board/documents.py` (Line 81)
  - [ ] Other files as found via grep
- [ ] **Test:** All datetime comparisons with UTC values
- [ ] **Estimated Time:** 1-2 hours

### High Severity Issue #3: Unsafe setattr() Pattern
- [ ] **Primary File:** `/opt/lsc/backend/app/api/v1/auth.py` (Lines 852-858)
- [ ] **Affected Files:** 20+ endpoints (see full report)
- [ ] **Task:** Replace blind setattr() with whitelist approach
- [ ] **Implementation:**
  ```python
  ALLOWED_FIELDS = {'first_name', 'last_name', 'phone', 'address'}
  for field in ALLOWED_FIELDS:
      if field in update_data:
          setattr(obj, field, update_data[field])
  ```
- [ ] **Files to update (priority order):**
  - [ ] `/opt/lsc/backend/app/api/v1/auth.py:855`
  - [ ] `/opt/lsc/backend/app/api/v1/users.py` (related to issue #6)
  - [ ] `/opt/lsc/backend/app/api/v1/acquisition.py`
  - [ ] `/opt/lsc/backend/app/api/v1/acquisition_po.py`
  - [ ] `/opt/lsc/backend/app/api/v1/ai_tools.py`
  - [ ] `/opt/lsc/backend/app/api/v1/announcements.py`
  - [ ] `/opt/lsc/backend/app/api/v1/catalog.py`
  - [ ] All others in report
- [ ] **Test:** Verify users cannot modify protected fields
- [ ] **Estimated Time:** 2 hours

### High Severity Issue #4: Hold Position Race Condition
- [ ] **File:** `/opt/lsc/backend/app/api/v1/circulation.py` (Lines 88-99)
- [ ] **Task:** Replace loop-based position decrements with atomic UPDATE
- [ ] **Implementation:**
  ```python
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
- [ ] **Test:** Run concurrent hold expiration tests
- [ ] **Estimated Time:** 30 minutes

### High Severity Issue #5: Authorization String Hardcoding
- [ ] **File:** `/opt/lsc/backend/app/api/v1/board/documents.py` (Lines 51, 70)
- [ ] **Task:** Replace string hardcoding with enum and dependency injection
- [ ] **Implementation:**
  ```python
  from .dependencies import require_staff

  @router.post("/documents")
  async def upload_document(
      document: BoardDocumentCreate,
      current_user: User = Depends(require_staff),  # Use dependency
      db: AsyncSession = Depends(get_db),
  ):
  ```
- [ ] **Test:** Verify authorization checks work with enum
- [ ] **Estimated Time:** 30 minutes

### High Severity Issue #6: Role Escalation Bypass
- [ ] **File:** `/opt/lsc/backend/app/api/v1/users.py` (Lines 167-195)
- [ ] **Task:** Add protection against demotion of SUPER_ADMIN users
- [ ] **Implementation:**
  ```python
  if "role" in update_data:
      if user.role == UserRole.SUPER_ADMIN:
          if admin_user.role != UserRole.SUPER_ADMIN:
              raise HTTPException(
                  status_code=403,
                  detail="Cannot modify SUPER_ADMIN user"
              )
  ```
- [ ] **Test:** Verify SUPER_ADMIN cannot be demoted by non-SUPER_ADMIN
- [ ] **Estimated Time:** 30 minutes

### High Severity Issue #7: Board Voting Datetime
- [ ] **File:** `/opt/lsc/backend/app/api/v1/board/voting.py`
- [ ] **Task:** Fix datetime comparisons (same as Issue #2)
- [ ] **Change:** Replace `datetime.utcnow()` and `.replace(tzinfo=None)`
- [ ] **Test:** Verify voting periods open/close at correct times
- [ ] **Estimated Time:** 30 minutes (included in Issue #2)

---

## MEDIUM PRIORITY FIXES (Before Go-Live)

- [ ] **Issue #8:** Add pagination offset limits
  - [ ] File: `/opt/lsc/backend/app/api/v1/users.py` and similar
  - [ ] Add: `MAX_OFFSET = 100000` check
  - [ ] Time: 30 minutes

- [ ] **Issue #10:** Disable API docs in production
  - [ ] File: `/opt/lsc/backend/app/main.py` (Lines 38-44)
  - [ ] Change: `docs_url=None if settings.environment == "production" else "/docs"`
  - [ ] Change: `redoc_url=None if settings.environment == "production" else "/redoc"`
  - [ ] Time: 10 minutes

---

## TESTING REQUIREMENTS

### Unit Tests to Add
- [ ] Test timezone-aware datetime comparisons
- [ ] Test hold position updates under concurrent load
- [ ] Test role escalation prevention
- [ ] Test setattr() whitelist enforcement
- [ ] Test pagination offset limits

### Integration Tests
- [ ] Load test with 100+ concurrent requests
- [ ] Verify no event loop blocking in timezone_utils
- [ ] Test hold expiration with simultaneous triggers
- [ ] Test user privilege escalation attempts

### Security Tests
- [ ] Attempt to modify protected fields via setattr()
- [ ] Attempt to escalate role via user update
- [ ] Attempt to demote SUPER_ADMIN
- [ ] Test pagination DOS attack
- [ ] Test voting period enforcement

---

## DEPLOYMENT CHECKLIST

### Pre-Deployment (72 hours before)
- [ ] All CRITICAL issues fixed and tested
- [ ] All HIGH issues fixed and tested
- [ ] Code review of all fixes
- [ ] Load testing completed
- [ ] Security tests passing

### 24 Hours Before
- [ ] Database migration tested
- [ ] Rollback plan documented
- [ ] Incident response team briefed
- [ ] Monitoring alerts configured
- [ ] Backup verified

### Deployment Day
- [ ] CRITICAL issue fixes reviewed once more
- [ ] Datetime handling verified in all locations
- [ ] Authorization checks spot-checked
- [ ] API docs disabled in production config
- [ ] Secrets properly configured (not in .env)
- [ ] Load balancer configured
- [ ] Database connection pooling verified

### Post-Deployment (First 24 Hours)
- [ ] Monitor error logs for datetime-related exceptions
- [ ] Monitor for unauthorized access attempts
- [ ] Check hold queue integrity
- [ ] Verify voting functionality
- [ ] Test user profile updates don't modify protected fields

---

## SIGN-OFF

**Security Review Completed By:**
- Date: 2026-01-27
- Critical Issues Found: **YES - DO NOT DEPLOY YET**
- Recommended Action: **FIX ALL CRITICAL AND HIGH ISSUES BEFORE DEPLOYMENT**

**Estimated Total Fix Time:** 5-7 hours

**Next Steps:**
1. Assign developer to fix CRITICAL #1 (async issue)
2. Assign developer to fix CRITICAL #2 (datetime issue)
3. Assign developer to fix HIGH #3-7 issues
4. Run comprehensive test suite
5. Conduct final security review
6. Schedule deployment after all fixes verified

---

## REFERENCES

- **Full Report:** `/opt/lsc/SECURITY_SCAN_2026-01-27.md`
- **Quick Fix Guide:** `/opt/lsc/CRITICAL_FIXES_REQUIRED.txt`
- **This Checklist:** `/opt/lsc/PRE_DEPLOYMENT_SECURITY_CHECKLIST.md`
