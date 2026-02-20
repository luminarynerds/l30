# LSC Library Migration System - Critical Issue Report

**Date:** February 20, 2026
**Status:** ⚠️ CRITICAL - System Cannot Parse Migrations
**Current Database State:** f8e672d106cf with 104 tables

---

## Executive Summary

The LSC Library migration system is **BROKEN** due to a branched migration tree. Alembic requires a linear migration chain but the current state has **7 migrations claiming the same parent**, creating an unparseable branched structure.

**Error:** `KeyError: '009'` when running any alembic command

---

## Root Cause Analysis

### The Problem: Branched Migration Tree

The database is currently at revision **f8e672d106cf** (last successfully applied migration). However, **7 NEW migrations** all claim this revision as their parent, violating Alembic's requirement for a linear chain:

```
f8e672d106cf (CURRENT - in database)
    ├─ 001_expand_enums
    ├─ 010_create_literacy_program_tables
    ├─ 2b7a4f9c1e3d (enhance_end_of_shift_checklist)
    ├─ 323366613de3 (reading_programs_extended)
    ├─ a1b2c3d4e5f6 (create_recent_searches_table)
    ├─ a1b2c3d4e5f6b (add_computer_management_system)
    └─ a3b5c8e2f7d1 (add_staff_onboarding_tables)
```

This multi-head state causes Alembic to fail when trying to resolve revision numbers.

### Secondary Issues

1. **Duplicate numeric migration numbers:**
   - Two "009" migrations: `009_create_book_challenge_tables.py` and `009_law_enforcement_audit_protections.py`
   - Two "010" migrations: `010_create_literacy_program_tables.py` and `010_immigrant_services_tables.py`
   - Two "006" migrations: `006_add_checkout_and_acquisition_constraints.py` and `006_add_trigram_indexes.py`
   - Two "008" migrations: `008_add_document_versions.py` and `008_add_patron_autocomplete_indexes.py`

2. **Unresolvable revision references:**
   - `010_immigrant_services_tables.py` references down_revision = `'009_create_book_challenge_tables'` (numeric string)
   - Multiple numeric references cannot be resolved when migration files have mixed ID formats (numeric strings vs. hash IDs)

3. **Broken migration chain:**
   - Multiple parent-child references from "007_create_board_audit_logs" (3 children instead of 1)
   - Migration graph is not linear - Alembic cannot determine correct upgrade path

---

## Current Migration State

### Database Status
- **Current Revision:** f8e672d106cf
- **Applied Tables:** 104 (according to schema)
- **Status:** ✅ Healthy database, migration tracking broken

### Branched Migrations (All referencing f8e672d106cf)

| # | Revision ID | Filename | Type | Description |
|---|---|---|---|---|
| 1 | 001_expand_enums | 001_expand_enums.py | Enum Update | Expands ItemStatus, AddressStatus, NoticePreference enums |
| 2 | 010_create_literacy_program_tables | 010_create_literacy_program_tables.py | Feature | Create literacy program management tables (learner profiles, tutor profiles, etc.) |
| 3 | 2b7a4f9c1e3d | 2b7a4f9c1e3d_enhance_end_of_shift_checklist.py | Enhancement | Add columns to shift_checklist_sessions (shift_end_time, is_completed, completed_at, notes) |
| 4 | 323366613de3 | 323366613de3_reading_programs_extended.py | Feature | Add reading program prizes, certificates, leaderboards |
| 5 | a1b2c3d4e5f6 | a1b2c3d4e5f6_create_recent_searches_table.py | Feature | Create recent_searches table for user search history |
| 6 | a1b2c3d4e5f6b | a1b2c3d4e5f6b_add_computer_management_system.py | Feature | Add computer management system tables |
| 7 | a3b5c8e2f7d1 | a3b5c8e2f7d1_add_staff_onboarding_tables.py | Feature | Add staff onboarding system tables |

### Duplicate Migration Numbers

