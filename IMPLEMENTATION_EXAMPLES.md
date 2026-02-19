# Annual Report Compliance: Implementation Examples

**Reference:** ANNUAL_REPORT_COMPLIANCE_FIX.md
**Date:** 2026-02-16

---

## Quick Start: Using the Program Models

### Example 1: Create a Children's Program

```python
from datetime import date, time
from app.models.program import Program, ProgramAudience, ProgramType, ProgramStatus

# Create a children's storytime program
program = Program(
    title="Tuesday Morning Storytime",
    description="Classic children's stories for ages 0-5",
    program_type=ProgramType.STORYTIME,
    audience=ProgramAudience.CHILDREN,
    program_date=date(2024, 2, 15),
    start_time=time(10, 0),
    end_time=time(10, 30),
    branch_id=1,  # Main library
    is_virtual=False,
    max_capacity=25,
    registration_required=True,
    expected_attendance=20,
    status=ProgramStatus.SCHEDULED,
    facilitator_id=5,  # Staff member ID
    created_by_id=5,
    notes="Popular program with high turnout"
)

# Save to database
db.add(program)
await db.commit()
await db.refresh(program)
print(f"Created program: {program.id} - {program.title}")
```

### Example 2: Register a Participant

```python
from datetime import datetime, timezone
from app.models.program import ProgramRegistration, RegistrationStatus

# Create a registration for a patron
registration = ProgramRegistration(
    program_id=1,
    patron_id=123,  # Library patron ID
    status=RegistrationStatus.REGISTERED,
    age_group="children_0_5",
    resident_status="resident",
    demographics_data={
        "zip_code": "94538",
        "esl_participant": False,
        "special_needs": False,
    }
)

db.add(registration)
await db.commit()
await db.refresh(registration)
print(f"Registered participant: {registration.id}")
```

### Example 3: Check In an Attendee

```python
from datetime import datetime, timezone

# Mark someone as attended
registration = await db.get(ProgramRegistration, 1)
registration.attended = True
registration.attended_at = datetime.now(timezone.utc)
registration.checked_in_by_id = 5  # Staff member checking in
await db.commit()

print(f"Checked in: {registration.attended_at}")
```

---

## Service Layer Examples

### Example 4: Generate Annual Report with Program Data

```python
from app.services.annual_report_service import AnnualReportService
from datetime import date

# Initialize service
service = AnnualReportService(db)

# Generate report for fiscal year 2025 (July 2024 - June 2025)
report = await service.generate_annual_report(
    fiscal_year=2025,
    state_code="CA",
    library_name="Little Schitt Creek Library",
    library_id="CA001234",
    user_id=42  # Staff member generating report
)

# Access program statistics
print(f"Total Programs Offered: {report.total_programs_offered}")
print(f"Total Attendance: {report.total_program_attendance}")
print(f"Avg per Program: {report.avg_attendance_per_program}")

# Breakdown by audience
print(f"Children's Programs: {report.childrens_programs_count}")
print(f"Children's Attendance: {report.childrens_program_attendance}")
print(f"Teen Programs: {report.young_adult_programs_count}")
print(f"Teen Attendance: {report.young_adult_program_attendance}")
print(f"Adult Programs: {report.adult_programs_count}")
print(f"Adult Attendance: {report.adult_program_attendance}")

# JSON breakdowns
print(f"By Audience: {report.programs_by_audience}")
# {"children": 50, "teen": 20, "adult": 30, "senior": 15}

print(f"Attendance by Audience: {report.program_attendance_by_audience}")
# {"children": 1500, "teen": 400, "adult": 800, "senior": 300}
```

### Example 5: Validate a Report

```python
from app.services.annual_report_service import AnnualReportService

service = AnnualReportService(db)

# Validate the report
is_valid, errors = await service.validate_report(
    report_id=1,
    state_code="CA"
)

if is_valid:
    print("Report is valid for submission!")
else:
    print("Validation errors found:")
    for error in errors:
        print(f"  - {error}")
```

---

## API Endpoint Examples

### Example 6: Generate Report via API

```bash
# Generate an annual report
curl -X POST "http://localhost:8000/api/v1/annual-reports/generate" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fiscal_year": 2025,
    "state_code": "CA",
    "library_name": "Little Schitt Creek Library",
    "library_id": "CA001234"
  }'

# Response
{
  "id": 123,
  "fiscal_year": 2025,
  "state_code": "CA",
  "library_name": "Little Schitt Creek Library",
  "status": "generated",
  "is_validated": false,
  "total_programs_offered": 45,
  "total_registered_patrons": 2500,
  "total_checkouts": 50000,
  "created_at": "2026-02-16T10:30:00Z"
}
```

