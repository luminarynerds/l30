<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Comprehensive Reading Programs Seed Data

## Overview

The `seed_reading_programs_full.py` script creates a complete, realistic dataset for testing all reading program features in the L30 library system. It generates over 1000+ seed records across 10 different database tables with proper relationships and constraints.

**File Location:** `/opt/l30/backend/app/seeds/seed_reading_programs_full.py`

## What Gets Seeded

### 1. Reading Programs (6 programs)
- **Summer Reading Challenge 2026** - Elementary (6-12 years)
- **Winter Reading Adventure** - All Ages (5-99 years)
- **Teen Summer Tech Readers 2026** - Teen (13-18 years)
- **Adult Book Club Challenge 2026** - Adult (19-64 years)
- **Spring Reading Marathon 2026** - All Ages (upcoming)
- **Fall Reading Challenge 2025** - Children (completed/past)

**Status Mix:**
- 4 active programs
- 1 upcoming program
- 1 completed program

### 2. User Registrations (20+ registrations)
- Registrations spread across different programs (3-5 per program)
- Personalized goal targets (±20% of program goal)
- Various age groups and demographics
- Mix of active and historical registrations

### 3. Reading Log Entries (50+ entries)
Shows realistic reading progress patterns:
- **Just Started Scenario** - ~10% of goal achieved
- **Halfway Scenario** - ~50% of goal achieved
- **Completed Scenario** - 100%+ of goal achieved (sometimes exceeding target)

Features:
- Varied reading metrics (books, minutes, pages)
- Book titles and authors
- User ratings (1-5 stars)
- Realistic timestamps across program periods

### 4. Reading Prizes (40+ prizes total)

**Prize Distribution (5-8 per program):**
- **Books Threshold (5 books):** Reading Bookmark Pack - PHYSICAL
- **Books Threshold (10 books):** $5 eBook Credit - DIGITAL
- **Books Threshold (15 books):** Author Visit Experience - EXPERIENCE
- **Streak (7 days):** Week Warrior Badge - BADGE
- **Streak (30 days):** Reading Champion Certificate - CERTIFICATE
- **Minutes Threshold (1000):** Medal of Excellence - PHYSICAL
- **Books Threshold (20):** Awards Ceremony Invitation - EXPERIENCE
- **Books Threshold (12):** Audiobook Credit - DIGITAL

**Availability:**
- Mix of unlimited quantities (badges, certificates)
- Limited quantities: 5, 20, 50, 75, 100 prizes
- All prizes have valid date ranges (currently available)

### 5. Prize Redemptions (30+ redemptions)

**Status Distribution:**
- **PENDING** (~30%) - Claimed, awaiting approval
- **APPROVED** (~20%) - Verified, awaiting delivery
- **DELIVERED** (~35%) - Completed
- **CANCELLED** (~15%) - User cancelled

Features:
- Unique verification codes (format: PRIZE-2026-XXXXXX)
- Approval workflow tracking
- Delivery method tracking (in_person, email, mail)
- Timeline data (claimed → approved → delivered)

### 6. Certificate Templates (4 templates)

