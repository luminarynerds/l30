# Magic Numbers and Strings Audit Report

## Executive Summary

This audit identified numerous hardcoded magic numbers and string literals across the codebase that should be extracted into named constants or configuration values. The findings are organized by category and impact level.

---

## CRITICAL FINDINGS (High Impact - Used Multiple Times)

### 1. Timeout and Delay Values

**Pattern**: Hardcoded milliseconds for UI timeouts and API delays

| Value | Occurrences | Files | Issue |
|-------|-------------|-------|-------|
| `5000` | 18+ | `frontend/e2e/*.spec.ts`, `frontend/tests/e2e/end-of-day.spec.ts` | E2E test timeout repeated 18 times |
| `2000` | 15+ | `frontend/src/hooks/useAutoSave.tsx`, tests | Auto-save delay (2 seconds) |
| `1000` | 8+ | `frontend/src/pages`, `frontend/e2e` | Generic 1-second waits |
| `30000` | 6+ | `frontend/src/constants/api.ts`, hooks | API timeout (30 seconds) - should be constant |
| `3000` | 5+ | `frontend/src/constants/authConfig.ts`, hooks | Success toast display times |
| `120` / `120000` | 4+ | `frontend/src/contexts/AuthContext.tsx` | Session timeout (2 minutes) |

**Files**:
- `/home/user/lsc/frontend/src/contexts/AuthContext.tsx:56` - `TIMEOUT_WARNING_MS = 2 * 60 * 1000`
- `/home/user/lsc/frontend/src/constants/authConfig.ts:65-67` - Multiple timeout constants
- `/home/user/lsc/frontend/e2e/admin-roles-permissions.spec.ts:42,77` - Hardcoded 5000ms
- `/home/user/lsc/frontend/tests/e2e/end-of-day.spec.ts:40+` - 14 instances of `{ timeout: 5000 }`

**Recommendation**: Create `/frontend/src/constants/timeouts.ts` with:
```typescript
export const TIMEOUTS = {
  E2E_ELEMENT_LOAD: 5000,
  API_REQUEST: 30000,
  AUTO_SAVE_DELAY: 2000,
  SUCCESS_TOAST: 3000,
  SESSION_WARNING: 2 * 60 * 1000,
  SESSION_TIMEOUT: 120,
  SHORT_DELAY: 1000,
  RECONNECT_MAX: 30000,
  PING_INTERVAL: 30000,
}
```

---

### 2. Pagination and Query Limits

**Pattern**: Inconsistent pagination limits across API endpoints

| Value | Occurrences | Context |
|-------|-------------|---------|
| `50` | 8+ | Default page size (home delivery, patron communication, undo ops) |
| `100` | 6+ | Home delivery, emergency ops, undo operations |
| `20` | 5+ | Tech booking, streaming services |
| `10` | 4+ | Series management, indie discovery |
| `200` | 3+ | Home delivery max, immigrant services |
| `500` | 3+ | Undo operations max, series management max |

**Files**:
- `/home/user/lsc/backend/app/api/v1/home_delivery_deliveries.py:96,631` - `Query(50, le=200)`, `Query(20, le=50)`
- `/home/user/lsc/backend/app/api/v1/undo_operations.py:258,340` - `Query(50)`, `Query(100)`
- `/home/user/lsc/backend/app/api/v1/patron_communication.py:305,597,786` - `Query(50, le=100)` x3
- `/home/user/lsc/backend/app/api/v1/immigrant_services.py:84,187,319,396,475,559` - All `Query(50, le=200)`

**Recommendation**: Create `/backend/app/core/pagination_config.py`:
```python
PAGINATION_DEFAULTS = {
    'DEFAULT_PAGE_SIZE': 50,
    'MIN_PAGE_SIZE': 1,
    'MAX_PAGE_SIZE': 500,
    'DELIVERY_MAX': 200,
    'SMALL_RESULT_MAX': 50,
    'MEDIUM_RESULT_MAX': 100,
}
```

---

### 3. Memory and Performance Thresholds

**Pattern**: Critical threshold values without explanation

