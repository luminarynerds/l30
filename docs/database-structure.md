# L30 Database Structure

A domain-level review and diagram of the L30 PostgreSQL schema, followed by
the findings of a parallel six-audit pass over the model directory. The
codebase defines **989 SQLAlchemy model classes across 234 model files** in
`backend/app/models/`; this document groups them into functional domains,
identifies the hub tables, and names the specific places the schema is drifting.

## Stack

- **Engine:** PostgreSQL 16 + `pgvector` extension
- **ORM:** SQLAlchemy (async, asyncpg driver)
- **Migrations:** Alembic (256 revisions; current head `challenger_pii_001`),
  with a parallel raw-SQL init path under `backend/scripts/init_schema_async_raw_sql.py`
  flagged as tech debt for consolidation
- **Tenancy:** Single database, multi-tenant. `library_system_id` lives on only
  a small handful of models; most isolation is implicit via the `branches`
  hierarchy and `organization_features`.

## Shared mixins (`backend/app/models/mixins.py`)

| Mixin | Adds | Notes |
|---|---|---|
| `TimestampMixin` | `created_at`, `updated_at` (server defaults `now()`; `onupdate=now()`) | Preferred over hand-rolled timestamps |
| `AuditMixin` | `created_by_id` FK→`users`, `created_by` relationship | "Who created this row" |
| `SoftDeleteMixin` | `is_deleted` (indexed), `deleted_at`, `deleted_by_user_id`, `deletion_reason` | Only 2 models use it today — pending design decision |

## Hub tables (most-referenced)

Inbound FK counts approximate how "central" a table is to the schema.

| Rank | Table | Inbound FKs | Role |
|---|---|---|---|
| 1 | `users` | ~871 | Patron + staff identity. Touched by almost every operational table. |
| 2 | `catalog_items` | ~53 | Bibliographic root for the collection. |
| 3 | `branches` | ~14 | Physical/organizational unit; parent of rooms, events, programs. |
| 4 | `checkouts` | ~12 | Circulation transaction; parent of fines, renewal audits. |
| 5 | `events` | ~8 | Program/engagement calendar. |
| 6 | `programs` | ~8 | Recurring library program. |
| 7 | `holds` | ~4 | Hold queue; references users, items, pickup branch. |
| 8 | `patron_accounts` | ~1 | Prepaid balance ledger, 1:1 with users. |
| 9 | `collection` | ~2 | Archival hierarchy (DACS-aligned), self-referential. |
| 10 | `library_branding` | singleton | System-wide config (`CHECK id = 1`). |

## Functional domains

The 234 model files (989 classes) fall into ~15 functional clusters.

