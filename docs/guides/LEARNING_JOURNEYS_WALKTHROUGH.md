# Learning Journeys Walkthrough Guide

A hands-on guide to exploring the LSC Library System through **educational patron profiles**.

The system includes three detailed patron "journeys" that demonstrate how different library patrons engage with various services. This guide walks you through understanding them.

## Overview

Three educational personas show different ways to use the library:

1. **Carmen** - Neurodivergent patron discovering accessible services
2. **Amir** - First-time tech user building digital skills
3. **Sofia** - Creative maker exploring equipment and community

## Prerequisites

Before starting, make sure you have:

```bash
# 1. Backend running
docker compose up -d

# 2. Database populated with seed data
cd backend
python scripts/seed_learning_journeys.py
```

## Step 1: Explore the Learning Journeys Interactively

The fastest way to understand the journeys is through the interactive debug tool:

```bash
python debug_seeded_data.py --learn
```

This opens an interactive menu:

```
EXPLORATION MENU:
────────────────────────────────────────────────────────────────────────────────
  [1] Explore Learning Journeys
  [2] Discover Accessibility Features
  [3] Understand Course Enrollments
  [4] See Community Events
  [5] Check Digital Equity (Equipment Lending)
  [6] View Complete Patron Profile

Select an exploration (1-6, or q to quit):
```

### Option 1: Explore Learning Journeys

**What you'll see:** The three patron profiles with:
- Their name, email, and status
- Courses they're enrolled in
- Events they've registered for
- Items they've checked out

**Why it matters:** Shows how patrons use multiple features together
- Courses enable learning
- Events build community
- Item checkouts support goals

**Example output:**
```
────────────────────────────────────────────────────────────────────────────────
📖 Carmen's Accessibility Journey
────────────────────────────────────────────────────────────────────────────────
  Patron: Carmen Rivera (carmen.accessibility@library.test)
  Status: ACTIVE
  Accessibility: ADHD & Dyslexia - prefers sans-serif fonts, high contrast...

  📚 Courses (2):
     - Accessibility & You: Making the Library Work for You
     - Digital Literacy Basics

  🎪 Events (2):
     - Sensory-Friendly Library Social
     - Neurodiversity in Tech Workshop

  📖 Current Checkouts (3):
     - The New Jim Crow: Mass Incarceration in the Age of Colorblindness
     - Brazen: Rebel Ladies Who Changed the World
     - Neurodiversity: The Book that Changed Everything
```

**Teaching point:** Carmen's journey shows:
- How accessibility preferences are tracked
- How courses are matched to needs
- How events foster inclusive community
- How materials reflect inclusive values

### Option 2: Discover Accessibility Features

Shows how the system supports patrons with accessibility needs.

**What you'll see:**
- Patrons with documented accessibility needs
- Which accessibility features are enabled for each patron
- How preferences are configured

**Teaching point:** You'll learn:
- The `accessibility_needs` field on User model
- The `UserPreferences` model tracks: dyslexia_font, high_contrast, reduced_motion
- How to implement accessible features in your code

**Example output:**
```
ACCESSIBILITY FEATURES - Making the Library Inclusive
────────────────────────────────────────────────────────────────────────────────

Patrons with documented accessibility needs: 1

  • Carmen Rivera
    Needs: ADHD & Dyslexia - prefers sans-serif fonts, high contrast, reduced motion, clear structure
    Features enabled: Dyslexia-friendly font, High contrast mode, Reduced motion

💡 TEACHING POINT:
  The system tracks accessibility needs and applies preferences
  automatically. Developers can check user_preferences table
  to implement accessible UI patterns.
```

### Option 3: Understand Course Enrollments

Shows how courses organize learning progressions.

**What you'll see:**
- All courses in the system
- How many students are in each course
- Courses grouped by type (digital_literacy, accessibility, maker_training)

**Teaching point:** Understanding:
- Course types organize learning domains
- How enrollment links users to courses
- Progressive learning paths

**Example query:**
```
COURSE ENROLLMENTS - Learning Progression
────────────────────────────────────────────────────────────────────────────────

Courses available: 12

  📖 Digital Literacy Basics
     Type: digital_literacy | Enrollments: 2

  📖 Accessibility & You: Making the Library Work for You
     Type: accessibility | Enrollments: 1

  📖 Makerspace Orientation
     Type: maker_training | Enrollments: 1
```

