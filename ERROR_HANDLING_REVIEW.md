# Error Handling Review Report

## Summary

This review analyzed error handling across the Little Schitt Creek Library System application, covering API consistency, unhandled exceptions, Redis degradation, circulation edge cases, file uploads, and external service timeouts.

**Overall Assessment: GOOD** - The application has comprehensive error handling in most areas with a few improvements needed.

---

## 1. API Endpoint Error Response Consistency

### Current State: GOOD

The application uses **global exception handlers** in `main.py:50-127` that ensure consistent error responses:

```python
{
    "error": {
        "code": "HTTP_{status_code}" | "VALIDATION_ERROR" | "INTERNAL_ERROR",
        "message": "...",
        "request_id": "...",
        "details": [...]  # for validation errors only
    }
}
```

**Strengths:**
- All HTTP exceptions are wrapped with consistent structure
- Request ID tracking for debugging
- Validation errors include field-level details
- Internal errors logged to Sentry and don't leak implementation details

**Minor Inconsistencies Found:**
- Some endpoints return `{"ok": True, "message": "..."}` (e.g., `circulation.py:1071`)
- Others return `{"success": True, "message": "..."}` (e.g., `indie_ebooks.py:416`)

**Recommendation:** Standardize success response format across all endpoints.

---

## 2. Unhandled Exceptions

### Current State: GOOD

The global exception handler in `main.py:96-127` catches all unhandled exceptions and:
- Logs full context with request ID, path, method, error type
- Reports to Sentry
- Returns generic "An unexpected error occurred" message

**No unhandled exceptions that could crash the server were found.**

**Background Job Protection:**
- Scheduler jobs in `scheduler_service.py` wrap operations in try-except and re-raise after logging (`lines 133-135, 218-220, 297-299`)
- APScheduler configuration uses `misfire_grace_time` for resilience

---

## 3. Redis Graceful Degradation

### Current State: GOOD

**Cache Module (`cache.py`):**
- All operations wrap Redis calls in try-except
- Returns `None` on errors instead of failing
- Logs warnings for debugging

**Security Module (`security.py`):**
- Uses **fail-closed** pattern for token blacklist (lines 98-111)
- When Redis unavailable, `is_token_blacklisted()` returns `True` (denies access)
- This prioritizes security over availability

**Services with Redis:**
- `recommendation_service.py`: Graceful fallback when Redis unavailable
- `trending_service.py`: Cache misses logged, continues without cache

**Note:** The fail-closed pattern in security.py means users will be logged out when Redis is unavailable - this is intentional for security.

---

## 4. Circulation Logic Edge Cases

### Current State: GOOD with one issue

**Race Condition Protection:**
All circulation operations use `SELECT FOR UPDATE` to prevent race conditions:
- `check_checkout_limit()` - lines 203-228
- `check_hold_limit()` - lines 231-257
- Checkout creation - line 503
- Hold placement - lines 871-917
- Renewal - lines 1081-1127

**Overdue Items:**
- `check_and_create_overdue_fine()` handles partial days, grace periods
- Fine updates prevent overwriting partially paid fines
- Reading minutes alternative for specific user roles

**Max Holds/Checkouts:**
- Role-based limits enforced with descriptive error messages
- User-friendly messages explain how to resolve the issue

**Lost Items:**
- `lost_item_service.py` handles lost item processing
- Errors are collected per-item, not failing the batch

**Issue Found: Duplicate Function Definition**
`process_expired_holds()` is defined twice in `circulation.py`:
- Lines 63-132: First definition (uses `datetime.now()` without timezone)
- Lines 372-453: Second definition (uses `utc_now()`)

The second definition overrides the first. This could cause issues if the first definition was intended to be used.

---

## 5. File Upload Error Handling

### Current State: EXCELLENT

**Multi-layer validation in `indie_ebooks.py:320-424`:**
1. File type and size validation
2. Virus/malware scanning with user-friendly error messages
3. Proper cleanup on failure

**Virus Scanner (`virus_scanner.py`):**
- Magic bytes validation
- Known malware hash checking
- Heuristic pattern detection
- ClamAV integration with graceful fallback
- Fail-closed behavior (`fail_on_error=True` by default)

**Error Messages:**
- Clear, actionable messages for each scan result type
- No internal details exposed to users

---

## 6. Timeout Handling on External Service Calls

### Current State: MOSTLY GOOD - One Issue Found

**Services with Proper Timeouts:**
| Service | Timeout | Location |
|---------|---------|----------|
| Google Books API | 10s | `google_books_fetcher.py:22` |
| Ollama Service | 5s (health), 10s (list), 120s (generate) | `ollama_service.py` |
| Cover Service | 5s | `cover_service.py:27` |
| Acquisition External | 10s | `acquisition_external.py:46,88` |
| AI Settings | 10s-120s | `ai_settings.py` |

**Issue Found: Missing Timeout in Email Service**

`email.py:70` creates `httpx.AsyncClient()` without a timeout:

```python
async with httpx.AsyncClient() as client:  # NO TIMEOUT!
    response = await client.post(
        "https://api.sendgrid.com/v3/mail/send",
        ...
    )
```

**Risk:** If SendGrid is slow or unresponsive, the request could hang indefinitely, potentially causing:
- Request timeouts for users
- Worker process starvation
- Memory leaks from accumulated connections

---

## Recommendations

### High Priority

1. **Add timeout to email service** (`core/email.py:70`):
   ```python
   async with httpx.AsyncClient(timeout=30.0) as client:
   ```

2. **Remove duplicate `process_expired_holds` function** in `circulation.py`

### Medium Priority

3. **Standardize success response format** - Choose either `{"ok": True}` or `{"success": True}`

### Low Priority

4. **Add timezone to first `process_expired_holds` definition** (if keeping it):
   ```python
   now = datetime.now(timezone.utc)  # instead of datetime.now()
   ```

---

## Files Reviewed

- `backend/app/main.py` - Global exception handlers
- `backend/app/core/cache.py` - Redis caching
- `backend/app/core/security.py` - Token blacklist
- `backend/app/core/email.py` - Email service
- `backend/app/api/v1/circulation.py` - Circulation logic
- `backend/app/api/v1/auth.py` - Authentication
- `backend/app/api/v1/indie_ebooks.py` - File uploads
- `backend/app/services/virus_scanner.py` - Malware scanning
- `backend/app/services/scheduler_service.py` - Background jobs
- `backend/app/services/google_books_fetcher.py` - External API
- `backend/app/services/ollama_service.py` - AI service
- Multiple other API endpoint files

---

*Review completed: 2026-01-27*
