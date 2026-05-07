<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Library Migration Playbook — Design Document

## Overview

L30 provides a guided, 6-phase migration pipeline for libraries moving from any ILS (Koha, Evergreen, Sierra, etc.) into L30. The pipeline enforces strict sequential ordering with validation gates between phases. Both a UI wizard and API path are supported.

Target audience: Library IT staff AND non-technical library directors. The UI wizard handles the non-technical path; the API handles automation.

## Migration Phases

### Phase 1: Pre-Migration Assessment

- Library uploads sample data (100-500 MARC records, sample patron CSV)
- L30 auto-detects format (MARC21 binary, MARCXML, CSV), encoding (UTF-8, MARC-8, Latin-1)
- Field coverage analysis: reports which MARC fields are populated and at what rate
- Data quality flags: duplicate ISBNs, missing titles, malformed dates, encoding issues
- Patron field mapping preview: auto-maps CSV headers to L30 fields
- Scope estimate: projected import time, storage impact
- Output: Migration Assessment Report with readiness score
- Light ILS tips section: common export commands for Koha, Sierra, Evergreen (not full guides)

### Phase 2: Catalog Import

- Input: MARC21 (.mrc), MARCXML (.xml/.marcxml), CSV
- MARC Anti-Corruption Layer extracts: 020→ISBN, 100→Author, 245→Title, 260/264→Publisher, 650→Subjects, 082→Dewey, 050→LC
- Deduplication: ISBN exact match, then title+author+year fuzzy match (rapidfuzz, 85% threshold)
- Three duplicate options: skip, merge (enrich existing), create new
- Validation, preview, dry run, execute in batches of 500
- Records get cataloging_status=cataloged
- Gate: at least 1 catalog record imported

### Phase 3: Holdings Import

- Input: CSV (one row per barcode)
- Required: barcode, catalog_reference (ISBN, OCLC number, or source bib ID)
- Optional: call_number, location, condition, copy_number, acquisition_date, replacement_cost
- Catalog linkage: match by ISBN → OCLC → title+author
- Branch mapping table: source location codes → L30 branch IDs (saved and reused)
- Condition normalized to L30 ItemCondition enum
- Processing status: SHELVED (already on physical shelves)
- Gate: at least 1 holding linked

### Phase 4: Patron Import

