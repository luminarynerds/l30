<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Code Audit Report

**Date:** 2026-03-15
**Codebase:** github.com/luminarynerds/l30 (deployed at littleschitt.com)
**Scope:** Architecture, security, code quality, frontend/DX

---

## Executive Summary

The L30 codebase is a functional, AI-co-authored ILS with genuinely strong foundations in some areas (TypeScript strict mode, accessibility, error boundaries, property-based testing) and real problems in others (security gaps, exception handling patterns, god files). The architecture is at its sustainability ceiling as a monolith but has clean seams for future decomposition. The biggest risks are security-related and should be addressed before real patron traffic.

---

## CRITICAL FINDINGS

### S-1: SQL injection in super_admin.py
**Severity: CRITICAL** | `backend/app/api/admin/super_admin.py:420-422, 531-538`

The `get_table_structure`, `get_table_data`, and `export_table_data` endpoints use f-string interpolation for table names and search conditions passed to `text()`. The `/database/query` endpoint at line 706 uses keyword blocklist filtering that doesn't cover comments, `/**/`, or case variations. Gated behind `require_super_admin` but super-admin SQL injection is still exfiltration risk.

**Fix:** Use `sqlalchemy.sql.quoted_name` or whitelist lookup against `information_schema`. Never f-strings for SQL identifiers.

### S-2: Debug endpoint registered in production with no auth
**Severity: CRITICAL** | `backend/app/core/fastapi_app.py:686-688`, `backend/app/api/debug.py`

`/debug/status` has no `Depends(get_current_user)`. Registered inside the `circulation` module guard which is enabled by default. Any unauthenticated request can hit it.

**Fix:** Add `Depends(require_super_admin)` or wrap in `if settings.ENVIRONMENT != "production"`.

---

## HIGH PRIORITY

### S-3: Rate limiting disabled system-wide
Auth endpoints (`/login`, `/token/refresh`) have no brute-force protection. The middleware and config exist but are turned off. This is the #1 thing to re-enable before real users.

### S-4: API docs publicly accessible
`/docs` and `/redoc` expose the complete API surface. Set `API_DOCS_PROTECTED=true` in production .env.

### S-5: TRUSTED_HOSTS defaults to `"*"`
Host header attacks not mitigated. Set `TRUSTED_HOSTS=littleschitt.com,librarians.cloud,localhost` in .env.

### S-6: DEV_AUTH_BYPASS relies on ENVIRONMENT string match only
**Manually verify:** `ssh stacks "grep -E 'DEV_AUTH_BYPASS|ENVIRONMENT' /opt/l30/.env"`. Must confirm `DEV_AUTH_BYPASS=False` and `ENVIRONMENT=production`.

### A-1: Async session violations (MissingGreenlet)
`staff_lost_damaged/utils.py:193` triggers lazy loads outside async context. Active production crash. Add `lazy="raise"` to all ORM relationships to surface other violations.

### A-2: Datetime timezone inconsistency
Mix of `datetime.utcnow()` (naive) and `datetime.now(timezone.utc)` (aware) causes comparison failures. Standardize to timezone-aware throughout.

### A-3: Pydantic nullable boolean mismatch in rooms
`is_recurring` and `is_staff_override` are `bool` in schema but nullable in DB. Crashes serialization.

### Q-1: Error-masking exception pattern in shift_swap.py
22 endpoints wrap everything in `except Exception as e: raise HTTPException(400, str(e))`. Database errors, type errors, and programming bugs all become 400 Bad Request, invisible to monitoring. This pattern likely exists in other files too.

### F-1: Stack traces shown to all users in production
`ErrorBoundary.tsx:115` has `const showDetails = true` hardcoded. Should check admin role.

---

## MEDIUM PRIORITY

### Security
- **S-7:** `rotate_api_key` in `security.py:233` overwrites new hash before storing old hash. Audit trail silently wrong. Swap lines 231 and 233.
- **S-8:** Summer reading registration allows patron_id spoofing via incomplete staff role check (`registrations.py:57-62`). Missing `circ_staff`, `reference_staff`, etc.
- **S-9:** COPPA compliance gap. CHILD patron type exists but no automated age enforcement on program registration, no visible parental consent flow.
- **S-10:** Refresh token defaults to 30 days via `REFRESH_TOKEN_EXPIRE_MINUTES=43200` while .env.example says 7 days via a different variable name. Verify which is set in production.
- **S-11:** `/metrics` endpoint has no authentication. Exposes operational data.

### Architecture
- **A-4:** Manual model registration in `models/__init__.py` (1,442 lines). The `KnownDevice` missing table incident will recur. Switch to auto-discovery with `pkgutil.iter_modules`.
- **A-5:** `operations_audit` router registered twice in registry.py. Duplicate route registration.
- **A-6:** API field renaming without versioning. Frontend patched with `?.` and `?? 0` fallbacks instead of contract enforcement.

### Code Quality
- **Q-2:** 17 inline Pydantic schemas in `privacy.py` (lines 81-260). All route files should use `schemas/` modules.
- **Q-3:** `privacy.py:export_complete_data` is a single 297-line function of manual dict construction. Extract to service with model serializers.
- **Q-4:** 23 `501 Not Implemented` stub endpoints across backend. Dead code.
- **Q-5:** `Button.tsx` and `button.tsx` coexist in `components/ui/`. Case collision risk on macOS.