| Domain | ~Count | Representative models |
|---|---|---|
| Identity & Access | 17 | `user`, `patron_account`, `oauth_account`, `session`, `api_key`, `permission`, `household`, `card_application`, `lifecycle`, `known_device`, `ban_tracker` |
| Catalog & Cataloging | 25 | `catalog`, `item_copies`, `catalog_authority`, `catalog_state_event`, `bibframe`, `marc_batch`, `marc_macro`, `z3950_source`, `open_library`, `comic_cataloging`, `manga_cataloging`, `link_health`, `import_job`, `version_history` |
| Circulation & Holds | 15 | `circulation` (Checkout, Hold), `fine`, `lost_damaged`, `interlibrary_loan`, `book_drop`, `shelf_reading`, `availability_watch`, `rfid`, `book_challenge` |
| Multi-Branch & Organization | 12 | `multi_branch`, `library_branding`, `local_authority`, `organization_features`, `state_compliance`, `cipa_compliance`, `demo_tenant` |
| Programs & Events | 12 | `program`, `program_registration`, `program_family`, `event`, `event_registration`, `event_review`, `event_marketing`, `storytime`, `attendance`, `cohort`, `volunteer` |
| Facilities & Reservations | 8 | `room`, `tech_booking`, `equipment`, `makerspace`, `kiosk_device`, `emergency_operations`, `outreach` |
| Acquisitions & Purchasing | 10 | `acquisition` (Fund, Vendor, PurchaseOrder, POItem), `purchase_request`, `overflow_purchase`, `serial`, `publisher_data`, `pod_order` |
| Donations & Materials | 5 | `donation`, `archival`, `weeding`, `repair`, `lost_damaged` |
| Notifications & Comms | 8 | `notification`, `notification_preference`, `notification_failure`, `sms`, `print_notice`, `emergency_alert`, `patron_communication` |
| Audit, Compliance & Legal | 10 | `audit_log`, `operations_audit_log`, `board_audit_log`, `report_audit`, `public_records_request`, `law_enforcement_request`, `privacy_ledger`, `legal_compliance`, `dmca`, `unified_compliance_audit` |
| Reading, Learning & Engagement | 28 | `reading_list`, `reading_goal`, `reading_progress`, `learning_path`, `rubric`, `knowledge_base`, `favorite`, `curated_recommendations`, `indie_*`, `review`, `review_response`, `engagement`, `joy_capture` |
| AI, Generation & Personalization | 15 | `ai_agents`, `ai_config`, `ai_guardrails`, `ai_tools`, `embeddings`, `generated_content`, `search_analytics`, `journey_instrumentation`, `nudge`, `mood_category`, `staff_picks` |
| Community & Outreach | 18 | `community`, `community_resource`, `immigrant_services`, `literacy_*`, `home_delivery`, `teen_volunteer`, `genealogy*`, `partner_collaboration` |
| Digital & Streaming Access | 12 | `digital_access`, `ebook_access_card`, `ebook_checkout_log`, `ebook_curation`, `feedbooks`, `database_subscription`, `download_event`, `streaming`, `sip2`, `offline_sync` |
| Operations, Reporting & Analytics | 30+ | `end_of_day`, `end_of_shift`, `shift_handoff`, `staff_time_entry`, `staff_pay_rate`, `pto`, `annual_report`, `usage_statistics`, `report_schedule`, `task_batching`, `system_status`, `signage`, `workflows`, `migration_project` |

## Core ER diagram

```mermaid
erDiagram
    library_branding ||--o{ branches : "scopes (implicit)"
    branches ||--o{ branches : "parent_id (hierarchy)"

    users ||--|| patron_accounts : "1:1 patron_id"
    patron_accounts ||--o{ patron_transactions : "account_id"
    users ||--o{ oauth_accounts : "user_id"
    users ||--o{ sessions : "user_id"
    users ||--o{ api_keys : "user_id"

    catalog_items ||--o{ item_copies : "catalog_item_id"
    catalog_items ||--o{ collection_items : "catalog_item_id"
    collection ||--o{ collection : "parent_id"
    collection ||--o{ collection_items : "collection_id"

    users ||--o{ checkouts : "user_id RESTRICT"
    catalog_items ||--o{ checkouts : "item_id RESTRICT"
    item_copies ||--o{ checkouts : "item_copy_id"
    checkouts ||--o{ fines : "checkout_id"
    users ||--o{ fines : "user_id"

    users ||--o{ holds : "user_id RESTRICT"
    catalog_items ||--o{ holds : "item_id RESTRICT"
    branches ||--o{ holds : "pickup_location_id"

    branches ||--o{ events : "branch_id SET NULL"
    events ||--o{ event_registrations : "event_id"
    users ||--o{ event_registrations : "user_id"
    events ||--o{ event_reviews : "event_id"

    branches ||--o{ programs : "branch_id"
    programs ||--o{ program_registrations : "program_id"
    users ||--o{ program_registrations : "user_id"

    branches ||--o{ rooms : "branch_id"
    rooms ||--o{ room_reservations : "room_id"
    users ||--o{ room_reservations : "user_id"

    vendors ||--o{ purchase_orders : "vendor_id"
    funds ||--o{ purchase_orders : "fund_id"
    purchase_orders ||--o{ purchase_order_items : "po_id"
    catalog_items ||--o{ purchase_order_items : "catalog_item_id"

    users ||--o{ notifications : "user_id"
    users ||--o{ notification_preferences : "user_id"

    users ||--o{ audit_log : "actor_id"
    users ||--o{ operations_audit_log : "user_id"
```

## Domain cluster map

