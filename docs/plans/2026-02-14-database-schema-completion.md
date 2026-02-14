# Database Schema Completion Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Systematically identify and create all missing database tables for existing models, prioritizing user-facing features like reading_programs.

**Architecture:** Audit-first approach - identify gaps, prioritize by user impact, create migrations incrementally with testing between each, maintain data integrity throughout.

**Tech Stack:** Alembic (migrations), PostgreSQL, SQLAlchemy, FastAPI

---

## Current State Assessment

**Models defined:** 139 files in `/opt/lsc/backend/app/models/`
**Tables in database:** 69 tables
**Migration status:** At revision 002_create_critical_tables
**Backup available:** `/var/lib/postgresql/backups/pre_migration_20260214_175608.backup` (338KB)

**Key Missing Tables (User-Facing):**
- reading_programs (blocking Reading Programs page)
- branches (multi-branch support)
- notifications (notification system)
- And ~65 other infrastructure/feature tables

---

## Phase 1: Audit and Prioritization

### Task 1: Complete Schema Gap Analysis

**Files:**
- Create: `/opt/lsc/docs/schema-audit-report.md`

**Step 1: Generate complete list of models**

```bash
cd /opt/lsc/backend
find app/models -name "*.py" -not -name "__*" -exec basename {} .py \; | sort > /tmp/models.txt
```

**Step 2: Generate complete list of tables**

```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "\dt" | grep public | awk '{print $3}' | sort > /tmp/tables.txt
```

**Step 3: Identify missing tables**

```bash
comm -13 /tmp/tables.txt /tmp/models.txt > /tmp/missing_tables.txt
wc -l /tmp/missing_tables.txt
```

**Step 4: Categorize by priority**

Read each model file and categorize into:
- **P0 (Critical):** User-facing features (reading_programs, announcements, etc.)
- **P1 (Important):** Staff features (workflows, training, etc.)
- **P2 (Infrastructure):** System tables (monitoring, compliance, etc.)

**Step 5: Document in audit report**

Create markdown table with:
| Model File | Table Name | Priority | Blocking Feature | Dependencies |
|------------|------------|----------|------------------|--------------|

**Step 6: Commit audit**

```bash
git add docs/schema-audit-report.md
git commit -m "docs: database schema gap analysis"
```

---

## Phase 2: Critical User-Facing Tables (P0)

### Task 2: Create Reading Programs Migration

**Files:**
- Create: `/opt/lsc/backend/alembic/versions/003_reading_programs.py`
- Reference: `/opt/lsc/backend/app/models/reading.py` (or similar)

**Step 1: Examine reading model**

```bash
cd /opt/lsc/backend
grep -r "class.*Reading" app/models/ --include="*.py"
cat app/models/reading.py  # or wherever ReadingProgram model is defined
```

**Step 2: Create migration file**

```bash
docker exec lsc-backend alembic revision -m "create_reading_programs_tables"
```

**Step 3: Write upgrade function**

In the generated migration file, add:

```python
def upgrade() -> None:
    """Create reading programs tables."""

    op.create_table(
        'reading_programs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('program_type', sa.String(50), nullable=False),
        sa.Column('age_group', sa.String(100), nullable=True),
        sa.Column('target_age_min', sa.Integer(), nullable=True),
        sa.Column('target_age_max', sa.Integer(), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('reading_goal_type', sa.String(50), nullable=True),
        sa.Column('reading_goal_value', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_reading_programs_is_active', 'is_active'),
        sa.Index('ix_reading_programs_dates', 'start_date', 'end_date'),
    )

    op.create_table(
        'reading_program_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('goal_target', sa.Integer(), nullable=True),
        sa.Column('total_minutes', sa.Integer(), default=0),
        sa.Column('total_books', sa.Integer(), default=0),
        sa.Column('total_pages', sa.Integer(), default=0),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'program_id', name='uq_user_program'),
        sa.Index('ix_reading_registrations_user', 'user_id'),
        sa.Index('ix_reading_registrations_program', 'program_id'),
    )

    op.create_table(
        'reading_log_entries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('registration_id', sa.Integer(), nullable=False),
        sa.Column('logged_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('books_read', sa.Integer(), default=0),
        sa.Column('minutes_read', sa.Integer(), default=0),
        sa.Column('pages_read', sa.Integer(), default=0),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['registration_id'], ['reading_program_registrations.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_reading_logs_registration', 'registration_id'),
        sa.Index('ix_reading_logs_date', 'logged_at'),
    )
```

**Step 4: Write downgrade function**

```python
def downgrade() -> None:
    """Drop reading programs tables."""
    op.drop_table('reading_log_entries')
    op.drop_table('reading_program_registrations')
    op.drop_table('reading_programs')
```