| Value | Context | File |
|-------|---------|------|
| `0.85` | Memory warning threshold (85% used) | `/backend/app/core/cache.py:34`, `/resource_limits_config.py:183,213` |
| `0.95` | Memory critical threshold (95% used) | `/backend/app/core/cache.py:35`, `/resource_limits_config.py:188,214` |
| `0.6` | Query cleanup retention (keep 60%) | `/backend/app/core/performance_monitoring.py:180,621` |
| `5000` | Max query history cap | `/backend/app/core/performance_monitoring.py:179,610,620` |
| `50` | 405 error alert threshold | `/backend/app/middleware/logging_middleware.py:28,215` |

**Files**:
- `/home/user/lsc/backend/app/core/cache.py:34-35` - Memory thresholds
- `/home/user/lsc/backend/app/core/performance_monitoring.py:179-180` - Query history limits
- `/home/user/lsc/backend/app/middleware/logging_middleware.py:28,215` - Alert threshold

**Recommendation**: Already in `/backend/app/core/resource_limits_config.py` but should be documented and used consistently throughout.

---

### 4. Date/Time Constants

**Pattern**: Hardcoded day/month calculations

| Value | Meaning | Files |
|-------|---------|-------|
| `30` | Days for reports/history | `/frontend/src/pages/board/BoardReportsPage.tsx:304` - `30 * 24 * 60 * 60 * 1000` |
| `24` | Default hours query window | `/backend/app/api/v1/undo_operations.py:339,375` - `Query(24, ge=1, le=720)` |
| `5` | Undo window in minutes | `/backend/app/api/v1/undo_operations.py:37` - `UNDO_WINDOW_MINUTES = 5` |
| `7` | Fine payment reversal days | `/backend/app/api/v1/undo_operations.py:158` - "within 7 days" |
| `21` | Days in advance for due dates | `/frontend/public/sw.js:766` - `21 * 24 * 60 * 60 * 1000` |

**Files**:
- `/home/user/lsc/backend/app/core/circulation_config.py:23` - `HOLD_EXPIRY_DAYS` (good practice)
- `/home/user/lsc/backend/app/core/time_config.py:94,99` - `ACCESS_TOKEN_EXPIRE_MINUTES: 15`, `REFRESH_TOKEN_EXPIRE_DAYS: 7`
- `/home/user/lsc/frontend/src/pages/board/BoardReportsPage.tsx:304-305` - Hardcoded 30 days and date calculations

**Recommendation**: Centralize time windows in time_config.py (already partially done).

---

### 5. Rate Limiting Values

**Pattern**: Inconsistent rate limit thresholds across endpoints

| Limit | Endpoints | File |
|-------|-----------|------|
| `30/minute` | Reading certificates, leaderboards | `/backend/app/api/v1/reading_*.py` |
| `60/minute` | Reading operations | `/backend/app/api/v1/reading_*.py` |
| `120/minute` | Heavy operations | `/backend/app/api/v1/reading_leaderboards.py:225` |
| `10/minute` | Sensitive operations | `/backend/app/api/v1/reading_leaderboards.py:318` |
| `20/minute` | Tech booking | `/backend/app/api/v1/tech_booking.py` (multiple) |

**Files**:
- `/home/user/lsc/backend/app/api/v1/reading_certificates.py:138,157,174,192,208,233,252` - Seven different rate limits
- `/home/user/lsc/backend/app/api/v1/reading_leaderboards.py:170-318` - Six different rate limits
- `/home/user/lsc/backend/app/api/v1/tech_booking.py:180,286,350,389,434,515,618,674` - Eight instances of `20/minute`

**Recommendation**: Create `/backend/app/core/rate_limiting_config.py`:
```python
RATE_LIMITS = {
    'SENSITIVE': '10/minute',        # Auth, payments
    'MODERATE': '20/minute',         # Tech booking
    'STANDARD': '30/minute',         # Reading programs
    'NORMAL': '60/minute',           # General operations
    'HIGH': '120/minute',            # Leaderboards
}
```

---

## IMPORTANT FINDINGS (Medium Impact - Appearance in 3-5 Locations)