```mermaid
flowchart LR
    subgraph IDENTITY["Identity & Access"]
        users[(users)]
        patron_accounts[(patron_accounts)]
        sessions[(sessions)]
        api_keys[(api_keys)]
    end

    subgraph ORG["Organization"]
        library_branding[(library_branding)]
        branches[(branches)]
        org_features[(organization_features)]
    end

    subgraph CATALOG["Catalog & Cataloging"]
        catalog_items[(catalog_items)]
        item_copies[(item_copies)]
        collection[(collection)]
        bibframe[(bibframe)]
        marc[(marc_batch / marc_macro)]
    end

    subgraph CIRC["Circulation & Holds"]
        checkouts[(checkouts)]
        holds[(holds)]
        fines[(fines)]
        ill[(interlibrary_loan)]
    end

    subgraph PROG["Programs & Events"]
        events[(events)]
        event_reg[(event_registrations)]
        programs[(programs)]
        program_reg[(program_registrations)]
    end

    subgraph FAC["Facilities"]
        rooms[(rooms)]
        equipment[(equipment)]
        makerspace[(makerspace)]
    end

    subgraph ACQ["Acquisitions"]
        funds[(funds)]
        vendors[(vendors)]
        po[(purchase_orders)]
        po_items[(purchase_order_items)]
    end

    subgraph COMMS["Notifications"]
        notif[(notifications)]
        notif_pref[(notification_preferences)]
        sms[(sms)]
    end

    subgraph AUDIT["Audit & Compliance"]
        audit_log[(audit_log)]
        ops_audit[(operations_audit_log)]
        privacy_ledger[(privacy_ledger)]
    end

    subgraph AI["AI & Personalization"]
        embeddings[(embeddings)]
        ai_agents[(ai_agents)]
        gen_content[(generated_content)]
    end

    ORG --> CATALOG
    ORG --> PROG
    ORG --> FAC
    IDENTITY --> CIRC
    CATALOG --> CIRC
    CATALOG --> ACQ
    IDENTITY --> PROG
    IDENTITY --> COMMS
    IDENTITY --> AUDIT
    CIRC --> AUDIT
    CATALOG --> AI
```

---

# Audit findings (2026-12)

Six parallel read-only audits covering enums, cascades, mixins, schema drift,
indexes, and duplicate/overlapping models. Counts cited below are best-effort
grep estimates unless tied to a script output.

## Severity-ranked findings

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | CRITICAL | Law-enforcement audit logs were `cascade="all, delete-orphan"` — legally-mandated records would auto-purge with parent | **FIXED** (see migration `le_audit_restrict_001`) |
| 2 | CRITICAL | Three competing compliance platforms (`compliance_tracking`, `legal_compliance`, `unified_compliance_audit`) — data consistency hazard | open |
| 3 | HIGH | **1,376 of 1,744 FK columns (79%) lack `index=True`** — Postgres does not auto-index FKs | migration staged (`add_missing_fk_indexes_001`) |
| 4 | HIGH | Financial records cascade-delete: EDI invoices, vendor budget transactions, print refunds, user-deletion-cascading reading history | open |
| 5 | HIGH | Three schema sources of truth diverge: models declare 1,046 tables; raw SQL covers 975 (116 missing); Alembic baseline covers 1,011 (59 missing) | open |
| 6 | HIGH | 10 model files not imported in `app/models/__init__.py` — at risk of not being registered with metadata | open |
| 7 | MEDIUM | Enum drift: `blog.py` raw `SQLEnum` missing `values_callable`; 20 enum-name collisions; 14 string-literal enum assignments | **FIXED blog.py**; name collisions open |
| 8 | MEDIUM | Convention drift: TimestampMixin adoption 41%, AuditMixin adoption 4%, **108 naive `DateTime` columns** (no timezone) | open |
| 9 | MEDIUM | `users.id` cascade policy is incoherent: 684 SET NULL vs 238 CASCADE vs 2 RESTRICT | open |
| 10 | MEDIUM | Partial multi-tenancy: `library_system_id` lives on only a handful of models; tenant isolation depends on app-layer filtering | open |
| 11 | LOW | Duplicate/vestigial models: `indie_reading_*` mirrors `reading_*`, `staff_presence` mirrors `staff_time_entry` | open |
| 12 | LOW | `SoftDeleteMixin` adopted by 2 models; 5 others hand-roll `is_deleted`/`deleted_at` | open |
| 13 | LOW | `support_agent.py:36` DocChunk pgvector column has no HNSW/IVFFlat index | open |

## 1. Cascade & ondelete

**Totals**

- 307 `cascade="all, delete-orphan"` declarations.
- 1,870 FKs total, 99.4% with explicit `ondelete=`:
  - SET NULL: 1,006 (53.8%)
  - CASCADE: 844 (45.2%)
  - RESTRICT: 9 (0.5%)

