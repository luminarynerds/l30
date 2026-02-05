# Comprehensive Testing Infrastructure

Complete guide to the LSC Library System's testing infrastructure for seeded data and end-to-end scenarios.

**Last Updated:** 2024
**Scope:** Backend tests, frontend tests, seed verification, CI/CD integration

---

## Quick Reference

### Run All Tests

```bash
# Backend tests
cd backend
pytest tests/ -v

# Backend seeded data tests
pytest tests/test_seeded_data_loading.py -v
pytest tests/test_seed_idempotency.py -v

# Frontend tests
cd frontend
npm test

# Verify seeded data
cd backend
python scripts/verify_seed_data.py
python scripts/verify_seeded_data_endpoints.py
```

### Initialize Test Database

```bash
cd backend
python scripts/init_db.py
python scripts/seed_comprehensive.py
python scripts/seed_test_accounts.py
```

---

## Components Overview

### 1. **Backend Testing Infrastructure**

#### Test Files

| File | Purpose | Tests |
|------|---------|-------|
| `tests/test_seeded_data_loading.py` | Verify seeded data exists in DB | 24+ |
| `tests/test_seed_idempotency.py` | Verify seeds are idempotent | 10+ |
| `tests/fixtures.py` | Advanced test fixtures & factories | Composite fixtures |
| `tests/database_setup.py` | DB initialization with Alembic support | Setup utilities |
| `tests/conftest.py` | Pytest configuration & basic fixtures | Core fixtures |

#### Key Features

✅ **Advanced Fixtures:**
- Composite fixtures (patron with checkouts, holds, fines)
- Factory pattern for bulk test data
- Database isolation between tests
- Flexible data creation builders

✅ **Idempotency Testing:**
- Each seed script runs 3+ times
- Verifies no duplicates created
- Ensures seeds safe for CI/CD

✅ **Database Initialization:**
- Alembic migration support (preferred)
- Fallback to raw table creation
- Environment-aware setup

### 2. **Frontend Testing Infrastructure**

#### Test Files

| File | Purpose |
|------|---------|
| `src/__tests__/integration/seeded-data-display.test.tsx` | Component display tests with seeded data |
| `src/__tests__/mocks/handlers-seeded-data.ts` | MSW handlers for all seeded endpoints |
| `src/__tests__/mocks/README.md` | MSW documentation |
| `src/__tests__/utils/mock-helpers.ts` | Mock data generators |

#### MSW Handlers Coverage

✅ **Endpoints with Handlers:**
- Catalog (20+ items)
- Events (5+ events)
- Reading Programs (3+ programs)
- Rooms (4+ rooms with amenities)
- Staff (4+ staff members)
- Databases (6+ subscriptions)
- Collections (4+ collections)
- Announcements
- Authentication (login, logout, refresh)
- Health check

### 3. **Docker & CI/CD Integration**

#### Files Modified

| File | Changes |
|------|---------|
| `backend/entrypoint.sh` | Added seed execution (conditional on environment) |
| `.github/workflows/backend-tests.yml` | Added seed loading & verification steps |
| `backend/scripts/init_db.py` | New database initialization script |

#### CI/CD Pipeline Steps

1. ✅ Install dependencies
2. ✅ Initialize database schema
3. ✅ Load seeded data
4. ✅ Verify seeded data loaded
5. ✅ Run pytest tests
6. ✅ Verify endpoints populated

### 4. **Documentation & Scripts**

#### Verification Scripts

```bash
# Basic database verification
python scripts/verify_seed_data.py

# Comprehensive endpoint + DB testing
python scripts/verify_seeded_data_endpoints.py
python scripts/verify_seeded_data_endpoints.py --verbose
python scripts/verify_seeded_data_endpoints.py --test-db
python scripts/verify_seeded_data_endpoints.py --test-endpoints
```

#### Documentation

```bash
# Generate OpenAPI spec
python scripts/generate_openapi.py
python scripts/generate_openapi.py --format json
python scripts/generate_openapi.py --format markdown
```

#### Reference Documentation

- `docs/SEEDED_DATA_LOADING_CHECKLIST.md` - Complete seeded data reference
- `docs/TESTING_INFRASTRUCTURE.md` - This file
- `frontend/src/__tests__/mocks/README.md` - MSW handlers documentation

---

## Advanced Fixtures Guide