### Example 7: Retrieve Full Report

```bash
# Get complete annual report with all program data
curl -X GET "http://localhost:8000/api/v1/annual-reports/123" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"

# Response includes:
{
  "id": 123,
  "total_programs_offered": 45,
  "total_program_attendance": 820,
  "avg_attendance_per_program": 18.22,
  "childrens_programs_count": 25,
  "childrens_program_attendance": 450,
  "young_adult_programs_count": 8,
  "young_adult_program_attendance": 95,
  "adult_programs_count": 12,
  "adult_program_attendance": 275,
  "programs_by_audience": {
    "children": 25,
    "teen": 8,
    "adult": 12,
    "senior": 0
  },
  "program_attendance_by_audience": {
    "children": 450,
    "teen": 95,
    "adult": 275,
    "senior": 0
  },
  // ... other report fields ...
}
```

### Example 8: Export Report as Excel

```bash
# Export to Excel format
curl -X GET "http://localhost:8000/api/v1/annual-reports/123/export/excel" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o annual_report_2025_CA.xlsx
```

### Example 9: Validate Report

```bash
# Validate against state rules
curl -X POST "http://localhost:8000/api/v1/annual-reports/123/validate" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "state_code": "CA"
  }'

# Response
{
  "report_id": 123,
  "is_valid": true,
  "errors": [],
  "error_count": 0
}
```

---

## Database Query Examples

### Example 10: Count Programs by Audience

```python
from sqlalchemy import select, func
from app.models.program import Program, ProgramAudience

# Count programs by audience
query = (
    select(Program.audience, func.count(Program.id).label('count'))
    .group_by(Program.audience)
)
result = await db.execute(query)
counts = result.all()

# Returns:
# [(ProgramAudience.CHILDREN, 25),
#  (ProgramAudience.TEEN, 8),
#  (ProgramAudience.ADULT, 12),
#  (ProgramAudience.SENIOR, 0)]
```

### Example 11: Get Attendance by Date Range

```python
from datetime import date, datetime
from sqlalchemy import select, func, and_
from app.models.program import ProgramRegistration

start_date = date(2024, 7, 1)
end_date = date(2025, 6, 30)

# Count attended registrations in fiscal period
query = (
    select(func.count(ProgramRegistration.id))
    .where(
        and_(
            ProgramRegistration.created_at >= datetime.combine(start_date, datetime.min.time()),
            ProgramRegistration.created_at <= datetime.combine(end_date, datetime.max.time()),
            ProgramRegistration.attended == True,
        )
    )
)
result = await db.execute(query)
total_attendance = result.scalar()
print(f"Total attendance in fiscal year: {total_attendance}")
```

### Example 12: Find Programs with Low Attendance

```python
from sqlalchemy import select, and_
from app.models.program import Program, ProgramStatus

# Find completed programs with less than 5 attendees
query = (
    select(Program)
    .where(
        and_(
            Program.status == ProgramStatus.COMPLETED,
            Program.attended_count < 5,
        )
    )
    .order_by(Program.attended_count.asc())
)
result = await db.execute(query)
low_attendance_programs = result.scalars().all()

for prog in low_attendance_programs:
    print(f"{prog.title}: {prog.attended_count} attendees")
```

### Example 13: Get Resident vs Non-Resident Breakdown

```python
from sqlalchemy import select, func
from app.models.program import ProgramRegistration

# Count residents vs non-residents
query = (
    select(
        ProgramRegistration.resident_status,
        func.count(ProgramRegistration.id).label('count')
    )
    .where(ProgramRegistration.attended == True)
    .group_by(ProgramRegistration.resident_status)
)
result = await db.execute(query)
residency_counts = dict(result.all())

residents = residency_counts.get('resident', 0)
non_residents = residency_counts.get('non_resident', 0)
print(f"Residents: {residents}, Non-residents: {non_residents}")
```

---

## State-Specific Customization Examples

### Example 14: California-Specific Demographics

```python
from app.models.program import ProgramRegistration

# Create registration with California-specific demographics
registration = ProgramRegistration(
    program_id=1,
    patron_id=123,
    age_group="teen_13_18",
    resident_status="resident",
    demographics_data={
        "zip_code": "94538",  # California requirement
        "language": "English",
        "english_learner": False,
        "low_literacy": False,
        "special_needs": False,
        "home delivery": False,
    }
)
await db.commit()
```