**Dangerous cascades (must change)**

| File:Line | Relationship | Why it's wrong |
|---|---|---|
| `law_enforcement_request.py:172` | `audit_logs` (parent-side) | Fixed in this commit (removed cascade; FK → RESTRICT) |
| `edi.py:136` | `VendorEDIProfile.transactions` | Financial — vendor profile deletion would purge transaction history |
| `edi.py:198-200` | `EDITransaction.invoices/shipment_notices/order_responses` | Financial — vendor reconciliation records |
| `acquisition.py:138` | `Vendor.edi_invoices` | Financial audit trail |
| `strategic.py:471` | `StrategicBudget.transactions` | Accounting history |
| `user.py:404-417` | `print_jobs`, `print_refunds` | Financial — patron deletion shouldn't purge billing |

**Suspect cascades (patron-owned history orphaned on parent delete)**

| File:Line | Relationship | Issue |
|---|---|---|
| `catalog.py:286-291` | `CatalogItem.favorites/reading_statuses/reviews/list_items` | Patron-authored content cascades on item deletion |
| `user.py:327-336` | `User.favorites/reading_statuses/reviews/reading_lists` | GDPR retention violated; should anonymize, not delete |
| `equipment.py:213-214` | `Equipment.checkouts/maintenance_records` | Audit history orphaned on equipment retirement |
| `learning_path.py:62` | `LearningPath.enrollments` | Patron progress lost on path deletion |

**`users.id` ondelete is incoherent** — 924 references split 684 SET NULL / 238 CASCADE / 2 RESTRICT. No policy. The 238 CASCADE references are landmines whenever a user row is hard-deleted.

## 2. Indexes

This is the biggest **performance** finding.

| Hot column class | Unindexed | Total | Rate |
|---|---:|---:|---:|
| FK columns | **1,376** | 1,744 | 79% |
| `status` columns | **321** | 351 | 91% |
| `created_at` columns | **241** | 261 | 92% |
| FKs to `users.id` | 707 | 871 | 81% |
| FKs to `catalog_items.id` | 47 | 53 | 89% |
| FKs to `branches.id` | 10 | 14 | 71% |

Postgres does **not** auto-index FK columns. The result is seq-scan on every
join through a hub table, on every `WHERE status = …` filter, and on every
date-range report.

`backend/docs/missing_fk_indexes.sql` holds 678 pre-prepared `CREATE INDEX`
statements. **This commit adds Alembic migration `add_missing_fk_indexes_001`
that runs them with `CREATE INDEX CONCURRENTLY IF NOT EXISTS`** (no write
locks), skipping statements whose target table is absent in the current
environment.

**Vector indexes**

- `embeddings.py:103` (TextEmbedding) and `embeddings.py:161` (AuthorEmbedding)
  have proper HNSW cosine indexes.
- `support_agent.py:36` (DocChunk) has **no ANN index** — similarity search
  falls back to seq-scan.

## 3. Enums

**Hard violation (now fixed)**

- `backend/app/models/blog.py` — raw `SQLEnum(BlogPostStatus, name=..., native_enum=False)`
  was missing `values_callable=lambda x: [e.value for e in x]`.
  `python scripts/check_drift.py --check enum_sync` reported `DRIFT (1)` on it.
  **Fixed in this commit.**

**Adoption**

- 690 enum class definitions in models.
- 509 columns use a Postgres enum; only **16 use `EnumColumn()`** (3%). The
  other 493 are raw `SQLEnum` — most do include `values_callable`.
- All enum **values** are lowercase — that rule is being followed.

**Name collisions (20 sets, ~40 classes)** — violates CLAUDE.md rule #5. Notable:

- `ReportStatus` defined in 4 files: `usage_statistics.py`, `unified_compliance_audit.py`, `annual_report.py`, `board/report.py`
- `DocumentType` / `DocumentStatus` collide between `genealogy_research.py` and `board/document.py`
- `IncidentStatus` collides between `staff_safety.py` and `unified_compliance_audit.py`
- `RelationshipType` collides between `genealogy_research.py` and `work_relationships.py`

**String-literal enum assignments (14)** — bypass type safety:

