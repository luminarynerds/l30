# LSC Schema Validation Report

Date: 2026-02-20

## 1-2. Alembic migrations and current status

Alembic CLI is not installed in the base Python environment, and Poetry cannot install dependencies due offline package index access. Command attempts:

- `alembic current --verbose` (exit 127)
  ```text
  /bin/sh: 1: alembic: not found
  ```
- `python -m alembic current --verbose` (exit 1)
  ```text
  /root/.pyenv/versions/3.10.19/bin/python: No module named alembic.__main__; 'alembic' is a package and cannot be directly executed
  ```
- `poetry run alembic current --verbose` (exit 1)
  ```text
  The currently activated Python version 3.10.19 is not supported by the project (>=3.11).
  Trying to find and use a compatible version. 
  Using python3.14 (3.14.0)
  Command not found: alembic
  ```
- `poetry run alembic upgrade head` (exit 1)
  ```text
  The currently activated Python version 3.10.19 is not supported by the project (>=3.11).
  Trying to find and use a compatible version. 
  Using python3.14 (3.14.0)
  Command not found: alembic
  ```

Total migration files found: **39**

| Migration file | Parsed revision | Parsed down_revision |
|---|---|---|
| `001_expand_enums.py` | `001_expand_enums` | `'f8e672d106cf'` |
| `001_initial_schema.py` | `001_initial_schema` | `None` |
| `002_create_critical_tables.py` | `002_create_critical_tables` | `'001_initial_schema'` |
| `003_add_large_print_column.py` | `003_add_large_print` | `'001_expand_enums'` |
| `004_create_program_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `005_create_learning_center_tables.py` | `5e4a2b1c3d9f` | `'004_create_program_tables'` |
| `006_add_checkout_and_acquisition_constraints.py` | `006` | `'003_add_large_print'` |
| `006_add_trigram_indexes.py` | `006_add_trigram_indexes` | `'5e4a2b1c3d9f'` |
| `007_create_board_audit_logs.py` | `007_create_board_audit_logs` | `'006_add_trigram_indexes'` |
| `008_add_document_versions.py` | `008_add_document_versions` | `'007_create_board_audit_logs'` |
| `008_add_patron_autocomplete_indexes.py` | `008_add_patron_autocomplete_indexes` | `'007_create_board_audit_logs'` |
| `009_create_book_challenge_tables.py` | `009_create_book_challenge_tables` | `'008_add_patron_autocomplete_indexes'` |
| `009_law_enforcement_audit_protections.py` | `009_law_enforcement_audit_protections` | `'007_create_board_audit_logs'` |
| `010_create_literacy_program_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `010_immigrant_services_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `011_create_literacy_tutor_and_matching_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `012_create_literacy_resources_and_partnerships_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `05f18b90504c_merge_three_heads.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `20e4f14c1e23_create_eod_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `2b7a4f9c1e3d_enhance_end_of_shift_checklist.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `31fff89cfc72_add_remaining_missing_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `323366613de3_reading_programs_extended.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `3bea107cb857_create_reading_programs_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `687016653a03_add_legal_compliance_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `6f7abcfc186e_create_all_remaining_model_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `80be02cb8dab_create_outreach_partners_table.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `901f08145cff_add_missing_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `a1b2c3d4e5f6_add_computer_management_system.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `a1b2c3d4e5f6_create_recent_searches_table.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `a3b5c8e2f7d1_add_staff_onboarding_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `a3b7c9d1e5f2_add_missing_timestamp_columns.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `b4c8d2e6f3a7_add_missing_tables_round2.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `b7d3e9f2a1c4_add_tech_booking_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `c5d9e3f7a1b4_add_timestamps_round2.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `c61b8b2ed1e5_add_strategic_leadership_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `d6e4f8a2b3c5_fix_schema_for_seeds.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `da92e59bfe12_schema_cleanup.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `e3a7f1b2c5d9_add_checkout_item_copy_status_index.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |
| `f8e672d106cf_create_job_failure_tables.py` | `UNPARSEABLE/MISSING` | `UNPARSEABLE/MISSING` |

Parsed valid `revision` identifiers in 12/39 files.

## 3-4. Model definitions vs actual database schema
- SQLite database inspected: `backend/lsc.db`
- DB tables present: **0**
- Model tables detected: **885**
- Model tables missing in DB: **885**
- Model columns missing in existing DB tables: **0**

First 50 model tables missing from DB:
- `achievements`
- `ada_compliance`
- `aed_locations`
- `agenda_items`
- `agent_analytics`
- `agent_conversations`
- `agent_knowledge_base`
- `agreement_amendments`
- `ai_configurations`
- `ai_tools`
- `alarm_system_integrations`
- `alert_thresholds`
- `allclear_announcements`
- `announcements`
- `annual_report_history`
- `annual_report_validation_rules`
- `annual_reports`
- `anonymous_incident_patterns`
- `appreciation_records`
- `article_bookmarks`
- `article_versions`
- `audit_logs`
- `audit_readiness_checklists`
- `audit_scans`
- `author_balances`
- `author_embeddings`
- `author_payout_history`
- `author_payout_settings`
- `auto_generated_questions`
- `auto_save_entries`
- `availability_preferences`
- `background_checks`
- `batch_processing_sessions`
- `bibframe_authority_links`
- `bibframe_contributors`
- `bibframe_instances`
- `bibframe_items`
- `bibframe_subjects`
- `bibframe_works`
- `board_audit_logs`
- `board_committee_members`
- `board_committees`
- `board_decision_links`
- `board_document_versions`
- `board_documents`
- `board_meeting_briefs`
- `board_meetings`
- `board_members`
- `board_minutes`
- `board_motions`

## 5. Recent migrations that altered tables
Recent commits touching `alembic/versions`:
```text
b8c5680 2026-02-20 Merge pull request #842 from luminarynerds/claude/add-literacy-management-bLPXo
c173bdd 2026-02-20 Add comprehensive literacy program management system to LSC
e006729 2026-02-20 Merge PR #803: Resolve conflicts
76fe2b2 2026-02-20 Merge pull request #805 from luminarynerds/claude/add-tech-booking-system-TP6J8
7df343c 2026-02-20 Add comprehensive end-of-shift support to LSC
3ae0b2c 2026-02-20 feat: Add complete technology assistance booking system
93e681f 2026-02-20 Merge pull request #791 from luminarynerds/claude/add-immigrant-services-6xXUY
ee1bc42 2026-02-20 Add comprehensive immigrant services features to LSC
19f9595 2026-02-20 Add comprehensive staff onboarding workflow to LSC
c5caed4 2026-02-19 Implement public computer management system for LSC (#769)
39df227 2026-02-19 Add advanced unified staff search with fuzzy matching (#766)
0e3671d 2026-02-19 Add comprehensive reading program documentation and seed data (#765)
b205718 2026-02-20 fix: Replace undefined current_user_id() with PostgreSQL current_user in migration 009
e511f21 2026-02-20 Add Priority 2 accessibility enhancements
28306b5 2026-02-18 fix: align DB schema and seed scripts for successful data population
```

## 6. Enum types in database
SQLite does not have native enum types, and no enum-like schema objects were found in `sqlite_master`.

## 7. Index/constraint checks
No tables exist in `lsc.db`, therefore no indexes or constraints are present.

## Upgrade head verification
Could not execute `alembic upgrade head` in this environment because Alembic is unavailable and dependencies cannot be installed from package index.