| File | Revision ID | Down Revision | Status |
|------|---|---|---|
| 006_add_checkout_and_acquisition_constraints.py | 006 | 003_add_large_print | Part of main chain |
| 006_add_trigram_indexes.py | 006_add_trigram_indexes | 5e4a2b1c3d9f | Has numeric string down_revision |
| 008_add_document_versions.py | 008_add_document_versions | 007_create_board_audit_logs | Branch from 007 |
| 008_add_patron_autocomplete_indexes.py | 008_add_patron_autocomplete_indexes | 007_create_board_audit_logs | Branch from 007 |
| 009_create_book_challenge_tables.py | 009_create_book_challenge_tables | 008_add_patron_autocomplete_indexes | Main chain |
| 009_law_enforcement_audit_protections.py | 009_law_enforcement_audit_protections | 007_create_board_audit_logs | Branch from 007 |
| 010_create_literacy_program_tables.py | 010_create_literacy_program_tables | f8e672d106cf | Branch (should not be) |
| 010_immigrant_services_tables.py | 010_immigrant_services_tables | 009_create_book_challenge_tables | References numeric migration |

---

## Migration Chain Analysis

### Original Intended Chain (Pre-Branch)
```
001_initial_schema
  ↓
002_create_critical_tables
  ↓
003_add_large_print_column
  ↓
[SPLITS HERE - Multiple 006s and paths]
```

The migration system was corrupted by feature branches and multiple developers creating migrations without proper coordination.

---

## Resolution Strategy (REQUIRED BEFORE PROCEEDING)

### Phase 1: Analyze All Branches (CURRENT)
✅ Task 3 Complete - Identified branching issue
✅ Task 4 In Progress - Creating roadmap

### Phase 2: Merge Branches into Linear Chain (BLOCKED)
**CANNOT PROCEED** - Must first:
1. Identify which of the 7 branched migrations are actually needed
2. Determine correct ordering based on:
   - Feature dependencies (what tables each depends on)
   - Business logic order (what must be applied before what)
   - Feature branch merge status (are these from merged branches?)

3. Renumber migrations to create linear sequence:
   - 001_initial_schema (existing)
   - 002_create_critical_tables (existing)
   - ... [existing chain to f8e672d106cf] ...
   - 014_001_expand_enums (from current 001_expand_enums)
   - 015_001_create_recent_searches (from current a1b2c3d4e5f6)
   - 016_001_add_computer_management (from current a1b2c3d4e5f6b)
   - ... etc in dependency order

4. Fix the duplicate numeric migrations:
   - Consolidate or rename the two 006, 008, 009, 010 migrations
   - Update all down_revision references to match

5. Create merge commit with all fixed migrations

### Phase 3: Verify Alembic Parsing
- `alembic current` should work
- `alembic history` should show linear chain
- `alembic branches` should return empty (no heads)

### Phase 4: Apply Pending Migrations
- Run `alembic upgrade head` incrementally
- Verify each migration applies successfully
- Update alembic_version in database

---

## File Inventory

### Branched Migrations (Must be linearized)
- `/opt/lsc/backend/alembic/versions/001_expand_enums.py` - 35 lines
- `/opt/lsc/backend/alembic/versions/010_create_literacy_program_tables.py` - 600+ lines
- `/opt/lsc/backend/alembic/versions/2b7a4f9c1e3d_enhance_end_of_shift_checklist.py` - ~50 lines
- `/opt/lsc/backend/alembic/versions/323366613de3_reading_programs_extended.py` - 600+ lines
- `/opt/lsc/backend/alembic/versions/a1b2c3d4e5f6_create_recent_searches_table.py` - ~100 lines
- `/opt/lsc/backend/alembic/versions/a1b2c3d4e5f6b_add_computer_management_system.py` - ~200 lines
- `/opt/lsc/backend/alembic/versions/a3b5c8e2f7d1_add_staff_onboarding_tables.py` - ~200 lines

### Duplicate Numeric Migrations (Need consolidation/renaming)
- `/opt/lsc/backend/alembic/versions/006_add_checkout_and_acquisition_constraints.py`
- `/opt/lsc/backend/alembic/versions/006_add_trigram_indexes.py`
- `/opt/lsc/backend/alembic/versions/008_add_document_versions.py`
- `/opt/lsc/backend/alembic/versions/008_add_patron_autocomplete_indexes.py`
- `/opt/lsc/backend/alembic/versions/009_create_book_challenge_tables.py`
- `/opt/lsc/backend/alembic/versions/009_law_enforcement_audit_protections.py`
- `/opt/lsc/backend/alembic/versions/010_create_literacy_program_tables.py`
- `/opt/lsc/backend/alembic/versions/010_immigrant_services_tables.py`