### Option 4: See Community Events

Shows how events drive engagement.

**Teaching point:** Events are:
- Community touchpoints
- Registration tracking
- Interest pattern discovery

### Option 5: Check Digital Equity

Shows equipment lending (laptops, hotspots, etc.)

**Teaching point:** Modern libraries support:
- Equipment lending like traditional circulation
- Same checkout/hold system for tech
- Addressing digital divide

### Option 6: View Complete Patron Profile

Deep dive into a specific patron's complete activity.

**What you'll see:**
- Basic info (status, accessibility needs, member since)
- Circulation activity (checkouts, holds, fines)
- Learning activity (course enrollments, events)

**Why it matters:** Shows interconnected systems

## Step 2: Log In and Test As Each Persona

Test features with actual patron accounts.

### Test Credentials

| Patron | Email | Password |
|--------|-------|----------|
| Carmen | carmen.accessibility@library.test | Learning123! |
| Amir | amir.digital@library.test | Learning123! |
| Sofia | sofia.maker@library.test | Learning123! |

### Carmen - Accessibility Testing

Log in as Carmen to test:

1. **Accessibility features**
   - Check that dyslexia font, high contrast, reduced motion are available
   - Verify clear, structured UI
   - Test navigation simplicity

2. **Accessible materials**
   - View her current checkouts (high contrast, accessible formats)
   - Search for more accessible materials
   - Verify materials use clear language

3. **Community engagement**
   - View events she's registered for
   - See if events are marked "sensory-friendly" or "accessible"

**Expected:** Carmen sees a calm, structured, accessible interface.

### Amir - Digital Literacy Testing

Log in as Amir to test:

1. **Course progression**
   - View Digital Literacy Basics course
   - Check course modules
   - See progress tracking

2. **Digital resources**
   - Discover eBooks and audiobooks
   - Check for digital literacy resources
   - Look for beginner tutorials

3. **Digital equity services**
   - Check if laptop/hotspot lending is available
   - See if there are beginner tech guides

**Expected:** Amir sees progressive learning, beginner-friendly content, digital access support.

### Sofia - Makerspace Testing

Log in as Sofia to test:

1. **Makerspace courses**
   - View 3D Printer Training
   - View Laser Cutter Training
   - Check CNC Router Advanced

2. **Maker materials**
   - Browse design and engineering books
   - Search for DIY resources
   - Look for maker equipment guides

3. **Equipment details**
   - Check if makerspace room booking is available
   - See if equipment checkout is possible

**Expected:** Sofia sees maker community, certifications, creative equipment access.

## Step 3: Query the Database Directly

Understanding the data helps you build features.

### Find Carmen's Courses

```sql
SELECT u.email, c.name, c.course_type
FROM enrollment e
JOIN user u ON e.user_id = u.id
JOIN course c ON e.course_id = c.id
WHERE u.email LIKE '%accessibility%'
ORDER BY c.name;
```

### Find All Patrons in Makerspace

```sql
SELECT u.email, u.first_name, u.last_name, COUNT(DISTINCT c.id) as courses
FROM enrollment e
JOIN user u ON e.user_id = u.id
JOIN course c ON e.course_id = c.id
WHERE c.course_type = 'maker_training'
GROUP BY u.id, u.email, u.first_name, u.last_name;
```

### Track a Checkout Journey

```sql
SELECT
  ci.title,
  checkout.checked_out_at,
  checkout.due_date,
  checkout.status
FROM checkout
JOIN catalog_item ci ON checkout.item_id = ci.id
WHERE checkout.user_id = (
  SELECT id FROM "user" WHERE email = 'carmen.accessibility@library.test'
)
ORDER BY checkout.checked_out_at DESC;
```

### See Event Attendance Patterns

```sql
SELECT
  e.title,
  e.start_time,
  COUNT(DISTINCT er.id) as registrations
FROM event_registration er
JOIN event e ON er.event_id = e.id
GROUP BY e.id, e.title, e.start_time
ORDER BY registrations DESC;
```

## Step 4: Test End-to-End Workflows

Now use these personas to test system features.

### Workflow 1: Course → Enrollment → Progress

