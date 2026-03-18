# Technical Debt Audit — 2026-03-18

Comprehensive audit of TODOs, FIXMEs, HACKs, and temporary workarounds in the L30 codebase.

## CRITICAL — Actual Time Bombs

### 1. Rate Limiting Globally Disabled
- **File**: `backend/app/core/rate_limit.py:29`
- **Code**: `enabled=False,  # Temporarily disabled`
- **Risk**: Every API endpoint is unprotected against abuse. No env-var toggle or deployment guard — just a hardcoded `False`. A single script can take down the API.
- **Note**: CLAUDE.md states this is intentional for testing. Must be re-enabled before production.

### 2. All Security/Emergency Hardware APIs Are Mocks
- **File**: `backend/app/services/security_integration_service.py:530-571`
- **Affected**: Cameras, door locks, alarms, emergency lights, PA system, HVAC, visitor management
- **Code**: All 7 methods return `True` with a fake 100ms delay
- **Risk**: If someone triggers a panic alert or emergency lockdown, nothing actually happens. Building security is a no-op.

### 3. SIP2 Terminal Auth Bypass
- **File**: `backend/app/services/sip2/service.py:379-387`
- **Code**: `if not self._terminal_password: return True`
- **Risk**: If no `SIP2_TERMINAL_PASSWORD` env var is set, any client can connect and perform circulation operations (checkout, checkin, patron lookup). No warning logged.

### 4. MetisLib Defaults to Mock Mode
- **File**: `backend/app/core/config.py:184`
- **Code**: `metislib_mock: bool = Field(default=True, alias="METISLIB_MOCK")`
- **Risk**: Entire ebook platform (checkout, borrowing, returns) runs against fake data unless explicitly overridden. A deployment that forgets `METISLIB_MOCK=false` silently fakes all ebook operations.

## HIGH — Lying to Users

### 5. Community Pulse Widget Returns Hardcoded Fake Data
- **File**: `backend/app/api/v1/stats.py:14-37`
- **Detail**: Homepage widget shows "47 checkouts today", hardcoded popular book, fabricated reading challenge numbers. `get_db` is imported but unused.

### 6. POD Service Uses Fake Lulu IDs
- **File**: `backend/app/services/pod_service.py:117-119`
- **Code**: `tc.lulu_printable_id = f"lulu_{tc.ebook_id}_{tc.id}"`
- **Risk**: Print-on-demand orders appear to succeed but nothing gets printed or shipped.

### 7. Analytics Reports Return Placeholder Paths
- **File**: `backend/app/services/indie_analytics_service.py:422-437`
- **Risk**: Author analytics (JSON export, PDF reports) generate fake file paths. Authors get empty/nonexistent files.

### 8. Email Delivery Verification Always Returns None
- **File**: `backend/app/core/email.py:1145-1156`
- **Risk**: Cannot verify whether any notification email was actually delivered. SendGrid webhook handler stores nothing.

## MEDIUM — Incomplete Features Masquerading as Complete

### 9. Discovery Service Popularity = Random
- **File**: `backend/app/services/discovery_service.py:416-417`
- **Detail**: "Trending" and "popular" recommendations are random samples, not based on actual checkout/download counts.

### 10. Demo Router Active in Production
- **File**: `backend/app/main.py:110,513`
- **Risk**: `/api/v1/demo/` endpoint registered with no environment gate. Anyone can create demo tenants and users.

### 11. 20+ Routers Disabled
- **File**: `backend/app/api/v1/__init__.py`
- **Detail**: Compliance, favorites, learning, study rooms, volunteer management, and more are commented out with `# DISABLED` tags.

### 12. CIPA Compliance Policy is Hardcoded HTML
- **File**: `backend/app/api/v1/cipa_compliance.py:216-217`
- **Risk**: Internet safety policy can't be updated without a code deploy. Compliance risk for E-Rate requirements.

## LOW — Normal Tech Debt (Stub Implementations)

| File | What's Stubbed |
|------|---------------|
| `backend/app/services/closure_management_service.py` | SMS, email, and calendar sync notifications |
| `backend/app/services/event_marketing_service.py` | Social media posting, email campaigns, analytics |
| `backend/app/services/end_of_day_service.py` | Cash drawer reconciliation, daily report generation |
| `backend/app/services/attendance_service.py` | Occupancy sensor integration |
| `backend/app/services/compliance_deadline_scheduler.py` | External compliance API integration |
| `backend/app/services/interlibrary_loan_service.py` | ILL protocol communication |
| `backend/app/services/book_club_service.py` | Reading progress sync |

## Summary

| # | Issue | Severity | Failure Mode |
|---|-------|----------|-------------|
| 1 | Rate limiting disabled | **Critical** | One script takes down the API |
| 2 | Security hardware mocks | **Critical** | Emergency lockdown does nothing |
| 3 | SIP2 open auth | **Critical** | Unauthenticated terminal access |
| 4 | MetisLib mock default | **Critical** | Ebook ops silently fake |
| 5 | Fake homepage stats | **High** | Users see fabricated data |
| 6 | Fake POD orders | **High** | Print orders disappear |
| 7 | Fake analytics reports | **High** | Authors get empty files |
| 8 | No email verification | **Medium** | Can't confirm notifications sent |
| 9 | Random "trending" | **Medium** | Recommendations meaningless |
| 10 | Demo router in prod | **Medium** | Anyone can create accounts |

**Items 1–4 are genuine time bombs** — they fail silently, look like they work, and will cause real harm the moment they matter.