### Using Factory Pattern

Create test data with fluent builders:

```python
from tests.fixtures import UserFactory, CatalogItemFactory, CirculationFactory

# Create patron
patron = await UserFactory.create_patron(test_db)

# Create diverse catalog
items = await CatalogItemFactory.create_diverse_collection(test_db)

# Create checkout
checkout = await CirculationFactory.create_checkout(test_db, patron, item)

# Create overdue checkout
overdue = await CirculationFactory.create_overdue_checkout(
    test_db, patron, item, days_overdue=10
)
```

### Using Composite Fixtures

Ready-to-use fixtures with complex scenarios:

```python
# Patron with all circulation data
async def test_circulation_dashboard(patron_with_complete_circulation):
    user = patron_with_complete_circulation["user"]
    active = patron_with_complete_circulation["active_checkouts"]
    overdue = patron_with_complete_circulation["overdue_checkouts"]
    holds = patron_with_complete_circulation["holds"]
    fines = patron_with_complete_circulation["fines"]

    # Test with complete data scenario

# Multiple patrons with distributed data
async def test_admin_overview(multiple_patrons_with_data):
    patrons = multiple_patrons_with_data["patrons"]
    items = multiple_patrons_with_data["items"]
    patron_data = multiple_patrons_with_data["patron_data"]

    # Test with multiple patron scenarios
```

### Available Fixtures

```python
@pytest.fixture
async def patron_with_checkouts(test_db)
    """Patron with 5+ active checkouts"""

@pytest.fixture
async def patron_with_holds(test_db)
    """Patron with 3+ holds"""

@pytest.fixture
async def patron_with_fines(test_db)
    """Patron with 3+ fines"""

@pytest.fixture
async def patron_with_complete_circulation(test_db)
    """Patron with active/overdue checkouts, holds, and fines"""

@pytest.fixture
async def multiple_patrons_with_data(test_db)
    """5 patrons with distributed circulation data"""

@pytest.fixture
async def all_user_roles(test_db)
    """Patron, staff, and admin users"""

@pytest.fixture
async def clean_catalog(test_db)
    """Diverse catalog (10+ of each type)"""
```

---

## Frontend Testing with Seeded Data

### Setting Up MSW

```typescript
import { setupServer } from 'msw/node'
import { seedDataHandlers } from '@/__tests__/mocks/handlers-seeded-data'

describe('Catalog Page with Seeded Data', () => {
  const server = setupServer(...seedDataHandlers)

  beforeAll(() => server.listen())
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('displays seeded items', async () => {
    render(<CatalogPage />)

    await waitFor(() => {
      expect(screen.getByText('Seeded Book 1')).toBeInTheDocument()
    })
  })
})
```

### Overriding Handlers

```typescript
// Override for specific test
server.use(
  http.get('/api/v1/catalog', () => {
    return HttpResponse.json({
      items: [{ id: 1, title: 'Custom Item' }],
      total: 1,
    })
  })
)
```

---

## Database Setup with Alembic

### How It Works

1. **Tests request table creation**
2. **`ensure_tables_created()` is called**
3. **System tries Alembic migrations first**
4. **Falls back to raw table creation if Alembic unavailable**

### Database Setup Utilities

```python
from tests.database_setup import (
    initialize_test_database,
    run_alembic_migrations,
    create_tables_from_models,
    reset_test_database,
    check_database_connectivity,
)

# Initialize with Alembic
await initialize_test_database(use_alembic=True)

# Check connectivity
connected = await check_database_connectivity()

# Reset between tests
await reset_test_database()

# Run migrations directly
success = await run_alembic_migrations()
```

---

## Seed Script Idempotency

### What It Tests

Each seed script is tested for:
1. **Successful execution** - No errors on first run
2. **Re-runnable** - Can be executed multiple times safely
3. **No duplicates** - Data counts don't increase on re-runs
4. **Data integrity** - Data remains consistent

### How to Ensure Idempotency

**Good Pattern:**
```python
# Check if data exists before creating
existing = await session.execute(
    select(CatalogItem).where(CatalogItem.isbn == isbn)
)
if not existing.scalar():
    item = CatalogItem(isbn=isbn, ...)
    session.add(item)
```

**Bad Pattern:**
```python
# Always creates, causes duplicates on re-run
item = CatalogItem(isbn=isbn, ...)
session.add(item)
```

