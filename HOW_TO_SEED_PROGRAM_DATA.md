# How to Seed Program Data

## Quick Start - Add Sample Programs

The **easiest** way to add data to your `programs` and `program_registrations` tables:

### Method 1: Direct SQL Insert (Fastest)

```bash
docker exec -i lsc-database psql -U lsc -d lsc_library <<'SQL'
-- Insert sample programs
INSERT INTO programs (
    title, description, program_type, audience, program_date,
    start_time, end_time, location_name, is_virtual,
    max_capacity, registration_required, expected_attendance,
    actual_attendance, status, facilitator_name,
    registered_count, attended_count, created_at, updated_at
) VALUES
    -- Children's Storytime
    ('Toddler Time', 'Interactive storytime for ages 0-3 with songs', 'storytime', 'children',
     CURRENT_DATE + INTERVAL '3 days', '10:00', '10:45', 'Children''s Story Corner', false,
     20, false, 15, 0, 'scheduled', 'Sarah Johnson', 0, 0, NOW(), NOW()),

    -- Teen Book Club
    ('YA Book Club', 'Young adult fiction discussion group', 'book_club', 'teen',
     CURRENT_DATE + INTERVAL '7 days', '16:00', '17:00', 'Teen Zone', false,
     15, true, 12, 0, 'scheduled', 'Michael Chen', 0, 0, NOW(), NOW()),

    -- Adult Technology Workshop
    ('Smartphone Basics', 'Learn to use your smartphone', 'technology', 'adult',
     CURRENT_DATE + INTERVAL '5 days', '14:00', '15:30', 'Computer Lab', false,
     12, true, 10, 0, 'scheduled', 'Emily Rodriguez', 0, 0, NOW(), NOW()),

    -- Senior Program
    ('Tech Help for Seniors', 'One-on-one tech assistance', 'technology', 'senior',
     CURRENT_DATE + INTERVAL '2 days', '11:00', '12:00', 'Computer Lab', false,
     8, true, 6, 0, 'scheduled', 'David Kim', 0, 0, NOW(), NOW()),

    -- Family Event
    ('Family Movie Night', 'Free family-friendly film screening', 'performance', 'all_ages',
     CURRENT_DATE + INTERVAL '10 days', '18:00', '20:00', 'Community Room A', false,
     50, false, 40, 0, 'scheduled', 'Staff', 0, 0, NOW(), NOW()),

    -- Completed program (for historical data)
    ('Science Explorers', 'Hands-on science experiments', 'stem', 'children',
     CURRENT_DATE - INTERVAL '7 days', '15:00', '16:00', 'Community Room A', false,
     20, true, 18, 16, 'completed', 'Jessica Martinez', 18, 16, NOW(), NOW());

SELECT 'Created ' || COUNT(*) || ' sample programs' FROM programs WHERE created_at > NOW() - INTERVAL '1 minute';
SQL
```

### Method 2: Using Python Seed Script

1. **Create the seed script:**

```bash
cat > /opt/lsc/backend/scripts/seed_programs_simple.py << 'PYTHON'
#!/usr/bin/env python3
"""Simple program seeding script."""
import asyncio
import sys
from datetime import date, time, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import async_session_maker


async def seed():
    async with async_session_maker() as session:
        # Insert sample programs
        await session.execute(text("""
            INSERT INTO programs (
                title, description, program_type, audience, program_date,
                start_time, end_time, location_name, is_virtual,
                max_capacity, registration_required, expected_attendance,
                actual_attendance, status, facilitator_name,
                registered_count, attended_count, created_at, updated_at
            ) VALUES
            ('Toddler Time', 'Interactive storytime', 'storytime', 'children',
             CURRENT_DATE + 3, '10:00', '10:45', 'Story Corner', false,
             20, false, 15, 0, 'scheduled', 'Sarah', 0, 0, NOW(), NOW()),
            ('YA Book Club', 'Teen fiction discussion', 'book_club', 'teen',
             CURRENT_DATE + 7, '16:00', '17:00', 'Teen Zone', false,
             15, true, 12, 0, 'scheduled', 'Michael', 0, 0, NOW(), NOW()),
            ('Smartphone Basics', 'Phone tutorial', 'technology', 'adult',
             CURRENT_DATE + 5, '14:00', '15:30', 'Computer Lab', false,
             12, true, 10, 0, 'scheduled', 'Emily', 0, 0, NOW(), NOW())
        """))

        await session.commit()
        print("✅ Created 3 sample programs!")

if __name__ == "__main__":
    asyncio.run(seed())
PYTHON

chmod +x /opt/lsc/backend/scripts/seed_programs_simple.py
```

