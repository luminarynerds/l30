# Edge Cases & User Pain Analysis

## Target Persona: Multi-Branch Library Director During Summer Reading

The most demanding legitimate user is a library system director overseeing 3-5
branches during summer reading season (June-August), relying on LSC for
circulation, onboarding, leaderboards, notifications, staff scheduling, and
community engagement simultaneously.

---

## Critical Issues (Week-One Failures)

### 1. Notifications Report Success but Deliver Nothing

**Files:**
- `backend/app/services/card_delivery_service.py:102` - SMS card delivery logs intent, returns `True`, sends nothing
- `backend/app/services/notifications/sms_sender.py:57` - Hold-ready SMS same pattern
- `backend/app/services/notifications/push_sender.py:40` - Push notifications stubbed

**Impact:** Patrons never receive hold-ready texts. System reports success so
staff can't diagnose. Holds expire uncollected. Director promised SMS
notifications to board; trust collapses immediately.

**Severity:** P0 - Core functionality that actively misleads users.

---

### 2. Leaderboard Rankings Unstable Under Concurrent Load

**File:** `backend/app/services/leaderboard_service.py`

| Line(s) | Issue |
|---------|-------|
| 159-257 | `calculate_rankings` does full delete-then-rewrite; readers see empty leaderboard mid-recalculation |
| 234-235 | Previous rank / rank change are TODO stubs - kids can't see movement |
| 331 | `archive_history` uses `limit=9999` - unbounded memory on large programs |
| 496 | Age group filter is `pass` - age-bracket leaderboards show all ages together |

**Impact:** Summer reading with 500+ kids. An 8-year-old competes against a
17-year-old. Parents complain. Leaderboard flickers empty during peak hours.
No rank-change data means zero motivational value.

**Severity:** P1 - Feature exists but delivers wrong results.

---

### 3. Onboarding Fakes Critical Steps

**File:** `backend/app/services/patron_onboarding_service.py`

| Line(s) | Issue |
|---------|-------|
| 27-59 | `auto_enroll_summer_reading` returns True but writes no enrollment record |
| 95-131 | Address validation does basic `.title()` casing only, no USPS/geocoding |
| 134-172 | `get_address_suggestions` returns hardcoded Springfield, IL for all input |

**Impact:** Staff believe new patrons are enrolled in summer reading; they
aren't. Duplicate patron records from inconsistent address normalization.
Address autocomplete is useless for data entry speed.

**Severity:** P1 - Broken onboarding workflow during highest-traffic period.

---

### 4. WebSocket Broadcast Scales Linearly

**File:** `backend/app/core/websocket.py:281-327`

`broadcast()` sends to each connection sequentially with `await send_json()`.
A single slow client blocks delivery to everyone behind it. The global
`asyncio.Lock` serializes all connect/disconnect/broadcast operations.

**Impact:** With 200+ concurrent connections during busy hours, catalog update
notifications stall. Real-time hold alerts arrive late or time out.

**Severity:** P2 - Degrades under realistic multi-branch load.

---

### 5. Circulation Fine Processing Silently Fails

**File:** `backend/app/api/v1/circulation.py` (lines 308, 365, 454, 1205)

Four identical `except Exception` blocks catch all errors, log them, and
continue. A database constraint failure on one patron rolls back the entire
fine batch but the system reports completion.

**Impact:** End-of-day processing claims success while fines are missing.
Month-end financial reports don't reconcile. Staff has no visibility into
partial failures.

**Severity:** P2 - Financial accuracy risk.

---

### 6. Rate Limits Block Shared Workstations

**File:** `backend/app/core/rate_limit_config.py`

| Category | Read/min | Write/min | Breaks When... |
|----------|----------|-----------|-----------------|
| Circulation | 60 | 30 | 2-3 staff sharing one desk during rush (1 checkout every 2s hits limit) |
| Reports | 30 | 10 | Director pulling reports for board meeting (locked out after 10 exports) |
| Auth | 30 read / 10 write | - | Staff shift change with 15+ people logging in simultaneously |

Rate limits are per-IP, not per-user. A NAT'd branch with one public IP treats
all staff as a single client.

**Impact:** Front desk gets HTTP 429 mid-checkout rush. Director locked out of
reports during board prep.

**Severity:** P2 - Legitimate workflows trigger rate limiting.

---

### 7. Redis Failure Cascades Through All Services

**Files:**
- `backend/middleware/rate_limiter.py` - Rate limiting passes all traffic when Redis is down
- `backend/app/core/resource_limits_config.py:190-202` - Distributed locks require Redis
- Permission cache backed by Redis

**Impact:** Redis outage simultaneously disables rate limiting (security gap),
breaks distributed locks (data corruption risk), and forces all auth checks to
hit the database (potential cascade failure).

**Severity:** P2 - Single point of failure for multiple critical subsystems.

---

## Recommended Fix Priority

1. **Notifications**: Either integrate a real SMS provider or change return
   values to `False` and surface "not configured" errors to staff UI
2. **Leaderboard age filtering**: Implement the `age_group` WHERE clause
   (currently `pass`) and fix delete-then-rewrite race condition
3. **Onboarding enrollment**: Make `auto_enroll_summer_reading` actually create
   database records or remove the auto-enroll claim from the UI
4. **Rate limit tuning**: Add per-user (not just per-IP) rate limiting, raise
   circulation write limits for staff roles
5. **Broadcast performance**: Batch WebSocket sends with `asyncio.gather()`
   instead of sequential awaits
6. **Fine processing**: Return partial-failure details instead of
   catching-and-continuing silently
7. **Redis resilience**: Add local fallback cache for permissions; fail-closed
   on rate limiting during Redis outage
