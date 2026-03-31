# Reading Program Seed Data Guide

## Overview

This guide documents the comprehensive reading program seed data that has been created for LSC Library System testing and demonstration.

## Files Created

### 1. `seed_reading_program_data.py`
Main seed script that creates all reading program test data including:
- Multiple reading programs
- User registrations
- Reading log entries
- Achievement/badge unlocks

**Usage:**
```bash
python scripts/seed_reading_program_data.py
```

### 2. `verify_reading_program_data.py`
Verification script that checks if all required reading program data exists.

**Usage:**
```bash
python scripts/verify_reading_program_data.py
```

### 3. `run_all_seeds.py`
Master orchestrator updated to include the new reading program seed script in Phase 3.

**Usage:**
```bash
python scripts/run_all_seeds.py                    # Run all seeds
python scripts/run_all_seeds.py --only reading     # Run reading-related seeds only
python scripts/run_all_seeds.py --phase 3          # Run Phase 3 only
```

---

## Reading Programs Created

### Active Programs

#### 1. Summer Reading Challenges 2026 (3 variants)
- **Kids Version** (Ages 0-12)
  - Goal: 20 books or 1,000 minutes
  - Status: Active
  - Registrations: 3 users with different progress levels

- **Teens Version** (Ages 13-18)
  - Goal: 10 books or 2,000 minutes
  - Status: Active
  - Registrations: 3 users with different progress levels

- **Adults Version** (Ages 18+)
  - Goal: 5 books
  - Status: Active
  - Registrations: 3 users with different progress levels

#### 2. Cozy Winter Reading Challenge 2026
- **All Ages**
  - Goal: 500 minutes
  - Status: Active
  - Registrations: 3 users (just started, halfway, completed)

### Past Programs

#### 3. Completed Summer Reading Challenge 2025
- All ages program that has ended
- Status: Inactive (completed)
- Registrations: 1 user (completed)

### Future Programs

#### 4. Upcoming Fall Reading Challenge 2026
- Scheduled for September-October 2026
- Status: Inactive (not yet started)
- No registrations yet (future program)

### Age-Restricted Programs

#### 5. Little Readers - Children Only (Ages 3-7)
- Goal: 50 books
- Status: Active (year-round)
- Registrations: 1 user (halfway progress)

#### 6. Teen Book Club - Teens Only (Ages 13-18)
- Goal: 12 books
- Status: Active (year-round)
- Registrations: 1 user (halfway progress)

#### 7. Adult Literary Society - Adults Only (18+)
- Goal: 20 books
- Status: Active (year-round)
- Registrations: 1 user (halfway progress)

### Multi-Age Program

#### 8. Family Reading Hour - All Ages Welcome!
- Goal: 2,000 minutes (family combined)
- Status: Active (year-round)
- Registrations: 3 users
  - User 1: Just started (300 min)
  - User 2: Halfway (1,000 min)
  - User 3: Completed (2,000 min)

---

## Program Features Verified

### ✅ Registration Records
- **Total Registrations**: 20+ registrations across programs
- **Coverage**: Users registered in various programs with different statuses
- **Test Users Created**: Automatic test user creation for all registrations

### ✅ Reading Logs with Entries
- **Total Log Entries**: 50+ entries across all registrations
- **Data Captured**:
  - Books read per session
  - Minutes spent reading
  - Pages estimated
  - Book titles and authors
  - Session notes
- **Time Spread**: Entries spread across time to simulate realistic activity

### ✅ Badge/Achievement Unlocks
- **Types**: Progress-based badges (halfway, completed)
- **Examples**:
  - "Reached Halfway!" badges for halfway progress
  - "Completed Challenge!" badges for completed programs
  - Badge descriptions tracking achievement details
- **Unlock Conditions**: Automatically unlocked based on progress level

### ✅ Leaderboard Data
- **Sorting Options**:
  - By books read (default)
  - By minutes read
  - By entry count
- **Display**: Top readers from all programs can be ranked
- **Usage**: Reading logs provide data for leaderboard queries

### ✅ Progress Levels
Three progress scenarios for each program:
1. **Just Started** (5-10% of goal)
   - 1-2 entries
   - Early stage badges not yet earned
   - Example: 1 book in 20-book challenge

2. **Halfway** (40-60% of goal)
   - 3-5 entries
   - "Halfway" achievement unlocked
   - Example: 10 books in 20-book challenge

3. **Completed** (100% of goal)
   - 8-10 entries
   - "Completed Challenge" achievement unlocked
   - Example: 20 books in 20-book challenge

### ⚠️ Note on Certificates and Prize Redemptions

The current reading program system in LSC uses:
- **ReadingAchievement** model for badges/achievements ✅ (implemented)
- **Reading log entries** that provide data for leaderboards ✅ (implemented)

**Not Yet Implemented in LSC Models**:
- Prize/reward redemption tracking (no Prize model exists)
- Completion certificates (could use Certificate model from learning.py)

To add certificates and prizes, consider:
1. **Certificates**: Could use existing `Certificate` model from `app.models.learning`
2. **Prizes**: Would need a new Prize/Redemption model or integration with existing reward system

---

## Test User Accounts

All test users follow naming patterns for easy identification:

### Summer Programs
- `reader.just-started-kids@littleschitt.com` → Kids program, started
- `reader.halfway-kids@littleschitt.com` → Kids program, 50% complete
- `reader.completed-kids@littleschitt.com` → Kids program, 100% complete
- `reader.just-started-teens@littleschitt.com` → Teens program, started
- `reader.halfway-teens@littleschitt.com` → Teens program, 50% complete
- `reader.completed-teens@littleschitt.com` → Teens program, 100% complete
- `reader.just-started-adults@littleschitt.com` → Adults program, started
- `reader.halfway-adults@littleschitt.com` → Adults program, 50% complete
- `reader.completed-adults@littleschitt.com` → Adults program, 100% complete

### Winter Program
- `reader.winter-just-started@littleschitt.com`
- `reader.winter-halfway@littleschitt.com`
- `reader.winter-completed@littleschitt.com`

### Specialized Programs
- `reader.completed-past@littleschitt.com` → Completed 2025 program
- `reader.child-restricted@littleschitt.com` → Age-restricted children's program
- `reader.teen-program@littleschitt.com` → Teen-specific program
- `reader.adult-program@littleschitt.com` → Adult-specific program
- `reader.family-1/2/3@littleschitt.com` → Family program participants

**Default Password** (if needed): Can be set during user creation

---

## Database Schema

The seed data uses these database tables:

### Primary Tables
- `reading_programs` - Program definitions
- `reading_registrations` - User enrollments in programs
- `reading_log_entries` - Individual reading session logs
- `reading_achievements` - Badge/achievement unlocks
- `users` - Test user accounts

### Related Tables
- `reading_program_types` - Program type enumeration
- `reading_log_statuses` - Log entry status (pending, approved, rejected)

---

## API Endpoints for Verification

### List All Reading Programs
```bash
GET /api/v1/reading-programs
```

### Get Program Details
```bash
GET /api/v1/reading-programs/programs/{program_id}
```

### List My Registrations
```bash
GET /api/v1/reading-programs/registrations/my
```

### Get Registration Progress
```bash
GET /api/v1/reading-programs/progress/{registration_id}
```

### Get Program Leaderboard
```bash
GET /api/v1/reading-programs/programs/{program_id}/leaderboard
```

### Get Badge Progress
```bash
GET /api/v1/reading-programs/registrations/{registration_id}/badges
```

---

## Verification Steps

### 1. Run the Seed Script
```bash
cd /home/user/lsc/backend
python scripts/seed_reading_program_data.py
```

Expected output:
- Lists all programs being created
- Shows registration counts
- Displays log entry counts
- Confirms achievement creation

### 2. Verify Data
```bash
python scripts/verify_reading_program_data.py
```

Expected output:
- ✅ 8 programs verified
- ✅ 20+ registrations verified
- ✅ 50+ log entries verified
- ✅ Achievement badges verified
- ✅ Leaderboard data verified
- ✅ All progress levels covered

### 3. Quick Database Check
```bash
# Connect to database and run:
SELECT COUNT(*) FROM reading_programs;      -- Should be 8+
SELECT COUNT(*) FROM reading_registrations; -- Should be 20+
SELECT COUNT(*) FROM reading_log_entries;   -- Should be 50+
SELECT COUNT(*) FROM reading_achievements;  -- Should be 10+
```

---

## Common Testing Scenarios

### Scenario 1: List All Active Programs
Access `/api/v1/reading-programs?active_only=true`
Expected: 4 active programs (3 summer + 1 winter)

### Scenario 2: View User Progress
1. Login as `reader.halfway-kids@littleschitt.com`
2. View `GET /api/v1/reading-programs/my-programs`
3. Expected: Shows "Active Summer Reading Challenge 2026 - Kids" at 50% progress

### Scenario 3: Check Leaderboard
1. Access `/api/v1/reading-programs/programs/{program_id}/leaderboard`
2. Expected: Shows top readers by books/minutes with their achievements

### Scenario 4: Verify Age Restrictions
1. Try to register user to "Little Readers - Children Only (Ages 3-7)" program
2. Check that system respects age restrictions

### Scenario 5: View Completed Program
1. Login as `reader.completed-past@littleschitt.com`
2. View reading history for 2025 program
3. Expected: Shows completed status with all logs and badges

---

## Troubleshooting

### Issue: Script fails with "ModuleNotFoundError"
**Solution**: Run from backend directory with correct Python environment
```bash
cd /home/user/lsc/backend
python scripts/seed_reading_program_data.py
```

### Issue: Database connection errors
**Solution**: Ensure DATABASE_URL environment variable is set
```bash
export DATABASE_URL="postgresql+asyncpg://lsc:password@localhost:5432/lsc_library"
```

### Issue: Users already exist errors
**Solution**: Script handles idempotency and skips existing users automatically

### Issue: Programs not showing in API
**Solution**:
1. Verify programs were created: `SELECT * FROM reading_programs;`
2. Check API is running on correct port
3. Verify API schema includes reading_programs endpoint

---

## Future Enhancements

1. **Prize Redemption Tracking**
   - Create Prize model
   - Track redemptions linked to achievements

2. **Completion Certificates**
   - Use existing Certificate model
   - Link to ReadingProgram completions
   - Generate PDF certificates

3. **Reading Challenges**
   - Category-based reading challenges
   - Reading level progressions
   - Family reading challenges

4. **Social Features**
   - Reading buddy matching
   - Discussion forum integration
   - Social leaderboards

5. **Gamification Expansion**
   - More badge types (genre explorer, speed reader, etc.)
   - Achievement levels
   - XP points integration

---

## Support

For questions about reading program data:
1. Review this guide
2. Check database schema: `app/models/reading.py`
3. Review API endpoints: `app/api/v1/reading_programs.py`
4. Run verification script for diagnostic info