2. **Run it:**

```bash
docker cp /opt/lsc/backend/scripts/seed_programs_simple.py lsc-backend:/app/scripts/
docker exec lsc-backend python3 /app/scripts/seed_programs_simple.py
```

### Method 3: Via API (Recommended for Production)

Once you have API endpoints for programs, use them to create data:

```bash
curl -X POST http://localhost/api/v1/programs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "Toddler Time",
    "description": "Interactive storytime for ages 0-3",
    "program_type": "storytime",
    "audience": "children",
    "program_date": "2026-02-20",
    "start_time": "10:00",
    "end_time": "10:45",
    "location_name": "Children'\''s Story Corner",
    "max_capacity": 20,
    "registration_required": false
  }'
```

## Verify the Data

```bash
# Check programs
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT id, title, program_type, audience, program_date, status
FROM programs
ORDER BY program_date DESC
LIMIT 10;"

# Count by type
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT program_type, COUNT(*)
FROM programs
GROUP BY program_type;"

# Count by status
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT status, COUNT(*)
FROM programs
GROUP BY status;"
```

## Valid Enum Values

### program_type
- `storytime`
- `workshop`
- `book_club`
- `lecture`
- `performance`
- `educational`
- `recreational`
- `outreach`
- `reading_program`
- `technology`
- `arts_crafts`
- `stem`
- `music`
- `other`

### audience
- `children` (ages 0-12)
- `teen` (ages 13-18)
- `adult` (ages 19-64)
- `senior` (ages 65+)
- `family` (mixed ages)
- `all_ages`

### status
- `planned` - Initial planning stage
- `scheduled` - Confirmed and ready
- `in_progress` - Currently happening
- `completed` - Finished
- `cancelled` - Cancelled
- `postponed` - Delayed to future date

## Adding Program Registrations

To add registrations for programs that require them:

```bash
docker exec -i lsc-database psql -U lsc -d lsc_library <<'SQL'
-- First, get a program ID that requires registration
SELECT id, title FROM programs WHERE registration_required = true LIMIT 1;

-- Then insert registrations (replace <program_id> and <patron_id> with actual IDs)
INSERT INTO program_registrations (
    program_id, patron_id, status, attended,
    age_group, resident_status,
    registered_at, created_at, updated_at
) VALUES
    (<program_id>, <patron_id>, 'registered', false,
     'adult_19_64', 'resident', NOW(), NOW(), NOW());
SQL
```

## Bulk Data Generation

For generating lots of test data, use the comprehensive seed script I created:

```bash
# This script creates 100+ programs with realistic data
docker exec lsc-backend python3 /app/scripts/seed_programs_sql.py
```

But first, fix the role query to use uppercase roles like `STAFF`, `ADMIN`, etc.

## Troubleshooting

**Problem:** "invalid input value for enum"
**Solution:** Check valid enum values above. Values are case-sensitive and lowercase.

**Problem:** "column does not exist"
**Solution:** Verify migrations are applied:
```bash
docker exec lsc-backend alembic current
# Should show: 004_create_program_tables (head)
```

**Problem:** No patrons for registrations
**Solution:** Create patron accounts first:
```bash
docker exec lsc-backend python3 /app/scripts/seed_test_accounts.py
```

## Next Steps

1. **Create API endpoints** for programs in `/app/api/v1/programs.py`
2. **Create frontend UI** to display and manage programs
3. **Add scheduled jobs** to auto-update program statuses
4. **Generate reports** from program attendance data

## Example: Monthly Report

```sql
-- Programs this month by type
SELECT
    program_type,
    COUNT(*) as total_programs,
    SUM(registered_count) as total_registered,
    SUM(attended_count) as total_attended
FROM programs
WHERE program_date >= DATE_TRUNC('month', CURRENT_DATE)
    AND program_date < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
GROUP BY program_type
ORDER BY total_programs DESC;
```

Happy seeding! 🌱