- `services/board_report_scheduler.py:203,220`
- `services/offline_sync_service.py:206-237`
- `services/mailchimp_service.py:124`
- `services/print_notice_service.py:742`
- `seeds/seed_batch_programs.py:155,358`
- `seeds/seed_board_data_full.py:358-359`
- `seeds/seed_knowledge_base_public.py:520-609` (5×)
- `seeds/seed_batch_patron_services.py:436`

## 4. Convention drift

**Adoption rates from `mixins.py`:**

| Mixin | Files using it | Files that should | Adoption |
|---|---:|---:|---:|
| `TimestampMixin` | 106 | 259 (have `created_at`) | **41%** |
| `AuditMixin` | 6 (all `board/`) | 141 (have `created_by_id`) | **4%** |
| `SoftDeleteMixin` | 2 | 7 (have `is_deleted` or `deleted_at`) | **29%** |

The remaining 150+ models hand-roll their own timestamp columns, with subtle
drift: most use `func.now()` server-side, but `demo_tenant.py:31`,
`perfectionism_antidotes.py:73-176`, and `system_status.py:260,298` use
Python-side `datetime.utcnow` — which fires at session start, not insert time,
and produces incorrect timestamps under load.

**108 naive `DateTime` columns** (no `timezone=True`):

- `focus_time.py:79-174` (7 columns)
- `pto.py:78-198` (6 columns)
- `perfectionism_antidotes.py:73-176` (7 columns)
- `library_branding.py:32`, `staff_safety.py:114`, `patron_boundaries.py:105`,
  `tech_support.py:55`, `system_status.py:260,298`

Mixing tz-aware and tz-naive timestamps in the same DB is the classic
off-by-one-hour production bug.

**PK type outliers** — 86 models use `Integer`, 3 use UUID
(`release_tracker.py:53,87`, `demo_tenant.py:22`), 5 use BigInteger
(`ebook_checkout_log.py:28`, `support_agent.py:19,54,99-100`).

**SoftDeleteMixin** is in a confused state: `version_history.py` both inherits
the mixin **and** re-declares the columns (lines 25 + 92-93) — redundant.
`staff_safety.py`, `patron_boundaries.py`, `user.py:665`, `learning.py:77`,
`engagement.py:99` hand-roll `is_deleted` / `deleted_at` instead of inheriting.

## 5. Schema sources of truth

**Three sources, three counts:**

| Source | Tables |
|---|---:|
| Models (`__tablename__` declarations) | 1,046 |
| `backend/migrations/*.sql` (raw SQL) | 975 |
| Alembic `initial_schema.sql` baseline + 256 revisions | 1,011 baseline |

**Divergence:**

- **116 tables in models but missing from raw SQL.** A fresh DB init via the
  raw-SQL path will be missing all of these (announcements, api_keys,
  archival_*, audit_logs, beta_invite_redemptions, blog_* (4 tables), …).
- **45 tables in raw SQL but no model.** Orphan tables: `ama_*` (3), `author_balances`,
  `author_payout_*`, `bibframe_*_contributors`, `cookie_of_week`, `ernie_sightings`,
  `indie_*` (15+), `oclc_queue`, `patron_author_follows`, `royalty_*`,
  `signage_*`, `story_arc_issues`.
- **24 tables in Alembic baseline but no model** (same flavor — dead tables).
- **59 tables in models but missing from Alembic baseline** — should be covered
  by post-baseline migrations.

**`backend/migrations/fix_schema_drift.sql`** exists precisely to patch this:
`ADD COLUMN IF NOT EXISTS` for fields models declare but raw SQL never
created. Its existence is the smoking gun.

**Other migration hygiene**

- 256 Alembic revisions. One head (`challenger_pii_001`) — the revision graph
  branches but converges, which is clean.
- `20260501_initial_schema.py` and `rp_notification_types_001_add_reading_program_values.py`
  have downgrades that `raise RuntimeError`. The initial is acceptable; the
  second is broken.
- 5 raw SQL migrations mix DDL with DML — violates CLAUDE.md:
  `indie_engagement_platform.sql`, `add_household_support.sql`,
  `add_library_branding_and_setup_complete.sql`,
  `homepage_content_management.sql`, `sync_all_missing_tables.sql`.

## 6. Duplicate / overlapping models

234 files, **989 model classes**. No duplicate `__tablename__` declarations,
but several clusters duplicate concerns:

**Three competing compliance platforms** (CRITICAL — must pick one):

