# Hardcoded Events Analysis

**Question:** Are any events hardcoded?

**Answer:** ✅ **YES** - Multiple sets of hardcoded events exist in seed/population scripts.

---

## Location of Hardcoded Events

### 1. `/backend/populate_library_content.py` (Primary Seed Script)

**Lines 74-90: EVENTS array**

Contains 15 hardcoded events with relative dates (offset from current time):

```python
EVENTS = [
    {
        "title": "Storytime for Toddlers",
        "desc": "Stories and songs for ages 2-4.",
        "start": now + timedelta(days=3, hours=10),
        "end": now + timedelta(days=3, hours=11),
        "loc": "Childrens Room",
        "audience": "Toddlers",
        "cat": "Story Time",
        "max": 20,
        "reg": False
    },
    # ... 14 more events
]
```

**Key Insight:** All dates use `now + timedelta(...)`, so they're always relative to current date. They never become "past" events unless the script isn't re-run.

### 2. `/backend/scripts/seed_comprehensive.py` (Comprehensive Seed)

**Contains 12+ hardcoded events:**

- "Neurodivergent Book Club: Unmasking Autism Discussion" - `now + 7 days`
- "Story Time: Sensory-Friendly Session" - `now + 5 days`
- "Tech Help Tuesday: AI Literacy" - `now + 9 days`
- "AI Tools Class: Introduction to ChatGPT" - `now + 10 days`
- "AI Tools Class: Building Custom GPTs" - `now + 17 days`
- "AI Tools Class: AI for Job Seekers" - `now + 24 days`
- "AI Tools Class: Fact-Checking and AI Literacy" - `now + 31 days`
- "Sports Cards Collectors Meetup" - `now + 3 days`
- "WNBA Watch Party: Championship Game" - `now + 8 days`
- "Sports Card Grading Workshop" - `now + 15 days`
- "WNBA Trivia Night" - `now + 22 days`
- And more...

### 3. `/backend/__tests__/mocks/handlers.ts` (Test Mock Data)

**Lines 61-79: mockEvents**

Contains 2 test events for MSW (Mock Service Worker):

```typescript
const mockEvents = {
  events: [
    {
      id: 1,
      title: 'Book Club Meeting',
      description: 'Monthly book club discussion',
      date: '2026-02-15T18:00:00Z',  // HARDCODED DATE
      location: 'Main Library',
      image: '/images/book-club.jpg',
    },
    {
      id: 2,
      title: 'Children\'s Story Time',
      description: 'Stories for children ages 3-7',
      date: '2026-02-10T14:00:00Z',  // HARDCODED DATE
      location: 'Children\'s Room',
      image: '/images/story-time.jpg',
    },
  ],
}
```

---

## Complete List of Hardcoded Events

### From `populate_library_content.py`:

| # | Title | Days Offset | Audience | Category | Registration |
|---|-------|-------------|----------|----------|---------------|
| 1 | Storytime for Toddlers | +3 | Toddlers | Story Time | No |
| 2 | Preschool Storytime | +5 | Preschool | Story Time | No |
| 3 | Mystery Book Club | +10 | Adults | Book Club | Yes |
| 4 | Teen Book Club Six of Crows | +14 | Teens | Book Club | Yes |
| 5 | Classics Book Club Pride and Prejudice | +21 | Adults | Book Club | Yes |
| 6 | Tech Help Smartphone Basics | +7 | Adults | Technology | Yes |
| 7 | Intro to 3D Printing | +18 | Teens/Adults | Technology | Yes |
| 8 | Author Visit Local Writers | +25 | All Ages | Author Event | No |
| 9 | Seed Library Launch | +30 | All Ages | Community | No |
| 10 | Summer Reading Kickoff | +45 | All Ages | Special Event | No |
| 11 | Knitting Circle | +4 | Adults | Crafts | No |
| 12 | Teen Art Lab Watercolor | +12 | Teens | Crafts | Yes |
| 13 | Creative Writing Workshop | +35 | Adults | Workshop | Yes |
| 14 | LEGO Build Night | +8 | Families | Family Event | No |
| 15 | Family Movie Night Encanto | +20 | Families | Family Event | No |

### From `seed_comprehensive.py`:

| # | Title | Days Offset | Type | Category |
|---|-------|-------------|------|----------|
| 1 | Neurodivergent Book Club: Unmasking Autism | +7 | book_club | - |
| 2 | Friday Cookie Social @ Elmdale | +4 | social | - |
| 3 | Tech Help Tuesday: AI Literacy | +9 | workshop | - |
| 4 | Story Time: Sensory-Friendly Session | +5 | children | - |
| 5 | Board Game Night | +12 | social | - |
| 6 | Writers Circle | +14 | workshop | - |
| 7 | AI Tools Class: Introduction to ChatGPT | +10 | workshop | - |
| 8 | AI Tools Class: Building Custom GPTs | +17 | workshop | - |
| 9 | AI Tools Class: AI for Job Seekers | +24 | workshop | - |
| 10 | AI Tools Class: Fact-Checking and AI Literacy | +31 | workshop | - |
| 11 | Sports Cards Collectors Meetup | +3 | social | Sports Cards |
| 12 | WNBA Watch Party: Championship Game | +8 | social | WNBA |
| 13 | Sports Card Grading Workshop | +15 | workshop | Sports Cards |
| 14 | WNBA Trivia Night | +22 | social | WNBA |

---

## Problem: Why Hardcoded Events Can Disappear

### Scenario 1: Database Not Re-seeded

**If:**
- Events are created with `now + timedelta(days=3)` on Feb 5, 2026
- Script is NOT re-run
- User visits page 10+ days later

**Then:**
- Event "Storytime for Toddlers" (originally Feb 8) is now in the PAST
- EventsPage applies `upcoming: true` filter by default
- Past event is HIDDEN from view
- User sees "No events found"

**Timeline:**

```
Feb 5: Script runs
├─ Creates "Storytime for Toddlers" on Feb 8 @ 10am
├─ All events set to: now + timedelta(days=X)
│
Feb 15 (10 days later):
├─ User visits /events page
├─ EventsPage applies: upcoming=true filter
├─ Query: SELECT * FROM events WHERE start_time > NOW()
├─ "Storytime" on Feb 8 is in PAST
├─ Query returns: 0 results
├─ User sees: "No events found" ❌
│  (But events exist in database!)
```

### Scenario 2: Multiple Script Runs Create Duplicates

**If:**
- `populate_library_content.py` runs on Feb 5
- Creates 15 events
- Script runs again on Feb 10

**Then:**
- Script checks: `SELECT id FROM events WHERE title = :t AND start_time > NOW()`
- Since dates are relative (`now + X`), second run creates NEW events with LATER dates
- Database now has multiple copies of same events at different times
- May cause confusion in listings

**Code Check (Lines 135-136):**

```python
r = await session.execute(text("SELECT id FROM events WHERE title = :t AND start_time > NOW()"), {"t": e["title"]})
if r.fetchone(): continue
```

✅ **Good:** Prevents duplicates by checking title + future date

### Scenario 3: Date Calculation Drift

**If:**
- Script runs at different times of day
- Uses `datetime.now()` without timezone awareness
- Might use UTC vs local time inconsistently

**Then:**
- Same event might have slightly different times
- Could cause filtering issues
- Could create duplicates

**Code Check (seed_comprehensive.py):**

```python
"start_time": datetime.now(timezone.utc) + timedelta(days=7, hours=18),
```

✅ **Good:** Uses `timezone.utc` for consistency

---

## Impact on Filtering Issues

### How Hardcoded Events Relate to Your Filtering Problem

1. **🔴 CRITICAL:** EventsPage has `upcoming: true` default filter
   - Hardcoded events become "past" if not re-seeded
   - Past events are hidden by default
   - User can't see events without clicking "Show Past Events"

2. **🟡 MEDIUM:** Script might not be re-running on schedule
   - If seed script runs daily, events always stay "upcoming"
   - If seed script runs once, events eventually become "past"
   - Depends on deployment configuration

3. **ℹ️ INFO:** Multiple seed scripts might conflict
   - `populate_library_content.py` creates 15 events
   - `seed_comprehensive.py` creates 12+ events
   - If both run, might have duplicate events or conflicts

---

## How to Check If Hardcoded Events Exist in Your Database

### Query 1: Count All Events

```sql
SELECT COUNT(*) as total_events,
       COUNT(CASE WHEN start_time > NOW() THEN 1 END) as upcoming,
       COUNT(CASE WHEN start_time <= NOW() THEN 1 END) as past
FROM events;
```