### Frontend/DX
- **F-2:** No Docker HMR for frontend. Frontend builds to static in Docker. Devs must run `npm run dev` outside Docker for hot reload. Undocumented.
- **F-3:** 4 competing API client patterns. Migration to `openapi-fetch` incomplete. 100+ service files still on deprecated client. (Known delegated work.)
- **F-4:** i18n scaffolded but ~5% content coverage. 1,458 files use `t()` but only 28 common keys exist. Do not treat as "multilingual done."
- **F-5:** `docker-compose.yml` duplicates all env vars across backend, celery-worker, celery-beat (80 lines x3). Extract to YAML anchor or env_file.
- **F-6:** Ollama in default compose reserves 2-8GB RAM. Will OOM on modest dev machines.

---

## LOW PRIORITY / TECH DEBT

### Code Quality
- **Q-6:** God files need decomposition. Top offenders: `privacy.py` (2,368), `circulation.py` (2,040), `catalog.py` (2,006). Split by subdomain.
- **Q-7:** 1,023 broad `except Exception` clauses. Most are Pattern A (email failures, acceptable but should use specific types). Priority is Pattern B (error masking as 400s).
- **Q-8:** 266 inline `style={{}}` in frontend. Prefer Tailwind.
- **Q-9:** Generic CRUD boilerplate repeated across route files. A helper would eliminate hundreds of lines.

### Frontend
- **F-7:** Heavy deps that should be dynamically imported: `video.js` (700KB+), `exceljs`, `jspdf`, `framer-motion`, `canvas-confetti`
- **F-8:** `axios` still in package.json despite migration away. Remove when consolidation completes.
- **F-9:** Two barcode scanning libraries (`html5-qrcode` + `@ericblade/quagga2`). Pick one.
- **F-10:** ESLint v8 (EOL) and `@typescript-eslint` v6 (behind current). Update.
- **F-11:** PWA service worker disabled but `vite-plugin-pwa` and `workbox-window` still in deps.
- **F-12:** `/login` and `/signin` are duplicate routes to same component.

---

## WHAT LOOKS GOOD

These are areas where the codebase is genuinely strong:

- **TypeScript strictness:** `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. Only 2 `@ts-ignore` (both in tests). 104 `as any` mostly justified (browser APIs).
- **Accessibility:** 15+ a11y settings (dyslexia font, reduce motion, high contrast, bionic reading, etc.), dedicated `AccessibleCatalog` route, `axe-core` in test pipeline, Playwright a11y tests. This is real, not cosmetic.
- **Error boundaries:** 48 files with error boundary coverage. Global boundary is Sentry-integrated with retry. Per-domain boundaries for catalog, login, portal, patron management, mobile nav.
- **Testing foundations:** Property-based auth tests with Hypothesis. Frontend tests using `jest-axe` for a11y assertions. Circulation integration tests at 1,011 lines with realistic fixtures.
- **Auth core:** bcrypt 12 rounds, timing-safe dummy verification for missing users, CSRF double-submit with HMAC, `SECRET_KEY` required (no default), startup exit if bypass enabled in production.
- **Patron data protection:** Field-level encryption (`EncryptedString`) for PII. Patron endpoints scoped to `current_patron.id` preventing IDOR.
- **React Query config:** Tuned for library domain (30s stale, no retry, no refetch on focus). `react-virtual` for large lists.
- **Lazy loading:** Every single route uses `React.lazy` + `Suspense`. Prefetch on mount for top 5 routes.
- **WebSocket integration:** Clean WS + React Query cache invalidation pattern.
- **Feature guards:** Database-backed feature flags with `require_X_enabled` dependencies on router registration.
- **Registry pattern:** Functional grouping in `registry.py` with clean seams for future service extraction. Documented route ordering for FastAPI gotchas.

---

## RECOMMENDED ACTION ORDER

### Before real users (do now)
1. Verify `DEV_AUTH_BYPASS=False` and `ENVIRONMENT=production` in live .env
2. Re-enable rate limiting on auth endpoints
3. Add auth to debug endpoint or gate behind environment check
4. Set `API_DOCS_PROTECTED=true`
5. Set `TRUSTED_HOSTS` to actual domains
6. Fix `showDetails = true` in ErrorBoundary.tsx

### First sprint
7. Fix SQL injection in super_admin.py
8. Fix async session violations (add `lazy="raise"` to relationships)
9. Fix shift_swap.py error-masking pattern (audit other files for same)
10. Fix `rotate_api_key` hash ordering bug
11. Fix datetime timezone inconsistency
12. Fix rooms nullable boolean mismatch
13. Delete Button.tsx/button.tsx collision

### Second sprint
14. Switch to auto-discovery model registration
15. Split circulation.py into checkouts/holds/fines/shelf
16. Extract inline Pydantic schemas to schemas/ modules
17. Delete 23 stub endpoints
18. Add age validation to program registration (COPPA)
19. Fix refresh token expiry mismatch

### Ongoing
20. Complete API client consolidation (delegated)
21. Complete exception handling cleanup (delegated)
22. Decompose god files using catalog page pattern as reference
23. Dynamic imports for heavy deps (video.js, exceljs, etc.)
24. Complete i18n content coverage or remove scaffolding

---

## ARCHITECTURE DECOMPOSITION PATH

The registry.py functional groups map to future services. Recommended extraction order:
1. **Indie platform** (most self-contained, has own analytics namespace)
2. **Learning/gamification**
3. **Board/compliance**
4. Core (auth, catalog, circulation, users) should stay monolithic.

Add PostgreSQL schema namespacing now (`SET search_path` per domain). Costs nothing, makes future separation trivial.