### Testing Idempotency

```bash
cd backend
pytest tests/test_seed_idempotency.py -v
```

---

## CI/CD Workflow

### GitHub Actions Integration

The backend-tests workflow now includes:

1. **Setup & Dependencies**
   - Checkout code
   - Set up Python
   - Install dependencies

2. **Database Initialization**
   - Create schema
   - Load seeded data
   - Verify data loaded

3. **Testing**
   - Run pytest (2,890+ tests)
   - Generate coverage reports
   - Verify endpoints populated

4. **Reporting**
   - Upload coverage to Codecov
   - Report test results

### Environment Variables

```bash
DATABASE_URL=postgresql+asyncpg://lsc:test_password@localhost:5432/lsc_test
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=test-secret-key-do-not-use
ENVIRONMENT=test
```

### Docker Entrypoint

Conditional seeding based on environment:

```bash
# Development (auto-seeds)
ENVIRONMENT=development docker-compose up

# Production (no auto-seed)
ENVIRONMENT=production docker-compose up

# Production with forced seed
FORCE_SEED=true ENVIRONMENT=production docker-compose up
```

---

## Troubleshooting

### Tests Fail with "No Seeded Data"

```bash
# Re-seed the test database
cd backend
python scripts/seed_comprehensive.py
python scripts/seed_test_accounts.py

# Or use the reset utility
python scripts/init_db.py --drop
python scripts/init_db.py
python scripts/seed_comprehensive.py
```

### MSW Handler Not Matching

```typescript
// Enable verbose logging
server.listen({ onUnhandledRequest: 'warn' })

// Check logs for unhandled requests
```

### Database Connection Error

```bash
# Verify database is running
psql -U lsc -d lsc_test -c "SELECT 1;"

# Verify environment variable
echo $DATABASE_URL
```

### Alembic Migrations Not Running

```bash
# Check if alembic.ini exists
ls backend/alembic.ini

# Run migrations manually
cd backend
alembic upgrade head
```

---

## Performance Considerations

### Test Database Isolation

- Each test uses transaction with auto-rollback
- No data persists between tests
- Database state clean for each test

### Factory Performance

- Bulk creation supported: `UserFactory.create_bulk(count=100)`
- Composite fixtures pre-create related data
- Minimal database queries per fixture

### CI/CD Pipeline Time

- Seed loading: ~2-5 seconds
- Verification: ~3-5 seconds
- Tests: ~30-60 seconds (depending on coverage)
- **Total: ~45-90 seconds**

---

## Best Practices

### 1. Use Appropriate Fixtures

```python
# ✅ Good: Use composite fixture
async def test_overdue_fine_calculation(patron_with_complete_circulation):
    overdue = patron_with_complete_circulation["overdue_checkouts"][0]
    # Test fine calculation

# ❌ Bad: Create everything manually
async def test_overdue_fine_calculation(test_db):
    patron = ...  # Manual creation (verbose)
    item = ...
    checkout = ...
```

### 2. Test Idempotency

```python
# Always ensure seeds can run multiple times
if not await session.execute(
    select(CatalogItem).where(CatalogItem.isbn == "...")
).scalar():
    session.add(item)
```

### 3. Use Verification Scripts

```bash
# After deployment/changes
python scripts/verify_seeded_data_endpoints.py

# Daily/weekly
python scripts/verify_seed_data.py
```

### 4. Document Seeded Data

When adding new seed scripts:
1. Add to `SEEDED_DATA_CHECKLIST.md`
2. Add test in `test_seeded_data_loading.py`
3. Add idempotency test in `test_seed_idempotency.py`
4. Add MSW handler if frontend needs it
5. Update this document

---

## Related Documentation

- [Seeded Data Loading Checklist](./SEEDED_DATA_LOADING_CHECKLIST.md)
- [MSW Handlers](../frontend/src/__tests__/mocks/README.md)
- [API Documentation](./API.md) (generated)
- [Test Utilities](../frontend/src/__tests__/utils/mock-helpers.ts)

---

## Support

For questions or issues with testing infrastructure:

1. Check this document
2. Review `docs/SEEDED_DATA_LOADING_CHECKLIST.md`
3. Check test file comments
4. Review GitHub Issues
5. Contact development team

---

**Document Version:** 1.0
**Last Updated:** 2024
**Maintained By:** Development Team