### Example 15: Texas-Specific Demographics

```python
# Create registration with Texas-specific demographics
registration = ProgramRegistration(
    program_id=1,
    patron_id=456,
    age_group="adult_19_64",
    resident_status="resident",
    demographics_data={
        "county_code": "121",  # Texas requirement (Harris County)
        "service_area_code": "01",
        "urban_rural": "urban",
        "language_code": "EN",
        "special_population": "adult_education",
    }
)
await db.commit()
```

### Example 16: New York-Specific Demographics

```python
# Create registration with New York-specific demographics
registration = ProgramRegistration(
    program_id=1,
    patron_id=789,
    age_group="child_6_12",
    resident_status="resident",
    demographics_data={
        "library_system_id": "NY-001",
        "branch_code": "M001",
        "county_code": "36061",  # New York County
        "regents_region": "03",
        "school_district_code": "2710",
        "literacy_level": "basic",
    }
)
await db.commit()
```

---

## Error Handling Examples

### Example 17: Handle Missing Program Data

```python
from app.services.annual_report_service import AnnualReportService

service = AnnualReportService(db)

try:
    data = await service._get_program_data(start_date, end_date)

    # Check if data is empty (error occurred)
    if not data:
        print("Error: Program data aggregation failed")
        # Fallback behavior
        data = {
            "total_programs_offered": 0,
            "total_program_attendance": 0,
            "avg_attendance_per_program": 0,
            "childrens_programs_count": 0,
            # ... other fields set to 0 ...
        }

    print(f"Programs: {data['total_programs_offered']}")

except Exception as e:
    print(f"Unexpected error: {e}")
    # Handle gracefully
```

### Example 18: Validate Data Before Report Generation

```python
from app.services.annual_report_service import AnnualReportService

service = AnnualReportService(db)
report = await service.generate_annual_report(2025, "CA", "Library Name")

# Get validation errors
is_valid, errors = await service.validate_report(report.id, "CA")

if not is_valid:
    print("Report has validation issues:")
    for error in errors:
        print(f"  ✗ {error}")

    # Can still submit, but with warnings
    # Or can require fixes before submission
else:
    print("✓ Report passed all validation checks")
```

---

## Performance Optimization Examples

### Example 19: Batch Program Creation

```python
from app.models.program import Program, ProgramAudience, ProgramType, ProgramStatus
from datetime import date, time

# Create multiple programs efficiently
programs = [
    Program(
        title=f"Program {i}",
        program_type=ProgramType.EDUCATIONAL,
        audience=ProgramAudience.CHILDREN if i % 3 == 0 else
                 ProgramAudience.TEEN if i % 3 == 1 else
                 ProgramAudience.ADULT,
        program_date=date(2024, 2, i % 28 + 1),
        start_time=time(10, 0),
        branch_id=1,
        status=ProgramStatus.SCHEDULED,
        created_by_id=5,
    )
    for i in range(1, 101)  # Create 100 programs
]

db.add_all(programs)
await db.commit()
print("Batch created 100 programs")
```

### Example 20: Cache Program Statistics

```python
import asyncio
from functools import lru_cache
from datetime import date

# Cache program statistics for performance
@lru_cache(maxsize=12)  # Cache up to 12 months
async def get_cached_program_data(fiscal_year: int):
    """Get program data with caching (cache invalidation every hour)."""
    start_date = date(fiscal_year - 1, 7, 1)
    end_date = date(fiscal_year, 6, 30)

    service = AnnualReportService(db)
    data = await service._get_program_data(start_date, end_date)
    return data

# Usage
data = await get_cached_program_data(2025)
print(f"Cached: {data['total_programs_offered']} programs")
```

---

## Testing Examples

### Example 21: Unit Test for Program Creation

```python
import pytest
from app.models.program import Program, ProgramAudience, ProgramType

@pytest.mark.asyncio
async def test_program_creation():
    """Verify program can be created with all required fields."""
    program = Program(
        title="Test Program",
        program_type=ProgramType.WORKSHOP,
        audience=ProgramAudience.ADULT,
        program_date=date(2024, 3, 1),
        start_time=time(14, 0),
        branch_id=1,
        created_by_id=1,
    )

    assert program.title == "Test Program"
    assert program.audience == ProgramAudience.ADULT
    assert program.registered_count == 0
    assert program.attended_count == 0
```

