# Feature Recovery List — 5-Day Rollback

> Generated 2026-02-09 from git history review.
> These are the significant feature commits that were lost in the database rollback
> and need to be re-implemented. Organized by category, most impactful first.

---

## 1. Patron-Facing Features

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #631 | **Patron onboarding flow** — 5-step wizard with homepage personalization | New tables likely |
| #628 | **Real-time WebSocket notifications** for patron-facing updates | Requires notification tables |
| #623 | **Patron-facing live notifications** via event sourcing infrastructure | Event store tables |
| #528 | **Comprehensive personalization system** for user preferences | Preferences schema |
| #485 | **Instant patron context card** on LSC card scan | May reference new columns |
| #637 | **Community Resources and Archives** added to Community dropdown menu | UI + possible new models |
| — | **OverDrive closure notice** on digital resources page | UI-only, low risk |

## 2. Search & Cataloging

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #627 | **Native PostgreSQL full-text search** — tsvector, trigram, hybrid semantic | DB extensions + indexes |
| #603 | **pgvector semantic search upgrade** — real Vector columns, discovery features | Requires pgvector extension |
| — | **AI-powered semantic search** with vector embeddings | Depends on #603 |
| — | **Comic & graphic novel cataloging system** | New catalog fields/tables |
| — | **MARC 250 (Edition) and 490 (Series) support** | Schema additions |
| — | **Cross-format linking** for media adaptations | Link/junction tables |
| — | **Japanese name handling** for LSC | Possible new columns |
| — | **Manga cataloging efficiency** for reduced series data entry | UI + backend |
| — | **Missing item statuses added**: on_order, in_processing, missing, withdrawn, reference, restricted | Enum/status table changes |

## 3. Circulation & Checkout

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #630 | **Bulk import service** — patrons, catalog items, holdings, circulation history | Import tables/queues |
| #484 | **Streamlined checkout mode** | New checkout flow |
| #487 | **Fast book drop processing** (100 items in <10 min) | Backend optimizations |
| #486 | **Intelligent problem resolution** for checkout operations | Decision tables |
| #480 | **Real-time shelf status** enhancements to catalog detail | Possible new columns |
| #525 | **Comprehensive undo/reversal operations API** | Reversal log tables |

## 4. Staff & Admin Tools

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #636 | **Workflow automation system** for multi-step staff processes | Workflow engine tables |
| #602 | **Fair scheduling system** with constraint solver and payroll integration | Scheduling tables |
| #555 | **Admin Dashboard and configuration management UIs** | UI + config tables |
| #552 | **Roles & Permissions management tab** on Admin Users page | RBAC tables |
| #541 | **Focus time management** for deep work scheduling | New tables |
| #540 | **Task batching suggestions** for staff efficiency | Suggestion tables |
| #527 | **PTO management system** with positive culture messaging | PTO tables |
| #516 | **Staff onboarding system** with API endpoints | Onboarding tables |
| #490 | **Staff schedule fairness rules engine** and equity management | Rules tables |
| #492 | **Shift swap board** — listings, claims, matching | Swap tables |
| #489 | **Staff knowledge base system** | KB tables |
| #491 | **Board report generation** with templates and scheduling | Report templates |
| — | **End-of-Shift Checklist API** | Checklist tables |
| — | **Joy capture system** | Staff wellness tables |
| — | **Perfectionism antidotes system** | Staff wellness tables |
| — | **Patron boundary management** for staff protection | Policy tables |
| — | **Professional judgment framework** for trusted staff decisions | Framework tables |

## 5. Safety & Emergency Systems

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #501 | **Panic alert and building security integration** | Alert tables |
| #500 | **Active Threat Response System** | Response protocol tables |
| #498 | **Medical emergency alert system** | Alert tables |
| #497 | **After-hours emergency routing** | Routing config tables |
| #496 | **Staff safety and panic system** with protective policies | Safety tables |
| #495 | **End-of-day automation** for library closing | Automation tables |
| #493 | **Discreet panic alert system** for staff safety | Alert tables |
| #499 | **Safety and patron privacy policies** | Policy tables |