**Expected Output:**
```
total_events | upcoming | past
----------------------------------
    30       |    15    | 15    (if events are from hardcoded seeds)
    0        |    0     | 0     (if database is empty)
```

### Query 2: Check Event Age

```sql
SELECT title,
       start_time,
       EXTRACT(DAY FROM (NOW() - start_time)) as days_in_past,
       CASE
         WHEN start_time > NOW() THEN 'UPCOMING'
         ELSE 'PAST'
       END as status
FROM events
ORDER BY start_time DESC
LIMIT 10;
```

**Example Output:**
```
title                          | start_time            | days_in_past | status
---------------------------------------------------------------------------
Storytime for Toddlers        | 2026-02-08 10:00:00  | 0 days       | UPCOMING
Preschool Storytime           | 2026-02-10 10:00:00  | -2 days      | UPCOMING
Mystery Book Club             | 2026-02-15 18:00:00  | -7 days      | UPCOMING
Tech Help Smartphone Basics   | 2026-02-12 13:00:00  | -4 days      | UPCOMING
Family Movie Night Encanto    | 2026-02-25 18:00:00  | -17 days     | UPCOMING
```

### Query 3: Find Hardcoded Events by Title Pattern

```sql
SELECT title, count(*) as copies
FROM events
WHERE title IN (
  'Storytime for Toddlers',
  'Mystery Book Club',
  'Neurodivergent Book Club: Unmasking Autism Discussion',
  'AI Tools Class: Introduction to ChatGPT'
)
GROUP BY title
HAVING count(*) > 1;
```

**Shows if seeds were run multiple times**

---

## Recommended Actions

### 1. Check Last Seed Run Time

```bash
# Check if seed scripts exist and when they last ran
ls -la /backend/populate_library_content.py
ls -la /backend/scripts/seed_comprehensive.py

# Check database logs for INSERT activity
# (Depends on your database logging config)
```

### 2. Clear Old Hardcoded Events

If events are too old, consider clearing them:

```sql
-- BACKUP FIRST!

-- Delete past hardcoded events
DELETE FROM events
WHERE title IN (
  'Storytime for Toddlers',
  'Preschool Storytime',
  'Mystery Book Club',
  -- ... all hardcoded event titles
)
AND start_time < NOW();

-- Or delete ALL past events
DELETE FROM events
WHERE start_time < NOW() - INTERVAL '30 days';
```

### 3. Re-run Seed Scripts

```bash
# Run populate_library_content.py
python /backend/populate_library_content.py

# Or run comprehensive seed
python /backend/scripts/seed_comprehensive.py
```

### 4. Verify Seed Script Configuration

Check if seed scripts are:
- Scheduled to run periodically
- Running on deployment
- Being skipped in production

**Check docker-compose.yml or deployment config:**

```bash
grep -r "populate_library\|seed_comprehensive" docker-compose.yml Dockerfile* .github/
```

---

## Comparison: Hardcoded vs. API-Created Events

| Aspect | Hardcoded | API-Created |
|--------|-----------|-------------|
| **Location** | Code/Scripts | Database only |
| **Persistence** | Recreated on seed | Persists until deleted |
| **Date Handling** | Relative (`now + X`) | Absolute (specific date) |
| **Duplication Risk** | High if re-seeded | Low |
| **Visibility Issue** | Yes - becomes past | Only if not updated |
| **Filtering Impact** | High - affects all users | Only if filters applied |

---

## Summary

### Key Findings:

1. **✅ Hardcoded events DO exist** in two locations:
   - `populate_library_content.py` - 15 events
   - `seed_comprehensive.py` - 12+ events

2. **⚠️ CRITICAL ISSUE:**
   - Events use relative dates (`now + timedelta`)
   - Once past current date, they're hidden by default
   - EventsPage shows only "upcoming" by default
   - **This explains why users see empty events page!**

3. **🔴 Most Likely Cause of Empty Events Display:**
   - Seed script was run on old date
   - All hardcoded events are now in the PAST
   - `upcoming: true` filter hides them
   - User doesn't see "Show Past Events" button urgently

### Recommended Fix Priority:

1. **Immediate:** Add visual indicator to "Show Past Events" (as noted in previous report)
2. **Short-term:** Re-run seed scripts to refresh event dates
3. **Medium-term:** Change seed scripts to create recurring events
4. **Long-term:** Use API to create/manage events instead of hardcoded seeds

