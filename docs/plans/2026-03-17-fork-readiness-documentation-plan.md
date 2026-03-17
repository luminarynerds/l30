# Fork-Readiness: Documentation & Decoupling Plan

**Date:** 2026-03-17
**Goal:** Make L30 (the platform) fork-ready by decoupling all LSC-specific (Little Schitt Creek) hardcoded content from the codebase, and ensuring documentation accurately describes L30 as a platform vs LSC as a tenant.

**Key distinction:** L30 = the open-source library platform. LSC/Little Schitt Creek = one library that uses it. "Bébé Memorial Library" = the LSC library's formal name. A fork should have ZERO LSC-specific content baked in.

---

## Scope Summary

| Category | Files | Hardcoded references |
|----------|-------|---------------------|
| Backend services (email templates, PDFs, MARC, meta tags, schema.org) | 77 | ~300+ "Bébé Memorial" / "Little Schitt Creek" |
| Frontend pages & components | 70 | ~200+ hardcoded library names, emails, phone numbers |
| Frontend Tailwind `lsc-*` CSS classes | 933 files | Thousands of `lsc-orange`, `lsc-dark`, etc. |
| Seed scripts | 16 | LSC-specific board members, staff, agents, city data |
| Tests | 14 | Hardcoded library names in assertions |
| Documentation (.md files) | 24 | Mixed L30/LSC identity |
| Config defaults | 3 files | `littleschitt.com`, `noreply@littleschitt.com`, `"LSC"` |
| Docker compose | 2 | LSC email/domain fallback defaults |

---

## Phase 1: Configuration & Backend Decoupling

### 1A. Extend `config.py` with tenant-configurable fields

`backend/app/core/config.py` already has `library_name` (line 195) and `library_id` (line 194) but they default to `""` and are unused. Add/update:

- `app_description: str` — for FastAPI description (currently hardcoded line 162 of main.py)
- `library_code: str` — for MARC fields (currently hardcoded as `"LSC"`)
- `library_full_name: str` — for formal name in PDFs, emails (currently "Bébé Memorial Public Library")
- `library_city: str` — for seed data, addresses
- `library_phone: str` — for error messages, contact info (currently hardcoded `(555) 867-5309`)
- `library_email: str` — for contact pages (currently `howdy@littleschitt.com`)
- `library_card_prefix: str` — for card validation (currently `LSCRL`)
- `library_domain: str` — for CORS, URL generation
- Ensure `from_email` default is generic (not `noreply@littleschitt.com`)
- Ensure `cors_origins` default doesn't include `littleschitt.com`
- Ensure `elasticsearch_index_prefix` default is `l30_` not `lsc_`

### 1B. Wire config into backend services (77 files)

Replace every hardcoded "Bébé Memorial Library", "Little Schitt Creek", "LSC" with config references. Key files:

- `main.py:162` — use `settings.app_description`
- `services/meta_tags_service.py` — use `settings.library_full_name`
- `services/schema_org_service.py` — use `settings.library_full_name`
- `services/catalog_marc_service.py:86-87` — use `settings.library_code` / `settings.library_full_name`
- `services/marc_service.py:69-70` — same
- `services/email_templates.py` — use `settings.library_full_name`
- `services/cash_drawer_pdf.py` — use `settings.library_full_name`
- `services/print_notice_pdf.py` — use `settings.library_full_name`
- `services/card_delivery_service.py` — use `settings.library_full_name`
- `core/email.py` — use `settings.from_email`
- `core/beta_welcome_email.py` — use config
- All scheduler jobs (`circulation_jobs.py`, `notification_jobs.py`, `patron_lifecycle_jobs.py`, `fine_jobs.py`, `hold_jobs.py`, `account_jobs.py`, `retention_jobs.py`) — use config for email content
- All API routes with hardcoded names (`health.py`, `reports.py`, `beta_invites.py`, etc.)
- Models with hardcoded defaults (`weeding.py`, `shelf_reading.py`, `purchase_request.py`, etc.)
- Schemas with hardcoded defaults (`strategic.py`, `meta_tags.py`)
- `middleware/pii_filter.py`, `core/pii_audit.py`, `core/pii_scope.py`

### 1C. Update `.env.example`

- Change all LSC-specific defaults to clearly-marked placeholders
- Add new config fields with example values
- Add a comment block: "# TENANT CONFIGURATION — Set these for your library"
- Remove duplicate `from_email` / `sendgrid_api_key` entries (lines 35-36 and 172-173)

### 1D. Update Docker compose files

- `docker-compose.yml:132` — change `FROM_EMAIL` fallback from `noreply@littleschitt.com` to empty or generic
- `docker-compose.prod.yml:129` — same for `howdy@littleschitt.com`
- `docker-compose.prod.yml:6` — update comment about domain proxying
- Remove any hardcoded domain references

---

## Phase 2: Frontend Decoupling

### 2A. Rename Tailwind `lsc-*` color tokens (933 files)

This is the largest mechanical change. Rename in `tailwind.config.js`:

- `lsc-cream` → `brand-cream`
- `lsc-dark` → `brand-dark`
- `lsc-brown` → `brand-surface`
- `lsc-orange` → `brand-accent`
- `lsc-orange-light` → `brand-accent-light`
- `lsc-white` → `brand-white`
- `lsc-border` → `brand-border`
- `lsc-foundation-green` → `brand-foundation`