**Step 5: Dry run migration**

```bash
docker exec lsc-backend alembic upgrade head --sql > /tmp/migration_003.sql
head -100 /tmp/migration_003.sql
```

Expected: SQL CREATE TABLE statements for reading_programs tables

**Step 6: Run migration**

```bash
docker exec lsc-backend alembic upgrade head
```

Expected: SUCCESS with no errors

**Step 7: Verify tables created**

```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "\d reading_programs"
docker exec lsc-database psql -U lsc -d lsc_library -c "\d reading_program_registrations"
docker exec lsc-database psql -U lsc -d lsc_library -c "\d reading_log_entries"
```

Expected: Table definitions displayed

**Step 8: Test API endpoint**

```bash
curl -s "https://littleschitt.com/api/v1/reading-programs/programs" | python3 -m json.tool
```

Expected: `{"items": [], "total": 0, "limit": 20, "offset": 0}` (empty but valid response)

**Step 9: Commit migration**

```bash
git add alembic/versions/003_reading_programs.py
git commit -m "feat(db): add reading programs tables

- Create reading_programs table for program metadata
- Create reading_program_registrations for user enrollment
- Create reading_log_entries for reading activity tracking
- Adds indexes for common queries
- Foreign keys with CASCADE for data integrity"
```

---

## Phase 3: Seed Sample Data (Optional)

### Task 3: Create Sample Reading Program

**Step 1: Create sample program**

```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
INSERT INTO reading_programs (name, description, program_type, start_date, end_date, reading_goal_type, reading_goal_value, is_active)
VALUES (
  'Summer Reading Challenge 2026',
  'Read books all summer long! Track your progress and earn prizes.',
  'summer',
  '2026-06-01',
  '2026-08-31',
  'books',
  10,
  true
) RETURNING id;
"
```

**Step 2: Verify in API**

```bash
curl -s "https://littleschitt.com/api/v1/reading-programs/programs?active_only=true" | python3 -m json.tool
```

Expected: JSON response with the summer reading program

**Step 3: Test frontend page**

Navigate to: https://littleschitt.com/reading-programs

Expected: Page loads, displays "Summer Reading Challenge 2026"

---

## Phase 4: Remaining Critical Tables (Iterative)

### Task 4: Identify Next P0 Table

Repeat Task 2-3 process for each remaining P0 table from audit:

1. Review model definition
2. Create migration with proper schema
3. Dry run and verify SQL
4. Run migration
5. Test endpoints
6. Seed sample data if needed
7. Test frontend
8. Commit

**Priority order for P0:**
1. ✅ reading_programs (completed in Task 2)
2. announcements
3. notifications / notification_templates
4. branches (if multi-branch features are user-facing)
5. [Continue based on audit results]

---

## Safety Checkpoints

**Before each migration:**
- [ ] Backup database: `docker exec lsc-database pg_dump -U lsc -d lsc_library -F c -f /var/lib/postgresql/backups/pre_003_$(date +%Y%m%d_%H%M%S).backup`
- [ ] Review migration SQL with `--sql` flag
- [ ] Verify no DROP or ALTER on existing tables with data

**After each migration:**
- [ ] Test catalog API still works
- [ ] Test events API still works
- [ ] Test new table's API endpoint
- [ ] Verify alembic current shows new revision

**Rollback procedure if needed:**
- Stop backend: `docker-compose stop backend`
- Restore backup: `docker exec lsc-database pg_restore -U lsc -d lsc_library -c /var/lib/postgresql/backups/[filename]`
- Restart: `docker-compose start backend`

---

## Success Criteria

- [ ] Reading programs page loads and displays programs
- [ ] All P0 user-facing features have working database tables
- [ ] No regressions in existing features (catalog, events, etc.)
- [ ] Migrations are reversible with proper downgrade functions
- [ ] Each migration is atomic (one logical change)
- [ ] Documentation updated with schema changes

---

## Notes

- **Model location variations:** Some models may be in subdirectories (e.g., `app/models/content/reading.py`). Always verify exact path.
- **Enum types:** If model uses SQLAlchemy Enums, create PostgreSQL enum types first in migration.
- **Circular dependencies:** If tables reference each other, create tables first, then add foreign keys with ALTER TABLE.
- **Testing:** After each migration, run backend tests if they exist: `docker exec lsc-backend pytest tests/`

---

## Estimated Timeline

- **Phase 1 (Audit):** 15-20 minutes
- **Phase 2 (Reading Programs):** 20-30 minutes
- **Phase 3 (Sample Data):** 5-10 minutes
- **Phase 4 (Per table):** 15-20 minutes each

**Total for reading_programs alone:** ~1 hour
**Total for all P0 tables (~5-10):** 3-4 hours with agent checkpoints