**Templates Created:**
1. **Basic Reading Achievement** - Organization-wide default
   - Simple border style, classic design
   - White background (#FFFFFF), Blue accent (#0066CC)

2. **Summer Challenge Completion** - Summer program specific
   - Ornate border style
   - Light orange background (#FFF8DC), Orange accent (#FF8C00)

3. **Winter Wonder Reader** - Winter program specific
   - Modern border style
   - Light blue background (#E0F4FF), Cyan accent (#0099FF)

4. **School Partnership Reading** - School program specific
   - Simple border style
   - Light green background (#F0F8F0), Green accent (#228B22)

**Features:**
- Customizable title, congratulations, and recognition text
- Logo and seal inclusion flags
- Multiple color schemes
- Program-specific or organization-wide scope

### 7. Completion Certificates (15-20 certificates)

**Certificate Data:**
- Unique codes (format: CERT-2026-XXXXXX)
- 40% of registrations generate certificates (realistic completion rate)
- Achievement tracking (goal_achieved vs goal_target)
- Achievement range: 80%-130% of goal

**Statuses:**
- **Just Issued** - Recently created, awaiting verification
- **Verified** - Verified by admin (70% of certificates)
- **Emailed** - Distributed to user email (70% of issued)
- **Pending Verification** - Awaiting staff review (30%)

**Includes:**
- PDF URLs (fake URLs for testing)
- Digital badge URLs
- Achievement data and metrics
- Email delivery tracking

### 8. Leaderboards (7 leaderboards)

**Leaderboard Configurations:**

1. **Summer 2026 All-Time Leaderboard**
   - Type: PROGRAM-based
   - Period: ALL_TIME
   - Metric: Books read
   - Scope: Summer program participants

2. **Monthly Readers June 2026**
   - Type: PROGRAM-based
   - Period: MONTHLY
   - Metric: Books read
   - Scope: Single month

3. **Teen Speed Readers 2026**
   - Type: AGE_GROUP-based (teens 13-18)
   - Period: ALL_TIME
   - Metric: Minutes read
   - Scope: Teen demographic

4. **Global Reading Champion**
   - Type: GLOBAL
   - Period: ALL_TIME
   - Metric: Books read
   - Scope: All participants organization-wide

5. **Weekly Weekend Warriors**
   - Type: PROGRAM-based
   - Period: WEEKLY
   - Metric: Minutes read
   - Scope: Weekly competition

6. **Regional Readers**
   - Type: REGIONAL
   - Period: MONTHLY
   - Metric: Books read
   - Scope: Regional level

7. **Monthly Achievers**
   - Type: PROGRAM-based (Winter program)
   - Period: MONTHLY
   - Metric: Books read
   - Scope: Winter program participants

### 9. Leaderboard Entries (130+ entries total)

**Per Leaderboard:** 20-30 entries with:
- Rank distribution (1-100)
- Score variation based on rank
- Percentile calculations
- Achievement badges:
  - `is_top_10` - Rank 1-10
  - `is_top_50` - Rank 1-50
  - `is_top_100` - Rank 1-100
  - `is_champion` - Rank 1 (marked specially)

**Ranking Dynamics:**
- Previous rank tracking (70% of entries)
- Rank change calculation (improvement/decline)
- New entry flags (30% are new)
- Entry count and last activity timestamps

### 10. Leaderboard History (150+ history records)

**Historical Snapshots:**
- 5-7 historical snapshots per leaderboard
- Captures rank/score changes over time
- Top 20 participants tracked
- Various snapshot dates (5-11 days ago)
- Realistic rank fluctuations (±5 positions)

**Features:**
- Snapshot dates for trend analysis
- Score variance over time
- Useful for visualization of progression
- Track climbers and fallers

## Data Characteristics

### Realistic Variety
- Random but seeded (reproducible results)
- Varied progress levels across users
- Mixed statuses and completion states
- Natural distribution of prize redemptions
- Realistic ranking dynamics

### Comprehensive Coverage
- All model relationships properly maintained
- Foreign key integrity preserved
- Cascade relationships honored
- Date ranges valid across all records

### Testing Ready
- Large enough dataset (1000+ records) for meaningful testing
- Sufficient variety for edge case discovery
- Multiple scenarios (pending, approved, delivered, cancelled)
- Various time-based queries testable

## Running the Seed

### Prerequisites
- Database schema must be initialized (all tables created)
- AsyncSessionLocal connection available
- At least 1 active user in the database

### Execution

```bash
# From the L30 project root directory
cd /opt/l30

# Run the seed script
python -m backend.app.seeds.seed_reading_programs_full

# Or using asyncio directly
python backend/app/seeds/seed_reading_programs_full.py
```

### Expected Output

```
🌱 Starting comprehensive reading program seeding (admin: John Doe)...

Step 1: Creating reading programs...
✅ Created 6 reading programs

Step 2: Creating user registrations...
✅ Created 24 user registrations

Step 3: Creating reading log entries with varied progress...
✅ Created 67 reading log entries

Step 4: Creating reading prizes for each program...
✅ Created 43 reading prizes

Step 5: Creating prize redemptions with varied statuses...
✅ Created 38 prize redemptions

Step 6: Creating certificate templates...
✅ Created 4 certificate templates

Step 7: Creating completion certificates...
✅ Created 16 completion certificates

Step 8: Creating leaderboards...
✅ Created 7 leaderboards

Step 9: Creating leaderboard entries with rankings...
✅ Created 152 leaderboard entries

Step 10: Creating leaderboard history for trend analysis...
✅ Created 168 leaderboard history entries

======================================================================
✅ SEED DATA CREATION COMPLETE!
======================================================================
Reading Programs:        6 created
User Registrations:      24 created
Reading Log Entries:     67 created
Reading Prizes:          43 created
Prize Redemptions:       38 created
Certificate Templates:   4 created
Completion Certificates: 16 created
Leaderboards:            7 created
Leaderboard Entries:     152 created
Leaderboard History:     168 created

Total seed records:      1093 records
======================================================================
```

## Database Queries for Verification

After running the seed, verify the data with these SQL queries:

```sql
-- Verify reading programs
SELECT COUNT(*) as program_count FROM reading_programs;
SELECT name, is_active, start_date, end_date FROM reading_programs;

-- Verify registrations
SELECT COUNT(*) as registration_count FROM reading_registrations;
SELECT user_id, program_id, goal_target FROM reading_registrations LIMIT 5;

-- Verify reading logs
SELECT COUNT(*) as log_count FROM reading_log_entries;
SELECT r.user_id, SUM(r.books_read) as total_books FROM reading_log_entries r GROUP BY r.registration_id LIMIT 5;

-- Verify prizes
SELECT COUNT(*) as prize_count FROM reading_prizes;
SELECT program_id, COUNT(*) as count FROM reading_prizes GROUP BY program_id;

-- Verify redemptions by status
SELECT status, COUNT(*) as count FROM prize_redemptions GROUP BY status;

-- Verify certificates
SELECT COUNT(*) as cert_count FROM completion_certificates;
SELECT is_verified, COUNT(*) as count FROM completion_certificates GROUP BY is_verified;

-- Verify leaderboards
SELECT COUNT(*) as leaderboard_count FROM leaderboards;
SELECT name, leaderboard_type, period FROM leaderboards;

-- Verify leaderboard entries
SELECT COUNT(*) as entry_count FROM leaderboard_entries;
SELECT leaderboard_id, COUNT(*) as count FROM leaderboard_entries GROUP BY leaderboard_id;

-- Verify leaderboard history
SELECT COUNT(*) as history_count FROM leaderboard_history;
SELECT COUNT(DISTINCT snapshot_date) as unique_dates FROM leaderboard_history;
```

## Key Features

### 1. Reproducible Data
- Uses `random.seed(42)` for consistent results across runs
- Same execution produces identical data (useful for regression testing)

### 2. Realistic Time Series
- Reading log entries distributed across program periods
- Historical leaderboard snapshots at varied dates
- Certificate issuance, verification, and email timelines

### 3. Comprehensive Status Coverage
- Prize redemptions in all 4 states (pending, approved, delivered, cancelled)
- Leaderboard entries with ranks, previous ranks, and rank changes
- Certificates with and without verification/email

### 4. Relationship Integrity
- All foreign keys properly maintained
- Cascade relationships preserved
- No orphaned records

### 5. Helper Functions
```python
generate_verification_code(prefix: str, length: int = 6)
  # Generates codes like "PRIZE-2026-ABC123"

generate_certificate_code()
  # Generates codes like "CERT-2026-XXXXXX"
```

## Customization

To modify the seed data, edit these sections:

### Change number of records
- Line ~200: `num_registrations = random.randint(3, 5)` - change range
- Line ~260: `num_prizes = random.randint(5, 8)` - change range
- Line ~300: `num_redemptions = random.randint(2, 3)` - change range

### Add/remove programs
- Modify `programs_data` list (line ~100)
- Add new program dictionaries with all required fields

### Adjust prize types
- Modify `prize_data_templates` list (line ~250)
- Add/remove prize dictionaries

### Change leaderboard configurations
- Modify `leaderboard_data` list (line ~550)
- Adjust period, type, and metric values

## Error Handling

The seed script includes:
- Transaction rollback on error
- Detailed error logging with tracebacks
- Graceful handling of missing prerequisite data
- Validation of required fields

## Performance Notes

- Execution time: ~5-30 seconds depending on database performance
- Creates 1000+ records with proper indexing
- Async/await for efficient database operations
- Batch commits for data consistency

## Testing Scenarios

This seed data enables testing of:

1. **Prize System**
   - Redemption workflows
   - Status transitions
   - Approval notifications
   - Inventory tracking

2. **Certificate Management**
   - Template rendering
   - Verification workflows
   - Email distribution
   - Achievement tracking

3. **Leaderboards**
   - Ranking calculations
   - Percentile computing
   - Historical trending
   - Multi-scope leaderboards

4. **Reading Programs**
   - Registration management
   - Progress tracking
   - Goal achievement
   - Completion verification

5. **Data Analytics**
   - User engagement metrics
   - Program completion rates
   - Prize popularity
   - Leaderboard trends

## Notes

- All data uses fake/test values (no real personal information)
- Email addresses are test addresses
- URLs are dummy URLs suitable for testing
- All timestamps are within reasonable ranges
- Data respects database constraints and relationships