### Original Main Chain (Should be preserved)
- `/opt/lsc/backend/alembic/versions/001_initial_schema.py`
- `/opt/lsc/backend/alembic/versions/002_create_critical_tables.py`
- `/opt/lsc/backend/alembic/versions/003_add_large_print_column.py`
- `/opt/lsc/backend/alembic/versions/004_create_program_tables.py`
- `/opt/lsc/backend/alembic/versions/005_create_learning_center_tables.py`
- `/opt/lsc/backend/alembic/versions/007_create_board_audit_logs.py`
- `/opt/lsc/backend/alembic/versions/f8e672d106cf_create_job_failure_tables.py` (current head in DB)

---

## Dependency Tracking

### What Each Branched Migration Requires

**001_expand_enums.py**
- Requires: Existing patron table and enums
- Modifies: AddressStatus, ItemStatus, NoticePreference enums
- Tables touched: (existing enums only)
- Can apply: After f8e672d106cf, no table dependencies

**010_create_literacy_program_tables.py**
- Requires: Core tables (schools, users/patrons)
- Creates: 20+ literacy program tables
- Tables created: learner_profiles, tutors, sessions, assessments, etc.
- Can apply: After f8e672d106cf

**2b7a4f9c1e3d_enhance_end_of_shift_checklist.py**
- Requires: shift_checklist_sessions table
- Modifies: Adds 4 columns to existing table
- Tables affected: shift_checklist_sessions
- Can apply: After f8e672d106cf (if table exists from earlier migration)

**323366613de3_reading_programs_extended.py**
- Requires: Reading programs tables from earlier migration
- Creates: Prizes, certificates, leaderboards
- Tables created: reading_program_prizes, reading_program_certificates, etc.
- Can apply: Depends on when reading_programs created

**a1b2c3d4e5f6_create_recent_searches_table.py**
- Requires: users table
- Creates: recent_searches table
- Tables created: recent_searches (with user_id FK)
- Can apply: After f8e672d106cf

**a1b2c3d4e5f6b_add_computer_management_system.py**
- Requires: branches table (computers belong to branches)
- Creates: Computer inventory system
- Tables created: computers, computer_assignments, computer_maintenance, etc.
- Can apply: Depends on schema assumptions

**a3b5c8e2f7d1_add_staff_onboarding_tables.py**
- Requires: users table
- Creates: Staff onboarding workflow
- Tables created: onboarding_tasks, onboarding_assignments, etc.
- Can apply: After f8e672d106cf

---

## Next Steps

### BEFORE Applying Any Migrations

1. **[REQUIRED] Analyze Feature Branches** (Task #9)
   - Check git for which feature branches created these migrations
   - Determine if these are merged or pending
   - Identify conflicts with other feature branches

2. **[REQUIRED] Create Merge Plan** (Task #10)
   - Decide order for linearizing the 7 branched migrations
   - Document which migrations have dependencies on others
   - Plan for naming (what will 014, 015, 016, etc. be?)

3. **[REQUIRED] Fix Migration Numbers** (Task #2 already done, but verify)
   - Consolidate duplicate 006, 008, 009, 010 migrations
   - Rename branched migrations to sequential order
   - Update all down_revision references

4. **[REQUIRED] Verify Parsing** (Task #3 - currently blocked)
   - After fixes, `alembic current` should work
   - `alembic history` should show linear chain

5. **[REQUIRED] Create Worktree** (Task #5)
   - Work in isolated git worktree
   - Make changes without affecting main branch

6. **[RECOMMENDED] Create Backup** (Task #6)
   - Database snapshot before applying any migrations
   - Git tag for rollback point

7. **[FINAL] Apply Migrations** (Task #7)
   - Apply linearized chain incrementally
   - Monitor each step
   - Verify schema after each application

---

## Critical Path (BLOCKED UNTIL RESOLVED)

Cannot determine critical path until branching issue is fixed. Expected flow after resolution:

```
Current DB state (f8e672d106cf, 104 tables)
  ↓
[Apply linearized 7 branched migrations]
  ↓
Target state (~130-140 tables, all features enabled)
```

---

## Success Criteria

✅ **Task 3 Complete:** Alembic parsing issue identified and documented
⏳ **Task 4 In Progress:** Migration roadmap created with branching issue identified
⏭️ **Blocked:** Cannot verify parsing OR identify linear critical path until branches are merged

**RECOMMENDATION:** Before proceeding with Tasks 5-8, complete Tasks 9-10 to understand feature branch dependencies and create a proper merge plan.