- `compliance_tracking.py` — 13 tables, multi-regulation checklist
- `legal_compliance.py` — document-centric requirements + regulatory monitoring
- `unified_compliance_audit.py` — claims to consolidate but defines its own 7 tables

Plus `cipa_compliance.py` and `state_compliance.py` for narrower scopes.

**Audit cluster (6 files, 80% overlap)**

- `audit_log.py` — generic actions
- `operations_audit_log.py` — operational events (canonical per CLAUDE.md)
- `patron_merge_audit.py` — collapsible into above with `operation_type`
- `board_audit_log.py` — distinct schema, keep
- `report_audit.py` — report-access trail, keep
- `unified_compliance_audit.py` — see compliance section

**Reading cluster — `indie_*` duplicates `reading_*`**

- `indie_reading_list.py` ↔ `reading_list.py` — same schema, different provider
- `indie_reading_progress.py` ↔ `reading_progress.py` — same
- `reading.py` defines 38 more tables overlapping `gamification.py`
  (leaderboards, achievements, prizes)

**Other overlaps**

- `staff_presence.py` duplicates the latest-row query of `staff_time_entry.py`.
  Collapsible to a view.
- `branch.py` and `multi_branch.py` both define a `Branch`-flavored model.
  `branch.py` is NOT imported in `__init__.py`. Likely vestigial.

**10 models not imported in `app/models/__init__.py`** (metadata risk):

`beta_feedback.py`, `branch.py`, `community_metrics.py`, `kiosk_device.py`,
`library_branding.py`, `nudge.py`, `oauth_account.py`, `shift_handoff.py`,
`sip2.py`, `z3950_source.py`

---

## Fixes in this commit

| Finding | File | Change |
|---|---|---|
| #1 CRITICAL | `app/models/law_enforcement_request.py` | Removed `cascade="all, delete-orphan"` on `audit_logs` relationship; FK now `ondelete="RESTRICT"` with explicit index |
| #1 CRITICAL | `alembic/versions/20261212_le_audit_restrict_001.py` | New migration flipping the DB-level FK constraint from CASCADE → RESTRICT |
| #3 HIGH | `alembic/versions/20261212_add_missing_fk_indexes_001.py` | New migration running the 678 staged `CREATE INDEX CONCURRENTLY IF NOT EXISTS` statements, with per-statement error isolation |
| #7 MEDIUM | `app/models/blog.py` | Added `values_callable` to `BlogPostStatus` SQLEnum so `check_drift.py --check enum_sync` passes |

## Remaining remediation order

1. **This sprint:** Resolve findings #4 (financial cascades) and #9 (`users.id`
   cascade policy). Both are landmines whenever a row is hard-deleted.
2. **This sprint:** Pick one compliance platform (#2) and plan migration off
   the other two.
3. **Next sprint:** Convert 108 naive `DateTime` columns to `DateTime(timezone=True)` (#8).
   Migrate hand-rolled timestamps to `TimestampMixin`. Decide `SoftDeleteMixin` policy.
4. **Next sprint:** Rename 40+ colliding enum classes with domain prefixes (#7).
   Convert string-literal seed/service assignments to `MyEnum.VALUE.value`.
5. **Next quarter:** Retire raw-SQL init path (#5). Steps:
   (a) reconcile 45 orphan SQL tables with models, (b) confirm post-baseline
   Alembic covers the 59 missing tables, (c) eliminate `fix_schema_drift.sql`,
   (d) document Alembic as canonical.
6. **Next quarter:** Consolidate audit cluster (#11), merge `indie_reading_*`
   into `reading_*` with a `provider` field, verify 10 unimported models aren't dead code.

## Methodology & caveats

Six read-only audits run in parallel over `backend/app/models/`,
`backend/migrations/`, `backend/alembic/`, `backend/scripts/`. Counts come
from grep aggregation and are directionally accurate; spot-check citations
(file:line references above) are direct.

Known measurement gaps:

- Adoption rates compare files-using-mixin against files-with-the-related-column;
  some non-adopters may legitimately not need the mixin.
- The 116 / 45 / 59 / 24 schema-divergence numbers come from naive set
  differences on `__tablename__` strings — a real reconciliation against a
  fresh `pg_dump` would tighten these.
- "Likely dead" models are flagged from `__init__.py` non-imports plus zero
  service/api references — not a guarantee.
