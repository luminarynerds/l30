# Reading Program Features Audit

**Date:** 2026-02-01
**Auditor:** Claude Code
**Scope:** Reading programs, gamification, leaderboards, certificates, progress tracking

---

## Executive Summary

The reading program features have been audited across badges/achievements, point calculations, leaderboards, certificates, progress tracking, and enrollment flows. **Two privacy issues were identified in leaderboard implementations** that expose user IDs. Otherwise, the system is well-implemented with proper validation, authorization, and data persistence.

---

## 1. Badges and Achievements Awarding

**Status:** ✅ PASS

### Implementation Location
- `backend/app/services/reading_achievement_service.py`
- `backend/app/api/v1/reading.py` (Read to Reduce badges)

### Findings

**Badge Definitions (28 total):**
| Category | Badge | Threshold |
|----------|-------|-----------|
| Books | First Page Turner | 1 book |
| Books | Bookworm | 5 books |
| Books | Book Champion | 10 books |
| Books | Literary Legend | 25 books |
| Minutes | Quick Reader | 60 min |
| Minutes | Dedicated Reader | 300 min |
| Minutes | Reading Marathon | 600 min |
| Minutes | Reading Master | 1200 min |
| Pages | Page Turner | 100 pages |
| Pages | Page Devourer | 500 pages |
| Pages | Page Master | 1000 pages |
| Streak | Streak Starter | 3 days |
| Streak | Weekly Warrior | 7 days |
| Streak | Fortnight Focus | 14 days |
| Streak | Monthly Marvel | 30 days |
| Goal | Goal Achiever | 100% completion |
| Goal | Overachiever | 150% completion |
| Ratings | Book Reviewer | 5 ratings |

**Awarding Logic (reading_achievement_service.py:145-199):**
- ✅ Properly checks existing achievements to prevent duplicates
- ✅ Calculates stats from log entries correctly
- ✅ Awards achievements atomically with database commit
- ✅ Returns newly awarded achievements for UI feedback

**Race Condition Handling (reading.py:195-214):**
- ✅ Uses `db.begin_nested()` savepoint to handle concurrent badge awards
- ✅ Catches `IntegrityError` gracefully when badge already awarded

### Minor Issue
- Goal badge progress calculation in `get_user_achievement_progress()` returns 0 for goal badges instead of actual progress percentage (line 359-362)

---

## 2. Point Calculation Accuracy

**Status:** ✅ PASS

### Implementation Locations
- `backend/app/schemas/gamification.py:210-235` - Learning system XP
- `backend/app/models/reading.py:93-101` - Read to Reduce XP

### XP Systems

**Learning System (Exponential Scaling):**
```python
# Level 1: 0-99 XP
# Level 2: 100-249 XP
# Level 3: 250-449 XP
# Level N: ~100 * (1.5 ** (N-1)) XP needed per level
```

**Read to Reduce System (Linear):**
```python
# 1 XP per approved minute
# Level = (XP // 100) + 1
# XP to next level = 100 - (XP % 100)
```

### Calculations Verified
- ✅ `calculate_level()` function correctly implements exponential scaling
- ✅ `xp_for_next_level()` correctly calculates remaining XP
- ✅ XP awards 1 point per approved reading minute (reading.py:695)
- ✅ Badge XP values range from 10-100 depending on difficulty

---

## 3. Leaderboard Privacy

**Status:** ⚠️ ISSUES FOUND

### Issue 1: User ID Exposure in Reading Programs Leaderboard

**Location:** `backend/app/api/v1/reading_programs.py:740-902`

**Problem:** The `LeaderboardEntry` model and response expose `user_id` directly:
```python
class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int  # EXPOSED
    display_name: str
    ...
```

The response at line 892-902 includes raw user IDs:
```python
entries.append(LeaderboardEntry(
    rank=i,
    user_id=entry["user_id"],  # PRIVACY ISSUE
    ...
))
```

**Risk:** User IDs can be used to correlate identities across endpoints or enumerate users.

### Issue 2: User ID Exposure in Read to Reduce Leaderboard

**Location:** `backend/app/api/v1/reading.py:475-503`

**Problem:** Returns `user_id` in leaderboard response:
```python
return [
    {
        "rank": i + 1,
        "user_id": u.id,  # EXPOSED
        "user_name": f"{u.first_name} {u.last_name[0]}." if u.last_name else u.first_name,
        ...
    }
    ...
]
```

**Risk:** Combined with partial name exposure, this allows identity correlation.

### Positive Findings
- ✅ Display names are properly anonymized: `f"Reader #{reg.user_id % 10000:04d}"` or `f"{first_name[:1]}***"`
- ✅ Streak and badge endpoints check authorization before returning data
- ✅ Progress endpoints restrict access to own registrations or staff

### Recommendation
Remove `user_id` from leaderboard responses or replace with an opaque identifier (e.g., hash or randomized ID).

---

## 4. Certificate Generation

**Status:** ✅ PASS

### Implementation Location
- `backend/app/api/v1/learning_certificates.py`

### Endpoints
| Endpoint | Function |
|----------|----------|
| `POST /learning/courses/{id}/certificate` | Generate certificate |
| `GET /learning/certificates` | List user certificates |
| `GET /learning/certificates/{number}/verify` | Public verification |
| `GET /learning/certificates/{id}/download` | PDF download |

