# Migration Testing Strategy

## Overview

Comprehensive testing approach for Alembic migrations covering unit tests, integration tests, schema validation, and data migration verification.

## Table of Contents

1. [Testing Pyramid](#testing-pyramid)
2. [Unit Tests](#unit-tests)
3. [Integration Tests](#integration-tests)
4. [Schema Validation Tests](#schema-validation-tests)
5. [Data Migration Tests](#data-migration-tests)
6. [Performance Tests](#performance-tests)
7. [Rollback Tests](#rollback-tests)
8. [Test Automation](#test-automation)

---

## Testing Pyramid

```
                    ▲
                   ╱ ╲
                  ╱   ╲
                 ╱  E2E ╲           1-2 tests
                ╱       ╲         (Full workflow)
               ╱─────────╲
              ╱           ╲
             ╱ Integration ╲       5-10 tests
            ╱   Database    ╲    (Real database)
           ╱─────────────────╲
          ╱                   ╲
         ╱   Unit Tests        ╲  20-30 tests
        ╱   (Migration Logic)   ╲ (Fast, isolated)
       ╱─────────────────────────╲
```

---

## Unit Tests

### Test Individual Migration Functions

```python
# tests/migrations/test_migration_005.py
"""
Unit tests for migration 005 - core library system tables.
"""
import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect


def test_migration_005_creates_library_systems_table():
    """Test that migration 005 creates library_systems table."""
    # This is a conceptual test - actual implementation depends on test setup
    pass


def test_migration_005_has_upgrade_and_downgrade():
    """Verify migration has both upgrade and downgrade functions."""
    config = Config("alembic.ini")
    script_dir = ScriptDirectory.from_config(config)

    # Get migration 005
    revision = script_dir.get_revision("005")

    # Check it has both functions
    assert revision is not None
    assert "upgrade" in dir(revision.module)
    assert "downgrade" in dir(revision.module)


def test_migration_005_downgrade_reverses_upgrade():
    """Test that downgrade properly reverses upgrade."""
    # Conceptual test structure:
    # 1. Apply upgrade
    # 2. Check tables exist
    # 3. Apply downgrade
    # 4. Check tables are gone
    pass


def test_migration_chain_integrity():
    """Verify migration chain has no gaps."""
    config = Config("alembic.ini")
    script_dir = ScriptDirectory.from_config(config)

    # Get all revisions
    revisions = list(script_dir.walk_revisions())

    # Check each revision points to valid parent
    for revision in revisions:
        if revision.down_revision:
            parent = script_dir.get_revision(revision.down_revision)
            assert parent is not None, f"Missing parent {revision.down_revision} for {revision.revision}"
```

---

## Integration Tests

### Test Migrations Against Real Database

```python
# tests/migrations/test_integration.py
"""
Integration tests for migrations using real database.
"""
import pytest
from sqlalchemy import create_engine, text
from alembic import command
from alembic.config import Config
import os


@pytest.fixture
def test_database_url():
    """Provide test database URL."""
    return os.getenv(
        "TEST_DATABASE_URL",
        "postgresql://lsc:lsc_dev_pwd@localhost:5434/lsc_test"
    )


@pytest.fixture
def clean_database(test_database_url):
    """Provide clean database for each test."""
    engine = create_engine(test_database_url.replace("+asyncpg", ""))

    # Drop all tables
    with engine.connect() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
        conn.commit()

    yield engine

    # Cleanup
    engine.dispose()


def test_fresh_migration_to_head(clean_database):
    """Test migrating from scratch to head."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Run all migrations
    command.upgrade(config, "head")

    # Verify final state
    inspector = inspect(clean_database)
    tables = inspector.get_table_names()

    assert "library_systems" in tables
    assert "branches" in tables
    assert "regions" in tables
    assert "alembic_version" in tables


def test_upgrade_then_downgrade(clean_database):
    """Test upgrade followed by downgrade."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Upgrade to 005
    command.upgrade(config, "005")

    inspector = inspect(clean_database)
    tables_after_upgrade = inspector.get_table_names()
    assert "library_systems" in tables_after_upgrade

    # Downgrade one step
    command.downgrade(config, "004")

    tables_after_downgrade = inspector.get_table_names()
    assert "library_systems" not in tables_after_downgrade


def test_incremental_migrations(clean_database):
    """Test applying migrations one by one."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Apply migrations incrementally
    for revision in ["001", "002", "003", "004", "005"]:
        command.upgrade(config, revision)

        # Verify we're at expected revision
        with clean_database.connect() as conn:
            result = conn.execute(text("SELECT version_num FROM alembic_version"))
            current = result.scalar()
            assert current == revision


def test_migration_with_existing_data(clean_database):
    """Test migration with data already in database."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Upgrade to 004
    command.upgrade(config, "004")

    # Insert test data
    with clean_database.connect() as conn:
        # Assuming panic_alerts table exists at 004
        conn.execute(text("""
            INSERT INTO panic_alerts (staff_id, status, created_at)
            VALUES (1, 'active', NOW())
        """))
        conn.commit()

    # Upgrade to 005 (should not affect panic_alerts data)
    command.upgrade(config, "005")

    # Verify data still exists
    with clean_database.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM panic_alerts"))
        count = result.scalar()
        assert count == 1
```

---

## Schema Validation Tests

### Verify Database Schema Matches Expectations

```python
# tests/migrations/test_schema_validation.py
"""
Schema validation tests to ensure database structure is correct.
"""
import pytest
from sqlalchemy import inspect


def test_library_systems_table_structure(migrated_database):
    """Verify library_systems table has correct structure."""
    inspector = inspect(migrated_database)
    columns = {col["name"]: col for col in inspector.get_columns("library_systems")}

    # Check required columns exist
    assert "id" in columns
    assert "name" in columns
    assert "code" in columns
    assert "is_active" in columns
    assert "created_at" in columns
    assert "updated_at" in columns

    # Check data types
    assert columns["id"]["type"].__class__.__name__ == "INTEGER"
    assert columns["name"]["type"].__class__.__name__ == "VARCHAR"
    assert columns["is_active"]["type"].__class__.__name__ == "BOOLEAN"

    # Check nullable constraints
    assert columns["id"]["nullable"] is False
    assert columns["name"]["nullable"] is False
    assert columns["code"]["nullable"] is True


def test_foreign_key_constraints(migrated_database):
    """Verify all foreign keys are properly defined."""
    inspector = inspect(migrated_database)

    # Check branches -> library_systems FK
    branches_fks = inspector.get_foreign_keys("branches")
    library_system_fk = [
        fk for fk in branches_fks
        if fk["referred_table"] == "library_systems"
    ]
    assert len(library_system_fk) == 1
    assert "library_system_id" in library_system_fk[0]["constrained_columns"]

    # Check regions -> library_systems FK
    regions_fks = inspector.get_foreign_keys("regions")
    region_system_fk = [
        fk for fk in regions_fks
        if fk["referred_table"] == "library_systems"
    ]
    assert len(region_system_fk) == 1


def test_indexes_exist(migrated_database):
    """Verify all expected indexes are created."""
    inspector = inspect(migrated_database)

    # Check library_systems indexes
    ls_indexes = inspector.get_indexes("library_systems")
    index_names = [idx["name"] for idx in ls_indexes]

    assert "ix_library_systems_code" in index_names
    assert "ix_library_systems_name" in index_names
    assert "ix_library_systems_is_active" in index_names

    # Check branches indexes
    branch_indexes = inspector.get_indexes("branches")
    branch_index_names = [idx["name"] for idx in branch_indexes]

    assert "ix_branches_library_system_id" in branch_index_names
    assert "ix_branches_name" in branch_index_names


def test_unique_constraints(migrated_database):
    """Verify unique constraints are properly defined."""
    inspector = inspect(migrated_database)

    # Check library_systems unique constraint
    ls_constraints = inspector.get_unique_constraints("library_systems")
    code_unique = [
        c for c in ls_constraints
        if "code" in c["column_names"]
    ]
    assert len(code_unique) == 1

    # Check branches unique constraint
    branch_constraints = inspector.get_unique_constraints("branches")
    system_code_unique = [
        c for c in branch_constraints
        if "library_system_id" in c["column_names"] and "code" in c["column_names"]
    ]
    assert len(system_code_unique) == 1


def test_enum_types_exist(migrated_database):
    """Verify enum types are created."""
    with migrated_database.connect() as conn:
        result = conn.execute(text("""
            SELECT typname
            FROM pg_type
            WHERE typtype = 'e'
        """))
        enum_types = [row[0] for row in result]

    # Check expected enums exist
    assert "itemstatus" in enum_types
    assert "itemtype" in enum_types


@pytest.fixture
def migrated_database(clean_database):
    """Database with all migrations applied."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))
    command.upgrade(config, "head")
    return clean_database
```

---

## Data Migration Tests

### Test Data Transformations During Migrations

```python
# tests/migrations/test_data_migrations.py
"""
Tests for data migrations and transformations.
"""
import pytest
from sqlalchemy import text


def test_enum_expansion_preserves_existing_data(clean_database):
    """Test that enum expansion doesn't lose existing data."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Setup: Create initial state with old enum values
    command.upgrade(config, "base")  # Start from scratch

    with clean_database.connect() as conn:
        # Create enum and table with old values
        conn.execute(text("""
            CREATE TYPE itemstatus AS ENUM ('available', 'checked_out', 'damaged');
            CREATE TABLE items (id SERIAL PRIMARY KEY, status itemstatus);
            INSERT INTO items (status) VALUES
                ('available'),
                ('checked_out'),
                ('damaged');
        """))
        conn.commit()

    # Apply migration 001 which expands itemstatus enum
    command.upgrade(config, "001")

    # Verify old data still exists
    with clean_database.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM items"))
        count = result.scalar()
        assert count == 3

        # Verify old values still work
        result = conn.execute(text("SELECT status FROM items WHERE status = 'available'"))
        assert result.rowcount > 0


def test_column_addition_with_default_values(clean_database):
    """Test adding column with default value backfills existing rows."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Setup initial state
    command.upgrade(config, "001")

    # Insert test data
    with clean_database.connect() as conn:
        conn.execute(text("""
            INSERT INTO catalog_items (title, isbn)
            VALUES ('Test Book', '1234567890')
        """))
        conn.commit()

    # Apply migration that adds column with default
    command.upgrade(config, "002")

    # Verify default was applied to existing rows
    with clean_database.connect() as conn:
        result = conn.execute(text("""
            SELECT large_print FROM catalog_items WHERE isbn = '1234567890'
        """))
        large_print = result.scalar()
        assert large_print is False  # Default value


def test_data_migration_idempotency(clean_database):
    """Test that running migration twice doesn't corrupt data."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Apply migration
    command.upgrade(config, "005")

    # Insert test data
    with clean_database.connect() as conn:
        conn.execute(text("""
            INSERT INTO library_systems (name, code)
            VALUES ('Test Library', 'TEST')
        """))
        conn.commit()

        # Get initial count
        result = conn.execute(text("SELECT COUNT(*) FROM library_systems"))
        initial_count = result.scalar()

    # Downgrade and re-upgrade (simulating re-run)
    command.downgrade(config, "004")
    command.upgrade(config, "005")

    # Verify data integrity
    with clean_database.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM library_systems"))
        final_count = result.scalar()
        # Data should be lost after downgrade/upgrade
        # This tests the migration is properly reversible
        assert final_count == 0  # Expected behavior
```

---

## Performance Tests

### Measure Migration Performance

```python
# tests/migrations/test_performance.py
"""
Performance tests for migrations.
"""
import pytest
import time
from alembic import command
from alembic.config import Config


def test_migration_completes_within_timeout(clean_database):
    """Test migration completes within acceptable time."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    start_time = time.time()
    command.upgrade(config, "head")
    duration = time.time() - start_time

    # Migration should complete in < 30 seconds for empty database
    assert duration < 30, f"Migration took {duration}s, expected < 30s"


def test_migration_with_large_dataset(clean_database):
    """Test migration performance with realistic data volume."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Setup: Create large dataset
    command.upgrade(config, "004")

    with clean_database.connect() as conn:
        # Insert 10,000 test records
        conn.execute(text("""
            INSERT INTO patrons (name, email)
            SELECT
                'Patron ' || generate_series,
                'patron' || generate_series || '@test.com'
            FROM generate_series(1, 10000)
        """))
        conn.commit()

    # Apply migration that affects this table
    start_time = time.time()
    command.upgrade(config, "005")
    duration = time.time() - start_time

    # Should complete in reasonable time even with data
    assert duration < 60, f"Migration with 10k records took {duration}s"


def test_index_creation_performance(clean_database):
    """Test index creation doesn't block for too long."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Upgrade to state before indexes
    command.upgrade(config, "004")

    # Insert substantial data
    with clean_database.connect() as conn:
        conn.execute(text("""
            INSERT INTO catalog_items (title, isbn)
            SELECT
                'Book ' || generate_series,
                generate_series::text
            FROM generate_series(1, 50000)
        """))
        conn.commit()

    # Time index creation
    start_time = time.time()
    command.upgrade(config, "005")  # Creates indexes
    duration = time.time() - start_time

    # Index creation should be reasonably fast
    assert duration < 120, f"Index creation took {duration}s"
```

---

## Rollback Tests

### Verify Migrations Can Be Safely Rolled Back

```python
# tests/migrations/test_rollback.py
"""
Tests for migration rollback functionality.
"""
import pytest


def test_rollback_single_migration(clean_database):
    """Test rolling back one migration."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Upgrade to 005
    command.upgrade(config, "005")
    inspector = inspect(clean_database)
    assert "library_systems" in inspector.get_table_names()

    # Rollback to 004
    command.downgrade(config, "004")
    inspector = inspect(clean_database)
    assert "library_systems" not in inspector.get_table_names()


def test_rollback_multiple_migrations(clean_database):
    """Test rolling back several migrations."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Upgrade to head
    command.upgrade(config, "head")

    # Rollback to 002
    command.downgrade(config, "002")

    # Verify state
    with clean_database.connect() as conn:
        result = conn.execute(text("SELECT version_num FROM alembic_version"))
        current = result.scalar()
        assert current == "002"


def test_rollback_preserves_unrelated_data(clean_database):
    """Test rollback doesn't affect unrelated tables."""
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", str(clean_database.url))

    # Setup: Upgrade to 004 and add data
    command.upgrade(config, "004")

    with clean_database.connect() as conn:
        conn.execute(text("""
            INSERT INTO panic_alerts (staff_id, status)
            VALUES (1, 'active')
        """))
        conn.commit()

    # Upgrade to 005
    command.upgrade(config, "005")

    # Rollback to 004
    command.downgrade(config, "004")

    # Verify panic_alerts data still exists
    with clean_database.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM panic_alerts"))
        count = result.scalar()
        assert count == 1
```

---

## Test Automation

### Continuous Integration Setup

```yaml
# .github/workflows/test-migrations.yml
name: Migration Tests

on:
  pull_request:
    paths:
      - 'backend/alembic/versions/**'
      - 'backend/app/models/**'

jobs:
  test-migrations:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_USER: lsc
          POSTGRES_PASSWORD: test_password
          POSTGRES_DB: lsc_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.12'

      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
          pip install pytest pytest-cov

      - name: Run migration tests
        env:
          TEST_DATABASE_URL: postgresql://lsc:test_password@localhost:5432/lsc_test
        run: |
          cd backend
          pytest tests/migrations/ -v --cov=alembic --cov-report=term-missing

      - name: Test migrations apply cleanly
        env:
          DATABASE_URL: postgresql://lsc:test_password@localhost:5432/lsc_test
        run: |
          cd backend
          alembic upgrade head

      - name: Test migrations can rollback
        run: |
          cd backend
          alembic downgrade -1
          alembic upgrade head
```

### Pre-commit Hook for Migrations

```bash
# .git/hooks/pre-commit
#!/bin/bash
# Pre-commit hook to validate migrations

# Check if any migration files changed
MIGRATION_FILES=$(git diff --cached --name-only | grep "alembic/versions/.*\.py$")

if [ -n "$MIGRATION_FILES" ]; then
    echo "Migration files changed, running tests..."

    # Run migration tests
    cd backend
    pytest tests/migrations/ -v

    if [ $? -ne 0 ]; then
        echo "Migration tests failed!"
        exit 1
    fi

    echo "Migration tests passed!"
fi

exit 0
```

---

## Test Execution Commands

```bash
# Run all migration tests
pytest tests/migrations/ -v

# Run specific test category
pytest tests/migrations/test_integration.py -v
pytest tests/migrations/test_schema_validation.py -v

# Run with coverage
pytest tests/migrations/ --cov=alembic --cov-report=html

# Run performance tests only
pytest tests/migrations/test_performance.py -v -m slow

# Run in parallel
pytest tests/migrations/ -n auto
```

---

## Testing Checklist

Before deploying migrations:

- [ ] All unit tests pass
- [ ] Integration tests pass with real database
- [ ] Schema validation tests confirm expected structure
- [ ] Data migration tests verify data integrity
- [ ] Performance tests show acceptable timing
- [ ] Rollback tests confirm reversibility
- [ ] Tested in staging environment
- [ ] Reviewed migration SQL output (--dry-run)
- [ ] Documented any manual steps required
- [ ] Notified team of deployment

---

## Best Practices

1. **Write tests before migrations** - TDD approach
2. **Test both upgrade and downgrade** - Ensure reversibility
3. **Test with realistic data volumes** - Not just empty tables
4. **Automate testing in CI** - Catch issues early
5. **Keep tests fast** - Use fixtures and transaction rollbacks
6. **Test edge cases** - NULL values, duplicates, constraints
7. **Document complex tests** - Explain what they verify
8. **Monitor test coverage** - Aim for 80%+ coverage