Then find-and-replace across all 933 frontend files. This is a safe mechanical rename — no logic changes.

### 2B. Wire frontend pages to config/env (70 files)

Frontend pages hardcode "Bébé Memorial Library", "howdy@littleschitt.com", "(555) 867-5309", etc. These need to come from either:
- Environment variables via `import.meta.env.VITE_*`
- A runtime config endpoint (e.g., `/api/v1/config/public`)

Key files:
- `ContactPage.tsx` — hardcoded email, phone, address
- `DemoDashboardPage.tsx` — hardcoded email
- `AboutPage.tsx`, `AccessibilityPage.tsx` — library name
- `TermsOfServicePage.tsx`, `PrivacyPage.tsx` — legal entity name
- `CardApplicationPage.tsx` — card prefix format
- `Footer.tsx` — library name, contact info
- `InfoCard.tsx` — library references
- `AuthModals.tsx` — card format hints
- `ErrorBoundary.tsx` — fallback contact info
- `EssentialsHomePage.tsx` — library branding
- All board pages (`BoardMembersPage.tsx`, `BoardMeetingsPage.tsx`, etc.)
- `constants/brandMessages.ts` — "Welcome to Little Schitt Creek!" (line 420), phone number in error messages, card format `LSCRL` in validation (line 389)
- i18n translation files (`en.json`, `es.json`, `fr.json`, `de.json`, `ar.json`, `zh.json`, `ru.json`) — hardcoded library name in translations

### 2C. Update frontend env files

- `.env.lsc` — keep as LSC-specific deployment config
- `.env.l30` — keep as L30 dev/demo config
- Add `.env.example` for frontend with clear documentation of required tenant vars
- Add `VITE_LIBRARY_NAME`, `VITE_LIBRARY_EMAIL`, `VITE_LIBRARY_PHONE`, `VITE_LIBRARY_CARD_PREFIX`

---

## Phase 3: Seed Data & Tests

### 3A. Parameterize seed scripts (16 files)

- Move LSC-specific data (board members, strategic leadership, library agents) into a separate `seeds/tenants/lsc/` directory
- Make generic seed scripts read library name/city/code from env or CLI args
- `seed_all_empty.py:242` — use config for city name
- `seed_branches.py` — parameterize branch data
- `seed_board_members.py`, `seed_board_governance.py`, `seed_board_meetings.py` — move to LSC tenant dir
- `seed_lsc_features.py` — already LSC-specific, move to tenant dir

### 3B. Update test fixtures (14 files)

- Replace hardcoded "Bébé Memorial" in test assertions with config-driven values
- Update test factories/fixtures to use configurable library names

---

## Phase 4: Documentation

### 4A. Root README.md — Complete rewrite

- Title: "L30 — Open-Source Integrated Library System"
- Clearly state L30 is a platform; LSC is one deployment
- Fix clone URL (`l30` not `lsc`)
- Fix documentation map (currently points to non-existent files)
- Remove version date, keep version number from pyproject.toml

### 4B. CLAUDE.md

- Update header to "L30 — Library Management Platform"
- Remove "Little Schitt Creek" from description
- Keep LSC-specific deployment info in a clearly marked section

### 4C. DEVELOPER_SETUP.md

- Fix clone URL
- Remove hardcoded test passwords (reference .env.example)
- Resolve domain conflict (littleschitt.com vs librarians.cloud)
- Add "Tenant Configuration" section explaining what to set for a new library

### 4D. DEPLOYMENT.md

- Update container names (`lsc-*` → `l30-*`)
- Remove reference to non-existent `/root/CLAUDE_AGENT_README.md`
- Frame as generic L30 deployment

### 4E. ARCHITECTURE.md

- Add "Platform vs Tenant" section
- Update version
- Document the configuration-driven tenant model

### 4F. New: FORKING.md

Create a guide for forkers covering:
- What env vars to set for their library
- How to customize theme colors
- How to create tenant-specific seed data
- What to change in nginx config
- Checklist of things to configure before first deploy

### 4G. Existing doc files (24 .md files with LSC references)

- Update to use "L30" for platform references, "your library" for tenant references
- Key files: seed docs, test guides, deployment guides, backend architecture

---

## Phase 5: Cleanup

### 5A. Remove stale references

- `.claude/ralph-loop.local.md` — stale task file
- References to `/root/CLAUDE_AGENT_README.md`
- Old repo name `luminarynerds/lsc`

### 5B. Validate

- Grep for remaining hardcoded LSC references
- Ensure all env vars have documentation in `.env.example`
- Test that platform boots with zero LSC-specific config
- Run existing test suites

---

## Execution Order

The phases have dependencies:

1. **Phase 1A** first (config fields) — everything else depends on this
2. **Phase 1B** (backend wiring) and **Phase 2A** (Tailwind rename) can run in parallel
3. **Phase 2B** (frontend wiring) after 1A
4. **Phase 3** (seeds/tests) after 1A
5. **Phase 4** (docs) can run in parallel with everything after 1A
6. **Phase 5** (cleanup/validation) last

## Estimated Scope

- ~1,200 files touched (933 from Tailwind rename alone)
- Most changes are mechanical find-and-replace
- Config wiring in ~80 backend service files requires care (injecting settings dependency)
- Frontend env var wiring in ~70 files requires a pattern decision (env vars vs config endpoint)