1. Log in as Amir
2. View his courses
3. Query: What courses is he in?
4. Test: Can you see his progress?
5. Extend: Add a new course module and verify he can see it

### Workflow 2: Event → Registration → Attendance

1. Log in as Carmen
2. View upcoming events
3. Check her registrations
4. Test: Can she unregister?
5. Test: Can she register for new events?

### Workflow 3: Library → Checkout → Return

1. Log in as Sofia
2. View her current checkouts
3. Try to renew an item
4. Try to place a hold on a new item
5. Test: Are holds shown in order?

### Workflow 4: Accessibility → Preferences → UI Adaptation

1. Log in as Carmen
2. Go to preferences
3. Check accessibility settings
4. Test: Does UI reflect her preferences?
5. Verify: High contrast, dyslexia font, reduced motion active?

## Step 5: Understand System Architecture

These journeys teach you:

### Data Model Relationships

```
User (patron)
  ├── Enrollments (courses)
  │   └── Course details
  ├── Checkouts (items)
  │   └── CatalogItem
  ├── Holds (reservations)
  │   └── CatalogItem
  ├── EventRegistrations
  │   └── Event details
  └── UserPreferences (accessibility)
```

### Feature Integration Points

**When a patron enrolls in a course:**
- Enrollment record created
- Course material becomes available
- Progress tracking starts
- Event notifications triggered

**When a patron checks out an item:**
- Checkout record created
- Availability status updates
- Hold queue processes
- Fine calculation begins
- Patron's reading history updates

**When a patron registers for an event:**
- Registration confirmed
- Patron notified
- Attendance tracking enabled
- Community engagement tracked

## Step 6: Apply Learnings to Development

### Build a Feature Checklist

When building a new feature, consider:

- [ ] Does it support Carmen's accessibility needs?
- [ ] Is it beginner-friendly for Amir's digital literacy journey?
- [ ] Does it enable Sofia's creative exploration?
- [ ] Does it track the right data?
- [ ] Can you query it from the database?
- [ ] Can you test it with these personas?

### Test Your Code

1. Create test data using these personas
2. Log in as each and test your feature
3. Query the database to verify data
4. Verify UI adapts to accessibility preferences
5. Ensure data relationships are correct

### Write Test Cases

Use the `test_seed_learning_journeys.py` tests as examples:

```python
async def test_my_feature_with_carmen(db):
    """Test feature with Carmen's accessibility needs."""
    result = await db.execute(
        select(User).where(User.email == "carmen.accessibility@library.test")
    )
    carmen = result.scalar_one_or_none()

    # Test your feature with Carmen's data
    assert ... # your assertions
```

## Advanced: Adding Your Own Journey

To create a new learning journey:

1. Add a new patron profile dict to `seed_learning_journeys.py`
2. Document their learning goal
3. Add courses they'd take
4. Add events they'd attend
5. Add items they'd check out
6. Update the walkthrough

This helps test your features with realistic user patterns.

## Troubleshooting

### "Patron not found" when running --learn

**Solution:** Run the seed script first:
```bash
python scripts/seed_learning_journeys.py
```

### Database connection errors

**Check:**
```bash
# Is database running?
docker compose ps | grep database

# Is DATABASE_URL set?
echo $DATABASE_URL

# Can you connect?
psql -h database -U lsc -d lsc_library -c "SELECT 1;"
```

### Accessibility features not showing in UI

**Check:**
1. UserPreferences record exists for patron
2. User accessibility_needs field is populated
3. Frontend code checks user_preferences
4. CSS/styles respect preferences

### Can't log in as test patron

**Verify:**
1. Patron account was seeded: `python scripts/seed_learning_journeys.py`
2. Password is correct (Learning123!)
3. Email is exact: `carmen.accessibility@library.test`
4. Account is_active = true in database

## Next Steps

- [ ] Run learning journeys seed script
- [ ] Explore with interactive debug tool
- [ ] Log in as each persona
- [ ] Test your feature with them
- [ ] Write tests using their data
- [ ] Document your findings

## Additional Resources

- [Seed Data Quick Start](/SEED_DATA_QUICK_START.md) - Comprehensive seeding guide
- [Accessibility Guide](/docs/features/accessibility.md) - Building accessible features
- [Testing Guide](/docs/development/testing.md) - Writing tests
- [API Documentation](/docs/api/) - REST endpoint reference