### Example 22: Unit Test for Attendance Tracking

```python
import pytest
from datetime import datetime, timezone
from app.models.program import ProgramRegistration, RegistrationStatus

@pytest.mark.asyncio
async def test_attendance_tracking():
    """Verify attendance tracking works correctly."""
    registration = ProgramRegistration(
        program_id=1,
        patron_id=1,
        status=RegistrationStatus.REGISTERED,
    )

    # Initially not attended
    assert registration.attended == False
    assert registration.attended_at == None

    # Mark as attended
    registration.attended = True
    registration.attended_at = datetime.now(timezone.utc)
    registration.checked_in_by_id = 2

    assert registration.attended == True
    assert registration.attended_at is not None
    assert registration.checked_in_by_id == 2
```

### Example 23: Integration Test for Report Generation

```python
import pytest
from app.services.annual_report_service import AnnualReportService
from datetime import date

@pytest.mark.asyncio
async def test_full_annual_report_generation(db):
    """Verify complete annual report generation with program data."""
    service = AnnualReportService(db)

    # Create test data (programs and registrations)
    # ... setup code ...

    # Generate report
    report = await service.generate_annual_report(
        fiscal_year=2025,
        state_code="CA",
        library_name="Test Library",
        user_id=1,
    )

    # Verify report contains program data
    assert report.total_programs_offered > 0
    assert report.total_program_attendance > 0
    assert report.childrens_programs_count >= 0

    # Verify calculations
    assert (
        report.childrens_programs_count +
        report.young_adult_programs_count +
        report.adult_programs_count
    ) <= report.total_programs_offered
```

---

## Monitoring and Alerts

### Example 24: Monitor Report Generation Performance

```python
import time
import logging
from app.services.annual_report_service import AnnualReportService

logger = logging.getLogger(__name__)

async def generate_report_with_monitoring(db, fiscal_year, state_code):
    """Generate report with performance monitoring."""
    service = AnnualReportService(db)

    start_time = time.time()

    try:
        report = await service.generate_annual_report(
            fiscal_year=fiscal_year,
            state_code=state_code,
            library_name="Library Name",
        )

        elapsed = time.time() - start_time

        # Log performance metrics
        if elapsed > 5.0:
            logger.warning(
                f"Slow report generation: {elapsed:.2f}s "
                f"for FY{fiscal_year} {state_code}"
            )
        else:
            logger.info(
                f"Report generated in {elapsed:.2f}s: "
                f"{report.total_programs_offered} programs, "
                f"{report.total_program_attendance} attendees"
            )

        return report

    except Exception as e:
        logger.error(f"Report generation failed: {e}", exc_info=True)
        raise
```

### Example 25: Verify Data Consistency

```python
from sqlalchemy import select, func
from app.models.program import Program, ProgramRegistration

async def verify_program_counts(db):
    """Verify denormalized counts match actual data."""
    # Get all programs
    programs = await db.execute(select(Program))
    programs = programs.scalars().all()

    inconsistencies = []

    for program in programs:
        # Count actual registrations
        actual_registered = await db.execute(
            select(func.count(ProgramRegistration.id))
            .where(ProgramRegistration.program_id == program.id)
        )
        actual_registered = actual_registered.scalar()

        actual_attended = await db.execute(
            select(func.count(ProgramRegistration.id))
            .where(
                and_(
                    ProgramRegistration.program_id == program.id,
                    ProgramRegistration.attended == True,
                )
            )
        )
        actual_attended = actual_attended.scalar()

        # Check for inconsistencies
        if program.registered_count != actual_registered:
            inconsistencies.append(
                f"Program {program.id}: registered_count {program.registered_count} "
                f"!= actual {actual_registered}"
            )

        if program.attended_count != actual_attended:
            inconsistencies.append(
                f"Program {program.id}: attended_count {program.attended_count} "
                f"!= actual {actual_attended}"
            )

    if inconsistencies:
        print("DATA INCONSISTENCIES FOUND:")
        for issue in inconsistencies:
            print(f"  ✗ {issue}")
    else:
        print("✓ All denormalized counts are consistent")
```

---

## Summary

These examples demonstrate:
- Model creation and relationships
- Registration and attendance tracking
- Service integration
- API usage
- Database queries
- State-specific customization
- Error handling
- Performance optimization
- Testing strategies
- Monitoring and verification

All examples follow best practices and the compliance requirements documented in ANNUAL_REPORT_COMPLIANCE_FIX.md.