## 6. Programs & Services

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #536 | **FAQ Chatbot** with pattern matching and analytics | Chat/FAQ tables |
| #535 | **Digital signage control system** | Signage tables |
| #532 | **Storytime program management** | Program tables |
| #598 | **Genealogy research platform** with collaborative family tree builder | Genealogy tables |
| — | **Genealogy training courses** | Course tables |
| #478 | **Smart automated patron communications scheduler** | Scheduler tables |
| #471 | **Reading program seed data** and verification scripts | Seed data |
| #479 | **Intelligent scheduling orchestration** endpoint | Orchestration tables |

## 7. Room & Space Management

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #506 | **Walk-in room management** with queue support | Queue tables |
| #505 | **Room reservation system** with advanced features | Reservation tables |
| #504 | **Lost and found management system** | Lost/found tables |
| #507 | **Print management system** | Print job tables |

## 8. Volunteer Management

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #509 | **Comprehensive volunteer management system** | Volunteer tables |
| #508 | **Teen volunteer program** features | Teen program tables |

## 9. Compliance & Reporting

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #512 | **Compliance tracking system** for library operations | Compliance tables |
| #511 | **State annual report system** with validation and export | Report tables |
| #510 | **Partner collaboration features** | Partner tables |
| #515 | **Technology assistance booking** with staff/volunteer management | Booking tables |
| #514 | **Closure management system** for branches | Closure tables |
| #513 | **Emergency Operations API** for disaster management | Emergency ops tables |
| — | **Unified compliance audit platform** | Audit tables |
| #488 | **Collection development intelligence** reporting | Analytics tables |

## 10. Infrastructure & Performance (No DB tables, but important)

| PR/Commit | Feature | Notes |
|-----------|---------|-------|
| #620 | **Distributed cache locking**, cascade invalidation, warming pipeline | Redis config |
| #625 | **Performance testing pipeline** with regression detection | CI config |
| #617 | **Page transitions, skeleton-first loading**, interactive feedback | Frontend-only |
| #618 | **PageShell, StaffShell, AdminShell** layout components | Frontend-only |
| #612 | **Per-category endpoint rate limits** with Redis-backed tracking | Redis config |
| #610 | **Automated performance benchmarks in CI** | CI config |
| #608 | **API contract testing** with schema snapshots | Test infrastructure |
| #600 | **Mutation testing infrastructure** | Test infrastructure |
| #605 | **Offline-first architecture** with dyslexia support | Frontend + service worker |
| — | **React frontend optimization**: bundle splitting, prefetching, offline checkout | Frontend-only |
| #632 | **i18n validation and migration utilities** | Utility code |
| #626 | **Unified ReportBuilder framework** (consolidated 5+ generators) | Backend refactor |
| #611 | **Unified notification service** (consolidated 7 services) | Backend refactor |
| #614 | **Shared dashboard components** (StatCard, StatGrid, MetricChart) | Frontend components |

## 11. Seed Data (needs re-seeding after DB restore)

| Commit | Data |
|--------|------|
| 331cf34 | Financial seed data for testing/demo |
| e0b56cd | Board governance seed data |
| 92949df | UGC seed data — reviews, flags, reading lists |
| 008110e | Legal resource seed data — glossary, clinics, registrations |
| e235643 | Reading program seed data |

---

## Recommended Recovery Priority

1. **Search & Cataloging** (#627, #603) — core functionality, DB-heavy
2. **Circulation & Checkout** (#630, #484, #487) — daily operations
3. **Patron-Facing Features** (#631, #628, #623) — user experience
4. **Staff & Admin Tools** (#636, #602, #555, #552) — operational needs
5. **Safety & Emergency** (#501, #500, #498) — compliance/safety critical
6. **Seed Data** — re-run seed scripts after migrations are stable
7. **Programs & Services** — can be phased in
8. **Room/Space/Volunteer** — can be phased in
9. **Infrastructure** (#620, #612) — no DB impact, merge from git
10. **Compliance & Reporting** — can be phased in last