### 6. Status String Literals

**Pattern**: Status values repeated without enum/constant definition

| String | Occurrences | Context |
|--------|-------------|---------|
| `'pending'` | 8+ | Board comments, motion states, reviews |
| `'active'` | 6+ | Committees, partnerships |
| `'completed'` | 5+ | Board meetings, tasks |
| `'failed'` | 4+ | Reviews, tasks |
| `'error'` | 4+ | Search results, error states |
| `'success'` | 3+ | Search results, operations |

**Files**:
- `/home/user/lsc/frontend/src/pages/board/BoardMotionDetailPage.tsx:208,217,251` - Status order array
- `/home/user/lsc/frontend/src/pages/board/BoardPublicCommentsAdminPage.tsx:61,400,463` - Pending status filter
- `/home/user/lsc/frontend/src/features/federated-search/components/SearchLoadingState.tsx:57,59,61` - Status filters

**Recommendation**: Create TypeScript enums for each domain (already partially done in some places):
```typescript
// Status enums should be centralized
export enum MotionStatus {
  PENDING = 'pending',
  SECONDED = 'seconded',
  UNDER_DISCUSSION = 'under_discussion',
  CALLED_TO_VOTE = 'called_to_vote',
  PASSED = 'passed',
  FAILED = 'failed',
}
```

---

### 7. Query Result Calculations

**Pattern**: Percentage calculations with hardcoded multipliers

| Value | Context | File |
|-------|---------|------|
| `* 100` | Coverage percentage | `/frontend/e2e/api-coverage.spec.ts:195` |
| `/ 100` | Percentage conversion | `/frontend/e2e/api-coverage.spec.ts:195` |
| `0.8` | 80% opacity in backgrounds | `frontend/tailwind.config.js` (color definitions) |
| `0.9` | 90% opacity | `frontend/public/icons/generate-icons.mjs:59` |

**Recommendation**: These are mostly acceptable (standard percentage math), but percentage constants could be centralized.

---

## MODERATE FINDINGS (Low-Medium Impact)

### 8. Test-Related Magic Numbers

**Pattern**: Hardcoded test data values

| Value | Usage | File |
|-------|-------|------|
| `12.00` | Makerspace resource cost | `/test_makerspace_comprehensive.py:164` |
| `10.00` | Hourly cost | `/test_makerspace_comprehensive.py:234,391` |
| `30` | Maintenance interval | `/test_makerspace_comprehensive.py:275,310` |
| `12` | Validity months | `/test_makerspace_comprehensive.py:196` |

**Files**:
- `/home/user/lsc/test_makerspace_comprehensive.py:164,196,234,275,310,391`

**Recommendation**: Create test fixtures with configurable constants.

---

### 9. Database and API Response Limits

**Pattern**: Hardcoded response limits

| Value | Context | File |
|-------|---------|------|
| `1000` | Large query row threshold | `/backend/app/core/query_analyzer.py:388` |
| `50` | Max streaming items | `/backend/app/api/v1/streaming.py:674` |
| `500` | User-Agent string slice | `/backend/app/api/v1/indie_reading_lists.py:160` |
| `200` | Max reason string length | `/backend/app/api/v1/undo_operations.py` (multiple) |
| `255` | Max setting key length | `/backend/app/api/v1/undo_operations.py:476` |

**Recommendation**: Document why each limit exists. Consider moving to model validation rules.

---

### 10. COPPA Age Threshold

**Pattern**: Age calculation constants

| Constant | Value | File |
|----------|-------|------|
| `COPPA_AGE_THRESHOLD` | `13` | `/backend/app/models/user.py:14` |
| COPPA from config | `13` | `/backend/app/core/resource_limits_config.py:359` |
| Quiz passing threshold | `70` | `/backend/app/core/resource_limits_config.py:380` |

**Recommendation**: Already configured but verify consistency across all usages.

---

## CONFIGURATION BEST PRACTICES FOUND

### Positive Examples (Already Using Constants)

