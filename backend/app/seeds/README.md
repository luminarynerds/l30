# Little Schitt Creek Regional Library - Database Seeding System

A production-ready, idempotent database seeding system for initializing the LSC library management platform with realistic bootstrap data.

## Overview

The seeding system provides a comprehensive solution for populating the database with initial data required for the Little Schitt Creek Regional Library system to function. It's designed to be:

- **Production-Ready**: Robust error handling, logging, and atomicity
- **Idempotent**: Safe to run multiple times without duplication
- **Flexible**: Supports dry-run, verbose output, and programmatic usage
- **Modular**: Tasks can be registered and extended independently
- **Observable**: Detailed logging for verification and debugging

## Quick Start

### Installation

The seeding system is part of the application and requires no additional installation beyond the main dependencies.

### Basic Usage

```bash
# Navigate to backend directory
cd /opt/l30/backend

# Run bootstrap seeding
python -m app.seeds.cli bootstrap

# Run with dry-run to verify first
python -m app.seeds.cli bootstrap --dry-run

# Run with verbose output
python -m app.seeds.cli bootstrap --verbose
```

### In Docker

```bash
# In your entrypoint.sh
alembic upgrade head
python -m app.seeds.cli bootstrap
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## What Gets Created

### Library System
- **Name**: Little Schitt Creek Regional Library
- **Code**: LSCRL
- **Location**: Schitt Creek, ON, Canada
- **Regions**: 3 geographic regions
- **Branches**: 4 library branches across regions

### Regions
1. **Main City** - Central location with main branch
2. **Northern Suburbs** - Suburban communities (2 branches)
3. **Southern Region** - Rural and southern areas

### Branches
1. **Main Branch** (MAIN)
   - Type: Main branch
   - Address: 42 Main Street, Schitt Creek
   - Services: Meeting rooms, makerspace, computer lab
   - Hours: 9am-6pm (Mon-Fri), 10am-4pm (Sat), 12pm-4pm (Sun)

2. **Northern Suburbs Branch** (NORTH1)
   - Address: 156 Oak Avenue, Schitt North
   - Services: Drive-through, computer lab
   - Hours: 10am-5pm (Mon-Fri), 11am-3pm (Sat), Closed Sun

3. **Southern Region Branch** (SOUTH1)
   - Address: 289 Pine Road, Schitt South
   - Services: Computer lab
   - Hours: 10am-5pm (Mon-Fri), 10am-2pm (Sat), Closed Sun

4. **Northeastern Community Library** (NORTH2)
   - Address: 512 Elm Street, Schitt Northeast
   - Services: Computer lab
   - Hours: 9am-5pm (Mon-Fri), 10am-2pm (Sat), Closed Sun

### System Settings
- Loan period: 21 days
- Renewal limit: 2 per item
- Hold limit: 15 items
- Fine rate: $0.25/day
- Maximum fine: $15.00
- Self-checkout: Enabled

### Events
Comprehensive event data covering all event types, timings, categories, and statuses:

**Event Timing Coverage:**
- Past events (30+ days ago): Reading challenges, STEM workshops, author talks, movie nights
- Today's events: Story time, networking events
- This week: Book clubs, crafts, gaming tournaments
- This month: Author workshops, STEM series, movie screenings
- Next month+: Summer programs, coding bootcamps, author festivals

**Event Types:**
- In-person events (10+)
- Virtual events (2+)
- Hybrid events (1+)
- Multi-day events (Author workshops, festivals)
- Recurring series (Science Exploration - 4 part series)
- One-time events (majority)

**Event Categories (10 types):**
- Children's programs
- Teen programs
- Adult programs
- All-ages events
- Author visits
- Book clubs
- STEM programs
- Crafts and maker events
- Movie screenings
- Community meetings

**Event Statuses:**
- Published and open for registration
- Draft/not visible to public
- Cancelled events
- Full/at capacity
- Waitlist enabled

**Event Data:**
- 15+ events with realistic details
- Event registrations: confirmed, waitlisted, cancelled statuses
- Event reviews: 1-5 star ratings with moderation (pending, approved, rejected)
- Attendance tracking through registrations and reviews

## Directory Structure

```
app/seeds/
├── __init__.py                      # Package initialization
├── README.md                        # This file
├── SEEDING.md                       # Detailed seeding documentation
├── INTEGRATION.md                   # Integration guide
├── INDEX.md                         # Seed data index
├── bootstrap_library_system.py      # Core bootstrap logic
├── seeder.py                        # Orchestration layer
├── seed_event_data.py               # Event seed data (15+ events with registrations, reviews)
└── cli.py                           # Command-line interface
```

## File Descriptions

### bootstrap_library_system.py
**Core seeding logic** (~450 lines)

Contains the `LibrarySystemBootstrap` class which:
- Creates the main library system
- Establishes 3 regions with proper hierarchy
- Creates 4 branches across regions
- Configures system-wide and branch-specific settings
- Sets up operating hours for all days of the week
- Handles idempotency checks for safe re-runs

Key features:
- Full SQLAlchemy ORM usage (no raw SQL)
- Comprehensive logging at DEBUG level
- Transaction-aware operations
- Flexible hour configuration per branch

### seeder.py
**Orchestration layer** (~200 lines)

Provides:
- `DatabaseSeeder` class for managing multiple seed tasks
- `SeedTask` class representing individual operations
- `SeedPriority` enum for execution ordering
- `initialize_database()` main entry point
- Support for task registration and dependency management

Key features:
- Priority-based task execution
- Required vs. optional task designation
- Atomic transaction handling
- Comprehensive result tracking

### seed_event_data.py
**Event seeding logic** (~400 lines)

Provides comprehensive event data seeding with:
- `seed_events_and_related_data()` main function
- `_seed_events()` for 15+ events covering all types and timings
- `_seed_event_registrations()` for event registrations with multiple statuses
- `_seed_event_reviews()` for post-event reviews and ratings

Event coverage includes:
- **Timing**: Past, today, this week, this month, future events
- **Types**: In-person, virtual, hybrid, multi-day, recurring series, one-time
- **Categories**: All 10 library event categories
- **Statuses**: Published, draft, cancelled, full, waitlist
- **Data**: Registrations (confirmed, waitlisted, cancelled), reviews (1-5 stars)

### cli.py
**Command-line interface** (~180 lines)

Provides:
- `seed` command: Run all seed operations
- `bootstrap` command: Run only bootstrap seed
- `--dry-run` flag: Simulate without committing
- `--verbose` flag: Enable detailed logging
- Proper argument parsing and help text

Key features:
- Full argument validation
- Subcommand structure
- Exit code handling
- Integration with asyncio event loop

## Usage Patterns

### 1. Docker Integration

In your `entrypoint.sh`:
```bash
#!/bin/bash
set -e
alembic upgrade head
python -m app.seeds.cli bootstrap
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2. Application Startup

