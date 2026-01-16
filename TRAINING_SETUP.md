# Training/Learning Setup Guide

## Current Status

The LSC training/learning infrastructure **is fully implemented and integrated**, but currently **lacks patron-accessible course content**.

## The Issue

When patrons log in, they don't see any courses because:

1. **Patron Access Control:** The API filters courses by user role (backend/app/api/v1/learning.py:64-65):
   - Patrons can only see courses with `access_level = "patron"` and `is_published = True`
   - Staff see patron + staff courses
   - Admins see all courses

2. **Only Staff Course Exists:** The existing seed script (`backend/scripts/seed_staff_training.py`) creates "Library Essentials" with `access_level = "staff"`, making it invisible to patrons.

3. **No Patron Courses:** There are currently no courses in the database with `access_level = "patron"`.

## The Solution

### Option 1: Run the Patron Courses Seed Script (Recommended)

I've created a seed script that adds two patron-accessible courses:

**To run it:**

```bash
# If using Docker Compose:
docker-compose exec backend python /app/scripts/seed_patron_courses.py

# Or if using docker compose (no hyphen):
docker compose exec backend python /app/scripts/seed_patron_courses.py

# Or find your backend container name and run:
docker ps  # Find the backend container name
docker exec <backend-container-name> python /app/scripts/seed_patron_courses.py
```

**What it creates:**

1. **Digital Literacy Basics** (patron-level, 60 min)
   - Module 1: Getting Started with Computers (2 lessons)
   - Module 2: Using the Internet (2 lessons)
   - Topics: Mouse/keyboard, programs, web browsers, searching online

2. **Library Tour: Getting Started** (patron-level, 30 min)
   - Module 1: Welcome to the Library (3 lessons)
   - Topics: Library services, getting a card, finding books

Both courses are:
- ✅ Neurodivergent-friendly (clear language, calm pacing, self-paced)
- ✅ Accessible (text-based, structured)
- ✅ Published and ready for patron enrollment
- ✅ Include XP rewards and completion tracking

### Option 2: Create Courses via Admin UI

Alternatively, you can create patron courses through the admin interface:

1. Log in as an admin user
2. Navigate to `/admin/courses` (or wherever course management is)
3. Create a new course with:
   - `access_level`: **"patron"**
   - `is_published`: **true**
   - Add modules and lessons

### Option 3: Modify Existing Course Access Level

If you want patrons to access "Library Essentials":

```sql
-- Connect to your database and run:
UPDATE courses
SET access_level = 'patron'
WHERE title = 'Library Essentials';
```

**Warning:** This makes staff training visible to all patrons, which may not be desired.

## Verification

After seeding/creating patron courses:

1. **Check database:**
   ```bash
   docker-compose exec database psql -U lsc -d lsc_library -c "SELECT id, title, access_level, is_published FROM courses;"
   ```

2. **Test patron access:**
   - Log in as a patron user
   - Navigate to `/learn/catalog`
   - You should see the patron-level courses

3. **Test enrollment:**
   - Click on a course
   - Click "Enroll"
   - Start a lesson
   - Verify progress tracking works

## Files Modified/Created

- ✅ **Created:** `backend/scripts/seed_patron_courses.py` - Seed script for 2 patron courses
- ✅ **Created:** `TRAINING_SETUP.md` - This documentation

## What's Already Wired Up

Everything else is already connected:

- ✅ API endpoints registered (`/api/v1/learning`, `/api/v1/learning-paths`, `/api/v1/training`)
- ✅ Database tables created (39 learning-related tables)
- ✅ Frontend routes defined (`/learn`, `/learn/catalog`, `/learn/course/:id`)
- ✅ Components implemented (LearnPage, CourseDetailPage, LessonViewerPage, etc.)
- ✅ Navigation links present (main nav includes "Learn" link)
- ✅ Authentication/authorization working
- ✅ Course enrollment system functional
- ✅ Progress tracking implemented
- ✅ Quiz system ready (70% passing threshold)
- ✅ Certificate generation working
- ✅ Gamification integrated (XP, achievements, streaks)
- ✅ Learning paths system operational
- ✅ Skills/gap analysis for staff development ready

## Next Steps

1. **Immediate:** Run the patron courses seed script
2. **Verify:** Log in as a patron and browse courses
3. **Test:** Enroll in a course and complete a lesson
4. **Optional:** Create additional patron courses as needed

## Course Content Guidelines

When creating new patron courses, follow these best practices (already implemented in seed script):

### Neurodivergent-Friendly Design
- Clear, simple language
- Short paragraphs with headings
- No time pressure ("take your time", "go at your own pace")
- Calm, supportive tone
- Structured content with clear sections
- Sensory warnings where applicable

### Accessibility
- Text-based content (no required multimedia)
- `sensory_notes` field populated
- Multiple content variants when possible (audio, visual, text_only)
- High contrast text
- Keyboard navigable

### Engagement
- XP rewards per lesson and course
- Estimated time for each lesson
- Clear learning objectives
- Practice exercises/checkpoints
- Progress tracking throughout

## Troubleshooting

### "Still no courses showing for patrons"

**Check:**
1. Course has `access_level = "patron"` (not "staff" or "admin")
2. Course has `is_published = True`
3. Patron user is logged in (not anonymous)
4. Browser cache cleared (try hard refresh: Ctrl+Shift+R)
5. Check browser console for API errors

**Debug:**
```bash
# Check what the API returns for a patron
curl -H "Authorization: Bearer <patron-token>" http://localhost:8000/api/v1/learning/courses

# Verify courses in database
docker-compose exec database psql -U lsc -d lsc_library -c \
  "SELECT id, title, access_level, is_published FROM courses;"
```

### "Seed script fails with connection error"

**Check:**
- Database container is running: `docker-compose ps database`
- Database URL is correct in seed script
- Database name matches: `lsc_library`
- User credentials: `lsc` / `lsc_dev_pwd`

**Fix:**
```bash
# Restart database
docker-compose restart database

# Check logs
docker-compose logs database

# Verify connection
docker-compose exec database psql -U lsc -d lsc_library -c "SELECT version();"
```

### "Patrons see staff courses"

**Issue:** Course `access_level` is incorrect.

**Fix:**
```sql
UPDATE courses
SET access_level = 'patron'
WHERE access_level = 'staff'
AND title IN ('Course Name 1', 'Course Name 2');
```

## Summary

**What was missing:** Patron-level course content (data seeding issue)

**What was NOT missing:** All infrastructure, APIs, UI, and features are fully implemented

**How to fix:** Run `backend/scripts/seed_patron_courses.py` to create 2 sample patron courses

**Time to fix:** < 1 minute to run the seed script

---

**Created:** January 16, 2026
**Status:** ✅ Solution Ready - Awaiting Seed Script Execution
