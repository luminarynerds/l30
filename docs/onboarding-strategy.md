# L30 New-Library Onboarding Strategy

> How a new library goes from sign-up to fully operational using the tools L30 already ships. Three audiences (library/admin, staff, patron) are not separate programs: they are lanes inside one journey. The strategic value is not the menu of features. It is the **seams** marked in red, where the journey drops out of the product and becomes manual work.

Generated 2026-05-29 from a codebase audit of `/opt/l30`. Source references at the bottom.

## The journey

```mermaid
flowchart LR
  classDef guided fill:#e6f4ea,stroke:#1e7e34,stroke-width:1px,color:#143d23;
  classDef manual fill:#fdecea,stroke:#b02a37,stroke-width:1px,stroke-dasharray:4 3,color:#5c1a1f;
  classDef selfserve fill:#e7f0fb,stroke:#1c5fb0,stroke-width:1px,stroke-dasharray:2 2,color:#10314f;
  classDef milestone fill:#fff8e1,stroke:#b8860b,stroke-width:2px,color:#5c4400;

  subgraph ADMIN[" Library / Admin lane "]
    direction LR
    A0["First-boot middleware<br/>gates app until an admin exists"]:::guided
    A1["Setup wizard, 5 steps<br/>org · features · branding · policies · complete"]:::guided
    A1b{{"Policies set here are<br/>system-wide defaults only"}}:::manual
    A2["Migration wizard<br/>upload → validate → preview → map → dry-run → execute → rollback"]:::guided
    A2b{{"Per item-type / patron-type<br/>circ policies re-entered by hand"}}:::manual
    A2c{{"Two parallel<br/>catalog-import paths"}}:::manual
    A3["Copy cataloging<br/>Z39.50 / SRU + LC authority reconciliation"]:::guided
    A4["Go-live config<br/>self-checkout · RFID · SIP2"]:::selfserve
    GOLIVE(("GO-LIVE")):::milestone
    A5["Progressive adoption<br/>53 feature flags · All → Pro → Pro+ → Strategic"]:::selfserve
  end

  subgraph STAFF[" Staff lane "]
    direction LR
    S0{{"No email invite —<br/>admin creates staff directly"}}:::manual
    S1["Staff accounts + roles<br/>POST /users"]:::guided
    S1b{{"No admin first-login<br/>guidance"}}:::manual
    S2["StaffOnboarding<br/>training modules · policy acks · buddy/mentor"]:::guided
  end

  subgraph PATRON[" Patron lane "]
    direction LR
    P0["Self-registration<br/>+ card applications"]:::guided
    P1["Welcome wizard<br/>welcome → preferences → branch → tour → complete"]:::guided
    P2["Discover · hold · renew<br/>OPAC + semantic search"]:::guided
  end

  subgraph LEGEND[" Legend "]
    direction LR
    L1["Guided in-product"]:::guided
    L2{{"Manual / friction seam"}}:::manual
    L3["Self-serve toggle"]:::selfserve
  end

  A0 --> A1 --> A1b
  A1 --> A2 --> A2b
  A2 --> A2c
  A2 --> A3 --> A4 --> GOLIVE --> A5
  A1 --> S0 --> S1 --> S1b
  S1 --> S2 --> GOLIVE
  A2 --> P0
  GOLIVE --> P0 --> P1 --> P2
  A3 -. "catalog needed" .-> P2
  A1b -. "policies needed" .-> P2
```

## The seams (where the product hands off to manual work)

Each of these is a place where onboarding stops being guided. They are the backlog, in priority order of how early they bite:

1. **No staff email-invite flow.** Admins create staff one at a time via `POST /users`; the temp password is emailed out of band. No invitation token, no staff signup page. `app/api/v1/users.py:456`.
2. **No admin first-login guidance.** The setup wizard completes with `setup_complete=true` and drops the admin into a blank panel. No "next: import your catalog, add staff, set policies" guided path. `app/api/v1/setup/router.py:281`.
3. **Circulation policies are system-wide defaults only, and not importable.** Setup captures one loan period / fine schedule for the whole system; there is no UI for per-item-type or per-patron-type policies, and the migration wizard has no `policies` job type. Every library re-enters this by hand. `app/api/v1/setup/router.py:202`, `app/services/import_service/constants.py`.
4. **Two parallel catalog-import paths.** The old `/api/v1/catalog/import/*` and the newer unified `/api/v1/import/*` both ingest catalog CSV. Staff have to know which to use. `app/api/v1/catalog/import_router.py` vs `app/api/v1/import_routes.py`.
5. **No acquisitions / authority bulk import.** LC authority is reconcile-only (suggests matches); there is no bulk load of a library's existing authority file, and no PO / invoice / vendor migration. `app/services/authority_reconciliation_service.py`.
6. **Patron onboarding analytics exist but have no admin view.** `OnboardingAnalyticsEvent` is logged; no dashboard shows completion rate or step drop-off. `app/api/v1/patron_onboarding.py`.

## Maturity timeline

| When | Phase | Lanes active |
|------|-------|--------------|
| Week 1 | First boot → setup wizard → staff accounts → circ policy defaults | Admin, Staff |
| Week 1-2 | Patron types, item types, patron load (migration wizard) | Admin |
| Week 2-4 | Catalog load (MARC / CSV / copy cataloging), authority, holdings | Admin |
| Week 4 | Go-live config (self-checkout / RFID / SIP2), validation, **GO-LIVE** | Admin, Staff |
| Week 4+ | Patron self-registration + welcome wizard, notifications, privacy | Patron |
| Week 4-6 | Curated shelves, reading lists, semantic search tuning | Admin, Patron |
| Month 2+ | Progressive adoption: events, gamification, marketing, makerspace, learning | Self-serve toggles |
| Month 4-6+ | Acquisitions, serials, board governance, strategic planning, ILL | Self-serve toggles |

Tiers (53 feature flags, `registry.py:169-232`): **All** (events, book clubs, marketing, notifications, migration) → **Professional** (gamification, ILL, makerspace, genealogy, meeting rooms) → **Professional+** (acquisitions, AI tools, board, learning, home delivery) → **Strategic** (community outcomes, impact measurement, emergency services).

## Source map

| Stage | Backend | Frontend |
|-------|---------|----------|
| First-boot gate | `app/core/first_boot.py`, `app/services/setup_service.py:12` | n/a |
| Setup wizard | `app/api/v1/setup/router.py:60-297`, `app/seeds/bootstrap_library_system.py` | `pages/SetupWizardPage.tsx`, `components/setup/` |
| Migration wizard | `app/api/v1/import_routes.py`, `app/services/import_service/service.py` | `pages/MigrationWizardPage.tsx`, `pages/AdminMigrationWizardPage.tsx` |
| MARC batch | `app/api/v1/marc_batch.py`, `app/services/marc_batch_service.py` | `pages/staff/StaffLexileBulkImportPage.tsx`, `pages/staff/ExportMarcPage.tsx` |
| Copy cataloging | `app/services/z3950_service.py`, `app/api/v1/z3950_cataloging.py`, `app/services/authority_reconciliation_service.py` | staff cataloging UI |
| Staff onboarding | `app/api/v1/onboarding.py:70`, `app/models/onboarding.py:80`, `app/api/v1/users.py:456` | `pages/StaffOnboardingPage.tsx` |
| Patron onboarding | `app/api/v1/auth/registration.py:36`, `app/api/v1/patron_onboarding.py` | `pages/onboarding/{Welcome,Preferences,Branch,Tour,Complete}Page.tsx`, `contexts/OnboardingContext.tsx` |
| Feature flags / tiers | `app/api/v1/registry.py:169-232`, `app/api/v1/demo.py` | feature-gated routes |