- Input: CSV
- Required: name (or first_name + last_name), email OR library_card
- Optional: phone, address, patron_type, date_of_birth, language_preference, notice_preference, home_branch
- Deduplication by email (exact), then library card (exact)
- Patron type normalization mapping table (A/ADULT→adult, J/JUV→child, YA/TEEN→teen)
- Passwords NOT imported — patrons get "pending activation" status, must set password on first login
- PII rejection: SSN fields rejected with warning
- Expired patrons: import as is_active=False or filter out (library's choice)
- Library card numbers preserved (no re-carding)
- Gate: at least 1 patron imported

### Phase 5: Active Circulation (critical for cutover)

Three sub-imports in order:

#### 5a: Outstanding Fines

- Input: CSV with patron_barcode, amount, reason, date_assessed, optional item_barcode
- Linked to patrons (Phase 4) and optionally holdings (Phase 3)
- Original fine dates preserved

#### 5b: Active Holds

- Input: CSV with patron_barcode, catalog_reference, hold_date, position_in_queue, pickup_branch
- Hold queue order preserved
- Holds on items not in catalog are flagged and skipped

#### 5c: Current Checkouts

- Input: CSV with patron_barcode, item_barcode, checkout_date, due_date
- Creates active checkout records, flips item status to checked_out
- Due dates preserved exactly
- Overdue items immediately visible in reports
- This is the last import before go-live

### Phase 6: Historical Data (optional)

Three independent sub-imports:

#### 6a: Circulation History

- Input: CSV with patron_barcode, item_barcode, checkout_date, return_date
- Uses existing CIRCULATION_HISTORY import type
- Background batch processing (5,000 rows per batch)
- Optional date range filter

#### 6b: Reading History (patron opt-in only)

- Only imported for patrons with reading history enabled
- Privacy flag preserved

#### 6c: Statistical Summaries

- Input: CSV with date, branch, metric_name, value
- Feeds reporting dashboards

## Cutover Strategies

### Strategy A: Big Bang (recommended for <100k items)

- Friday evening: close, freeze circulation in old ILS
- Friday night: export final data, import Phase 5 (Phases 1-4 pre-loaded)
- Saturday: spot checks (scan barcodes, look up patrons, verify holds)
- Sunday: staff training, resolve flagged errors
- Monday: open on L30, old system read-only for 30 days

### Strategy B: Parallel Run (recommended for >100k items)

- Week 1: import Phases 1-4, staff uses L30 for searching alongside old ILS
- Weeks 2-3: L30 for all non-circulation tasks, staff reports data gaps
- Week 3-4: cutover evening — freeze old system, import Phase 5, go live
- +30 days: old system read-only, then decommissioned

## UI Migration Wizard

### Migration Dashboard (/staff/admin/migration-project)

- 6-phase visual stepper
- Current phase highlighted, future phases locked
- Completed phases show green checkmark with summary stats

### Per-phase UI pattern (consistent):

1. Upload — drag-and-drop, shows file size and estimated row count
2. Mapping — two-column table: source column → L30 field, auto-detected pre-filled
3. Preview — paginated table, first 50 rows, pass/warning/error badges
4. Dry Run — single button, shows would create/merge/skip/error summary
5. Execute — progress bar, live count, cancel button, estimated time
6. Report — downloadable PDF/CSV, error log, next-phase unlock

### Role gating

- ADMIN and DIRECTOR: full migration wizard access
- STAFF with cataloger role: individual phase imports via regular import tools

## Error Handling & Rollback

### Per-row

- Each row independently validated
- Error categories: FATAL (missing required), WARNING (missing optional), INFO (auto-corrected)
- Configurable error threshold (default 10%) — auto-pauses if exceeded

### Per-phase

- Full rollback via /api/v1/import/{job_id}/rollback
- Rollback deletes created records, re-locks subsequent phases

### Full migration

- "Start Over" button rolls back all phases in reverse (6→5→4→3→2)
- Requires DIRECTOR role confirmation
- Old system kept read-only 30 days as safety net

### Common failure scenarios

- Encoding garbage → assessment catches, library re-exports UTF-8
- Orphaned holdings → error report lists them, re-import missing bibs
- Duplicate patrons → flagged, staff resolves via merge UI
- Barcode collisions → flagged, staff assigns new barcode

## Technical Architecture

### Existing infrastructure leveraged:

- ImportService (import_service.py) — full 6-stage pipeline already built
- ImportJob/ImportRecord models — progress tracking, rollback support
- MARC ACL (marc_acl.py) — MARC21 field extraction
- pymarc — MARC21/MARCXML parsing
- rapidfuzz — fuzzy deduplication
- MigrationWizardPage.tsx — existing wizard UI (single-phase)

### New components:

- MigrationProject model — tracks 6-phase pipeline state
- MigrationProjectService — orchestrates phases with gating
- /api/v1/migration-project/ routes — phase-aware API
- MigrationProjectPage.tsx — multi-phase wizard UI
- Fines/Holds import types — new ImportJobType values

### API endpoints (new):

- POST /api/v1/migration-project/ — create project
- GET /api/v1/migration-project/{id} — status with all phases
- POST /api/v1/migration-project/{id}/phases/{phase}/upload
- POST /api/v1/migration-project/{id}/phases/{phase}/validate
- POST /api/v1/migration-project/{id}/phases/{phase}/execute
- POST /api/v1/migration-project/{id}/phases/{phase}/rollback
- GET /api/v1/migration-project/{id}/report — final summary