1. **Circulation Config** (Best Practice):
   - `/backend/app/core/circulation_config.py` - Centralized configuration
   - Uses: `HOLD_EXPIRY_DAYS`, `LOAN_PERIOD_DAYS`, `OVERDUE_FINE_PER_DAY`, `OVERDUE_GRACE_HOURS`

2. **Time Config** (Best Practice):
   - `/backend/app/core/time_config.py` - Centralized time constants
   - Includes: `MINUTES_PER_HOUR`, `HOURS_PER_DAY`, `DAYS_PER_YEAR`, token expiry

3. **Frontend Auth Config** (Good):
   - `/frontend/src/constants/authConfig.ts` - Password rules, timeouts
   - Uses: `PASSWORD`, `LIBRARY_CARD`, `PIN`, `TIMEOUTS`

4. **Frontend API Config** (Good):
   - `/frontend/src/constants/api.ts` - API endpoints and timeouts
   - Uses: `API_TIMEOUT`, `REQUEST_RETRY_ATTEMPTS`

---

## SUMMARY TABLE

| Category | Count | Severity | Recommendation |
|----------|-------|----------|-----------------|
| Timeout/Delay Values | 15+ | **CRITICAL** | Create `timeouts.ts` config |
| Pagination Limits | 15+ | **CRITICAL** | Create `pagination_config.py` |
| Memory Thresholds | 6 | **CRITICAL** | Already in config, ensure usage |
| Rate Limiting | 25+ | **CRITICAL** | Create `rate_limiting_config.py` |
| Status Strings | 20+ | **IMPORTANT** | Create status enums/constants |
| Date/Time Constants | 10+ | **IMPORTANT** | Expand `time_config.py` |
| Test Data | 8 | MODERATE | Use test fixtures |
| Query Limits | 6 | MODERATE | Document constraints |
| Other | 10+ | LOW | Case-by-case review |

---

## IMPLEMENTATION PRIORITY

### Phase 1 (Highest Impact)
1. Extract timeout values → `frontend/src/constants/timeouts.ts`
2. Centralize pagination defaults → `backend/app/core/pagination_config.py`
3. Create rate limit constants → `backend/app/core/rate_limiting_config.py`

### Phase 2 (Medium Impact)
4. Create status enums → `frontend/src/types/statuses.ts` & `backend/app/models/enums.py`
5. Expand time configuration → Extend `backend/app/core/time_config.py`
6. Document all thresholds → Add comments explaining magic numbers

### Phase 3 (Cleanup)
7. Review test data → Create test fixtures
8. Standardize database limits → Document in model validation
9. Audit remaining hardcoded values → PR review process

---

## DETAILED FILE LOCATIONS

### Critical Files to Update

1. **Frontend E2E Tests**
   - `/home/user/lsc/frontend/e2e/admin-roles-permissions.spec.ts` - Lines 42, 77
   - `/home/user/lsc/frontend/tests/e2e/end-of-day.spec.ts` - Lines 40-280 (14 occurrences)
   - `/home/user/lsc/frontend/e2e/broken-links.spec.ts` - Lines 459, 463

2. **Frontend Hooks**
   - `/home/user/lsc/frontend/src/hooks/useAutoSave.tsx` - Line 33 (delay: 2000)
   - `/home/user/lsc/frontend/src/contexts/AuthContext.tsx` - Line 56, 163

3. **Backend API Routes** (Sample)
   - `/home/user/lsc/backend/app/api/v1/home_delivery_deliveries.py` - Lines 96, 167, 423, 631
   - `/home/user/lsc/backend/app/api/v1/undo_operations.py` - Lines 37, 258, 340
   - `/home/user/lsc/backend/app/api/v1/reading_certificates.py` - Lines 138-252 (7 rate limits)
   - `/home/user/lsc/backend/app/api/v1/tech_booking.py` - Lines 180, 286, 350, 389, 434, 515, 618, 674

4. **Backend Configuration** (Already Good - Expand)
   - `/home/user/lsc/backend/app/core/circulation_config.py`
   - `/home/user/lsc/backend/app/core/time_config.py`
   - `/home/user/lsc/backend/app/core/resource_limits_config.py`
