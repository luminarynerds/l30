# Database Seeding Guide

Little Schitt Creek Regional Library System - Bootstrap Data Initialization

## Overview

The seeding system provides a robust, idempotent way to initialize the database with essential bootstrap data. It's designed to be:

- **Idempotent**: Safe to run multiple times - existing data is preserved
- **Modular**: Tasks can be registered and executed independently
- **Robust**: Comprehensive error handling and rollback support
- **Observable**: Detailed logging for verification and debugging
- **Flexible**: Supports dry-run mode and verbose output

## Architecture

### Components

1. **bootstrap_library_system.py**: Core seed logic
   - Creates the main library system
   - Establishes regions and branches
   - Configures system-wide and branch-specific settings
   - Sets up operating hours

2. **seeder.py**: Orchestration layer
   - `DatabaseSeeder`: Manages task registration and execution
   - `SeedTask`: Represents individual seed operations
   - `initialize_database()`: Main entry point

3. **cli.py**: Command-line interface
   - `seed`: Run all seed operations
   - `bootstrap`: Run only bootstrap seed

## Data Structure Created

### Library System
- **Code**: LSCRL
- **Name**: Little Schitt Creek Regional Library
- **Location**: Schitt Creek, ON, Canada

### Regions (3 total)
1. **Main City** (MAIN) - Central location
2. **Northern Suburbs** (NORTH) - Northern communities
3. **Southern Region** (SOUTH) - Southern and rural areas

### Branches (4 total)

#### Main Branch
- Code: MAIN
- Type: Main
- Region: Main City
- Address: 42 Main Street, Schitt Creek
- Hours: 9am-6pm (Mon-Fri), 10am-4pm (Sat), 12pm-4pm (Sun)
- Features: Meeting rooms, makerspace, computer lab
- Services: Drive-through book drop, self-checkout

#### Northern Suburbs Branch
- Code: NORTH1
- Type: Branch
- Region: Northern Suburbs
- Address: 156 Oak Avenue, Schitt North
- Hours: 10am-5pm (Mon-Fri), 11am-3pm (Sat), Closed Sun
- Features: Computer lab, drive-through
- Services: Self-checkout

#### Southern Region Branch
- Code: SOUTH1
- Type: Branch
- Region: Southern Region
- Address: 289 Pine Road, Schitt South
- Hours: 10am-5pm (Mon-Fri), 10am-2pm (Sat), Closed Sun
- Features: Computer lab
- Services: Self-checkout

#### Northeastern Community Library
- Code: NORTH2
- Type: Branch
- Region: Northern Suburbs
- Address: 512 Elm Street, Schitt Northeast
- Hours: 9am-5pm (Mon-Fri), 10am-2pm (Sat), Closed Sun
- Features: Computer lab
- Services: Self-checkout

## Usage

### Run All Seeds

```bash
# From /opt/l30/backend directory
python -m app.seeds.cli seed

# Or with poetry
poetry run python -m app.seeds.cli seed
```

### Run Bootstrap Seed Only

```bash
python -m app.seeds.cli bootstrap
```

### Dry-Run Mode (Verify Without Committing)

```bash
# Preview what would be created
python -m app.seeds.cli seed --dry-run

# With verbose output
python -m app.seeds.cli seed --dry-run --verbose
```

### Verbose Output for Debugging

```bash
python -m app.seeds.cli seed --verbose
```

### Programmatic Usage

```python
import asyncio
from app.core.database import AsyncSessionLocal
from app.seeds.seeder import initialize_database

async def init_db():
    async with AsyncSessionLocal() as session:
        success = await initialize_database(session)
        return success

result = asyncio.run(init_db())
```

### In Application Startup

```python
# In app/main.py or startup event handler
from app.seeds.seeder import initialize_database

@app.on_event("startup")
async def startup_event():
    async with AsyncSessionLocal() as session:
        # Only run if needed (checks idempotency)
        await initialize_database(session)
```

## Integration with Docker Entrypoint

Add to your `entrypoint.sh`:

```bash
#!/bin/bash
set -e

# Run migrations
alembic upgrade head

# Seed bootstrap data
python -m app.seeds.cli bootstrap

# Start the application
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Idempotency

The seeding system is fully idempotent:

1. **Existence Checks**: Each seed checks if data already exists
2. **Graceful Skipping**: Existing data is preserved, not recreated
3. **Safe Re-runs**: Can be executed multiple times without data duplication

Example:
```
First run:  Creates 1 system, 3 regions, 4 branches
Second run: Detects existing system, skips creation, logs "already exists"
```

## Database Commit Behavior

### Normal Mode
- All changes committed atomically
- Rollback on any error in required tasks

### Dry-Run Mode
- Changes simulated and logged
- All changes rolled back after completion
- Useful for verification before production

### Error Handling
- Required tasks: Failure stops execution and rolls back
- Optional tasks: Failure continues with other tasks
- Detailed error messages logged with stack traces

## Logging Output

### Standard Run
```
============================================================
Little Schitt Creek Regional Library - Bootstrap Seeding
============================================================
INFO: Creating library system 'Little Schitt Creek Regional Library'
INFO: Creating system-wide settings
INFO: Creating region: Main City
INFO: Creating region: Northern Suburbs
INFO: Creating region: Southern Region
INFO: Creating branch: Main Branch Library
INFO: Creating branch: Northern Suburbs Branch
INFO: Creating branch: Southern Region Branch
INFO: Creating branch: Northeastern Community Library
============================================================
Bootstrap Seeding Summary:
  Library Systems: 1
  Regions: 3
  Branches: 4
  Branch Hours: 28
============================================================
```

### Idempotent Run (Already Seeded)
```
============================================================
Little Schitt Creek Regional Library - Bootstrap Seeding
============================================================
INFO: Library system 'Little Schitt Creek Regional Library' already exists
============================================================
Bootstrap Seeding Summary:
  Library Systems: 0
  Regions: 0
  Branches: 0
  Branch Hours: 0
============================================================
```

### Dry-Run Mode
```
============================================================
Little Schitt Creek Regional Library - Bootstrap Seeding
============================================================
WARNING: DRY RUN MODE - No changes will be committed
INFO: Creating library system 'Little Schitt Creek Regional Library'
...
DRY RUN: Changes rolled back (not committed)
============================================================
```

## System Settings Created

Default system-wide configuration:

- **Circulation**
  - Loan period: 21 days
  - Renewals: 2 per item
  - Hold limit: 15 items
  - Checkout limit: 50 items

- **Fines**
  - Daily fine: $0.25
  - Maximum fine: $15.00
  - Lost item threshold: 30 days
  - Replacement cost: $20.00

- **Holds**
  - Pickup window: 7 days
  - Hold on available: Allowed

- **Transit**
  - Estimate: 3 days
  - Auto-approval: Enabled

- **Features**
  - Self-checkout: Enabled
  - Reciprocal borrowing: Disabled (can be enabled later)
  - Floating collections: Disabled (can be enabled per-branch)

## Extending the Seeding System

### Add a New Seed Task

```python
# In bootstrap_library_system.py or a new file
async def seed_new_data(session):
    # Check if already exists
    existing = await session.execute(select(MyModel).limit(1))
    if existing.scalar_one_or_none():
        logger.info("Data already exists")
        return True

    # Create new data
    item = MyModel(...)
    session.add(item)
    return True

# In seeder.py, register the task
seeder.register_task(
    name="new_data",
    priority=SeedPriority.NORMAL,
    func=lambda: seed_new_data(session),
    description="Seed new data",
    required=False,
)
```

## Troubleshooting

### "Library system already exists"
This is normal - the system is idempotent. If you need to reset:
```sql
DELETE FROM library_systems WHERE code = 'LSCRL' CASCADE;
```

### Migration errors before seeding
Run migrations first:
```bash
alembic upgrade head
python -m app.seeds.cli seed
```

### Foreign key constraint errors
Ensure migrations have run and created all tables:
```bash
alembic current  # Check current migration level
alembic upgrade head  # Run all pending migrations
```

### Connection pool exhausted
Increase database pool settings in config:
```python
DB_POOL_SIZE=20
DB_MAX_OVERFLOW=30
```

## Production Deployment

### Recommended Workflow

1. **Pre-deployment**
   ```bash
   # Verify migrations
   alembic upgrade head

   # Test seeds with dry-run
   python -m app.seeds.cli seed --dry-run
   ```

2. **Deployment**
   ```bash
   # entrypoint.sh runs:
   alembic upgrade head
   python -m app.seeds.cli seed
   ```

3. **Post-deployment**
   ```bash
   # Verify data
   psql $DATABASE_URL -c "SELECT COUNT(*) FROM library_systems;"
   ```

## FAQ

**Q: Will seeding delete my existing data?**
A: No, the system is fully idempotent. Existing data is preserved.

**Q: How often should I run seeding?**
A: Only once after initial setup. Subsequent runs are safe but unnecessary.

**Q: Can I customize the bootstrap data?**
A: Yes, edit `bootstrap_library_system.py` to modify the data structure.

**Q: What happens if seeding fails?**
A: All changes are rolled back, database state remains consistent.

**Q: Can I run seeding in production?**
A: Yes, it's safe to run multiple times. Use dry-run first to verify.

## Support

For issues or questions:
1. Check logs with `--verbose` flag
2. Review data in database directly
3. Run with `--dry-run` to verify without changes