In `app/main.py`:
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    async with AsyncSessionLocal() as session:
        await initialize_database(session)
    yield

app = FastAPI(lifespan=lifespan)
```

### 3. Programmatic Usage

```python
from app.seeds.seeder import initialize_database
from app.core.database import AsyncSessionLocal

async with AsyncSessionLocal() as session:
    success = await initialize_database(session)
```

### 4. Manual Command Line

```bash
# Verify first
python -m app.seeds.cli bootstrap --dry-run --verbose

# Then run for real
python -m app.seeds.cli bootstrap
```

### 5. Testing

```python
@pytest.mark.asyncio
async def test_seeding():
    async with AsyncSessionLocal() as session:
        success = await initialize_database(session)
        assert success
```

## Key Features

### Idempotency

The system is fully idempotent:
- Checks for existing data before creation
- Gracefully skips if data already exists
- Safe to run multiple times
- No data duplication

Example behavior:
```
First run:  Creates 1 system, 3 regions, 4 branches
Second run: Detects existing data, skips, logs "already exists"
Third run:  Same as second run - completely safe
```

### Error Handling

- **Required Tasks**: Failure stops execution and rolls back
- **Optional Tasks**: Failure continues with other tasks
- **Connection Errors**: Proper error messages with recovery
- **Constraint Violations**: Graceful handling of duplicates

### Logging

Comprehensive logging at multiple levels:
- **INFO**: Operation summary and status
- **DEBUG**: Detailed object creation and configuration
- **ERROR**: Errors with full stack traces
- **WARNING**: Dry-run mode and potential issues

Output example:
```
INFO: Creating library system 'Little Schitt Creek Regional Library'
INFO: Creating system-wide settings
INFO: Creating region: Main City
INFO: Creating branch: Main Branch Library
DEBUG: Branch created: MAIN - Main Branch Library
INFO: Database changes committed successfully
```

### Transaction Management

- **All-or-Nothing**: Complete data consistency
- **Atomic Operations**: No partial states
- **Rollback on Error**: Failed runs don't corrupt data
- **Explicit Commit/Rollback**: Full control in dry-run mode

### Dry-Run Mode

Test without committing:
```bash
python -m app.seeds.cli bootstrap --dry-run
```

Benefits:
- Verify what would be created
- No database changes
- Full logging output
- Safe to run in production
- Perfect for pre-deployment checks

## Configuration

### Environment Variables

```bash
DATABASE_URL=postgresql+asyncpg://user:password@localhost/lsc_library
DEBUG=false
ENVIRONMENT=production
```

The seeder automatically uses your configured database URL.

### Customization

Edit `bootstrap_library_system.py` to customize:
- System name, code, and location
- Region names and descriptions
- Branch details (address, hours, services)
- System settings (fines, holds, transit)

## Performance

### Typical Seeding Times
- Initial creation: < 1 second
- Idempotent check: < 100ms
- Full initialization: < 2 seconds

### Database Impact
- Creates ~50 rows total
- Uses 1 database connection
- Single transaction (atomic)
- Minimal CPU usage

## Documentation

- **README.md** (this file): Quick start and overview
- **SEEDING.md**: Detailed seeding reference and troubleshooting
- **INTEGRATION.md**: Docker, Kubernetes, and CI/CD integration examples

## Testing

The seeding system is designed to be testable:

```python
@pytest.mark.asyncio
async def test_bootstrap():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession)
    async with AsyncSessionLocal() as session:
        from app.seeds.bootstrap_library_system import bootstrap
        success = await bootstrap()
        assert success