### Security Findings
- ✅ Certificate generation requires **all lessons completed** (line 72-76)
- ✅ Prevents duplicate certificates (line 47-53)
- ✅ Uses UUID-based certificate numbers: `LSC-{uuid.hex[:8].upper()}`
- ✅ User names sanitized for PDF: `re.sub(r"[^\w\s\-]", "", safe_name)`
- ✅ Public verification endpoint shows limited info (name, course, date)

### PDF Generation
- Uses ReportLab library
- Includes certificate number and verification URL
- Proper streaming response with appropriate headers

---

## 5. Progress Tracking Persistence

**Status:** ✅ PASS

### Data Model
| Table | Purpose |
|-------|---------|
| `reading_programs` | Program definitions |
| `reading_registrations` | User enrollments with goal targets |
| `reading_log_entries` | Individual reading activity |
| `reading_achievements` | Earned badges per user/program |
| `reading_stats` | Gamification stats (streaks, XP) |

### Persistence Verification
- ✅ All models use SQLAlchemy with proper foreign keys and cascades
- ✅ Timestamps use `server_default=func.now()` for consistency
- ✅ Proper ON DELETE CASCADE for user and program deletions
- ✅ Progress calculated from persisted log entries (not cached values)

### Progress Calculation (reading_programs.py:704-730)
```python
total_minutes = sum(e.minutes_read for e in log_entries)
total_books = sum(e.books_read for e in log_entries)
total_pages = sum(e.pages_read for e in log_entries)
days_participated = len(set(e.logged_at.date() for e in log_entries))
```

- ✅ Aggregates from actual log entries
- ✅ Progress percentage capped at 100% with proper rounding

---

## 6. Program Enrollment/Completion Flows

**Status:** ✅ PASS

### Enrollment Flow

**Endpoint:** `POST /reading-programs/join` or `POST /reading-programs/registrations`

**Validations:**
1. ✅ Program exists check (404 if not found)
2. ✅ Program is active check (400 if inactive)
3. ✅ Date validation - registration within program dates
4. ✅ Duplicate prevention - one registration per user per program
5. ✅ Goal target defaults from program if not specified

### Logging Flow

**Endpoint:** `POST /reading-programs/log-reading` or `POST /reading-programs/log-entries`

**Validations:**
1. ✅ Registration ownership check (403 for non-owners unless staff)
2. ✅ Program is active check
3. ✅ Date validation - logging within program dates
4. ✅ Input validation: pages 0-10000, minutes 0-120

### Completion Tracking
- ✅ Progress percentage calculated on-demand from log entries
- ✅ Goal badges ("Goal Achiever", "Overachiever") awarded automatically
- ✅ Completion percentage exposed in progress endpoints

### Authorization Matrix
| Action | Patron | Staff |
|--------|--------|-------|
| Join program | Own only | N/A |
| Log reading | Own registrations | Any registration |
| View progress | Own registrations | Any registration |
| View badges | Own registrations | Any registration |

---

## Test Coverage

**Location:** `backend/tests/test_reading_programs_simplified.py`

### Covered Scenarios
- ✅ Join program success
- ✅ Join already joined (duplicate prevention)
- ✅ Join nonexistent program
- ✅ Join inactive program
- ✅ Get empty programs list
- ✅ Get programs with registrations
- ✅ Log reading success
- ✅ Log without registration
- ✅ Invalid pages/minutes validation
- ✅ Complete workflow integration test

### Missing Test Coverage
- ⚠️ Leaderboard privacy (user_id exposure)
- ⚠️ Achievement awarding edge cases
- ⚠️ Streak calculation with gaps
- ⚠️ Program date boundary conditions

---

## Recommendations

### High Priority
1. **Remove user_id from leaderboard responses** - Replace with opaque identifier or remove entirely
   - `reading_programs.py:740-744` - Remove from LeaderboardEntry model
   - `reading.py:494` - Remove from leaderboard response

### Medium Priority
2. **Fix goal badge progress display** - Currently shows 0% for goal badges
   - `reading_achievement_service.py:358-362`

### Low Priority
3. **Add leaderboard privacy tests** - Ensure no PII in responses
4. **Consider rate limiting** on achievement checking to prevent abuse

---

## Files Reviewed

| File | Lines | Purpose |
|------|-------|---------|
| `backend/app/services/reading_achievement_service.py` | 380 | Achievement awarding |
| `backend/app/api/v1/reading_programs.py` | 1521 | Reading programs API |
| `backend/app/api/v1/reading.py` | 749 | Read to Reduce API |
| `backend/app/api/v1/learning_certificates.py` | 323 | Certificate generation |
| `backend/app/api/v1/learning_gamification.py` | 351 | Learning gamification |
| `backend/app/models/reading.py` | 283 | Reading data models |
| `backend/app/schemas/gamification.py` | 236 | Gamification schemas |
| `backend/tests/test_reading_programs_simplified.py` | 558 | Test coverage |

---

## Conclusion

The reading program implementation is solid with proper validation, authorization, and data persistence. The main concern is **leaderboard privacy** where user IDs are exposed in API responses. This should be addressed to prevent user enumeration and identity correlation attacks.