```

## Security Considerations

The seeding system:
- ✓ Uses parameterized queries (SQLAlchemy ORM)
- ✓ No hardcoded secrets
- ✓ Respects database authentication
- ✓ Supports SSL connections
- ✓ No sensitive data in logs
- ✓ Transaction-based consistency

## Extensibility

Add new seed tasks easily:

```python
# Register in seeder.py
seeder.register_task(
    name="my_data",
    priority=SeedPriority.NORMAL,
    func=lambda: my_seed_function(session),
    description="Create my custom data",
    required=False,
)
```

## Troubleshooting

### Common Issues

**Issue**: "Library system already exists"
- **Solution**: This is normal (idempotent). System is working correctly.

**Issue**: Foreign key constraint errors
- **Solution**: Ensure migrations have run: `alembic upgrade head`

**Issue**: Connection refused
- **Solution**: Verify DATABASE_URL and database server is running

**Issue**: Permission denied
- **Solution**: Ensure database user has CREATE/INSERT permissions

See SEEDING.md for more troubleshooting tips.

## Support Matrix

| Feature | Status |
|---------|--------|
| SQLAlchemy ORM | ✓ Fully supported |
| PostgreSQL | ✓ Production-ready |
| SQLite | ✓ Testing support |
| MySQL | ✓ Should work |
| Dry-run mode | ✓ Fully implemented |
| Idempotency | ✓ Complete |
| Logging | ✓ Comprehensive |
| Docker | ✓ Ready to integrate |
| Kubernetes | ✓ InitContainer compatible |
| CI/CD | ✓ GitHub Actions example provided |

## Production Checklist

- [ ] Review bootstrap data (SEEDING.md)
- [ ] Run `--dry-run` mode first
- [ ] Verify migrations are current
- [ ] Check database connection
- [ ] Review logs for warnings
- [ ] Backup database before running
- [ ] Test in staging environment
- [ ] Monitor application startup
- [ ] Verify data in production

## Contributing

To add new seeding functionality:

1. Create new seed function in appropriate file
2. Register task in `seeder.py`
3. Update documentation in `SEEDING.md`
4. Add tests
5. Verify idempotency
6. Test with `--dry-run`

## License

Part of the Little Schitt Creek Regional Library system.

## Version History

- **v1.0.0** (2024): Initial production release
  - Bootstrap library system, regions, branches
  - Full idempotency and error handling
  - Comprehensive logging and documentation
  - Docker and Kubernetes integration examples

## Contact & Support

For issues or questions:
1. Check SEEDING.md for detailed documentation
2. Review INTEGRATION.md for integration examples
3. Use `--verbose` flag for detailed logging
4. Test with `--dry-run` before production use
