# L30 — Little Schitt Creek Regional Library System: Comprehensive Project Report

## 1. What L30 Is

L30 is a free, open-source **Integrated Library System (ILS)** built for public libraries. The reference deployment serves the fictional "Little Schitt Creek Regional Library." The codebase was co-authored with Claude (Anthropic) as an AI pair programmer — the philosophy being: AI builds the foundation quickly, then experienced developers audit, refine, and harden it for real library adoption.

- **Version**: 0.1.0
- **Domain**: librarians.cloud
- **Repository**: github.com/luminarynerds/lsc
- **License**: Open-source

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend API | Python 3.11+ / FastAPI 0.109+ / Uvicorn |
| ORM | SQLAlchemy 2.0 (async) / asyncpg |
| Database | PostgreSQL 16 with pgvector extension |
| Vector Search | pgvector (semantic search via PostgreSQL, no separate vector DB) |
| Cache / Sessions | Redis |
| Frontend | React 18 / TypeScript / Vite / Tailwind CSS |
| Data Fetching | TanStack Query (React Query) / openapi-fetch |
| Routing | react-router-dom |
| Charts | Recharts |
| Icons | Lucide React |
| Observability | Sentry (@sentry/browser frontend, sentry-sdk backend) / OpenTelemetry |
| Auth | JWT (PyJWT) / bcrypt / TOTP 2FA (pyotp) |
| Containerization | Docker Compose (dev + prod) |
| Reverse Proxy | nginx (container) + nginx (host) |
| CI/CD | GitHub Actions (18 workflows) |
| Package Management | uv (Python) / npm (frontend) |
| i18n | 7 languages (English, Spanish, French, German, Russian, Arabic, Chinese) |

---

## 3. Architecture Overview

### 3.1 Service Topology (Production)

Five Docker containers:

```
                    ┌─────────────────┐
    Internet ───────│  Host nginx     │
    (librarians     │  :443 -> :8080  │
     .cloud)        └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  l30-nginx      │
                    │  :8080 -> :80   │
                    └───┬─────────┬───┘
                        │         │
               ┌────────▼──┐  ┌──▼────────┐
               │l30-backend │  │l30-frontend│
               │ FastAPI    │  │ Vite/nginx │
               │ :8000      │  │ :80        │
               └──┬──────┬──┘  └────────────┘
                  │      │
         ┌────────▼┐  ┌──▼───────┐
         │l30-data- │  │l30-redis │
         │base      │  │ :6379    │
         │PG16:5432 │  └──────────┘
         └──────────┘
```

- Host nginx handles TLS termination, proxies to container nginx on port 8080
- Container nginx routes `/api/*` to backend, everything else to frontend
- Database exposed on host port 5434 (avoids conflict with host PostgreSQL)

### 3.2 Monorepo Structure

```
l30/
├── backend/
│   └── app/
│       ├── api/v1/           # 246 route files + 5 subdirectories
│       │   ├── board/        # Board governance endpoints
│       │   ├── indie/        # Indie author platform endpoints
│       │   ├── legal/        # Legal/law enforcement endpoints
│       │   ├── staff/        # Staff operations endpoints
│       │   └── strategic/    # Strategic planning endpoints
│       ├── models/           # 183 SQLAlchemy model files
│       ├── services/         # 300 service files (business logic)
│       ├── schemas/          # Pydantic request/response validation
│       ├── core/             # Auth, config, middleware, security, caching
│       ├── seeds/            # Database seed scripts
│       ├── templates/        # Email/document templates (Jinja2)
│       ├── tests/            # 608 test files (pytest)
│       └── main.py           # FastAPI app entry point
├── frontend/
│   └── src/
│       ├── pages/            # 327 page component files
│       ├── components/       # 110+ component files + 35+ component directories
│       ├── features/         # 8 feature modules
│       ├── api/              # API client layer + generated types
│       │   └── generated/
│       │       └── schema.d.ts  # ~150K lines, auto-generated from OpenAPI
│       ├── hooks/            # 70+ custom React hooks
│       ├── contexts/         # 9 React context providers
│       ├── types/            # TypeScript type definitions
│       ├── i18n/             # Internationalization (7 languages)
│       ├── theme/            # Design tokens and theming
│       ├── App.tsx           # Root component with provider tree
│       └── main.tsx          # Vite entry point + Sentry init
├── docker-compose.prod.yml   # Production compose
├── docker-compose.yml        # Local development compose
├── nginx/                    # nginx configuration
├── scripts/                  # Deployment, backup, utility scripts
├── .github/workflows/        # 18 CI/CD workflows
└── docs/                     # Project documentation
```

---

## 4. Backend — Deep Dive

### 4.1 Authentication & Authorization

- **JWT-based**: Access tokens issued on login, passed via `Authorization` header
- **9 roles** (highest to lowest): SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL, STAFF, BOOKMOBILE, HOMEBOUND, PATRON, CHILD
- **Role enforcement**: Dependency injection (`require_admin()`, `require_staff()`, `check_staff_access()`) in route decorators
- **COPPA compliance**: Age threshold of 13, CHILD role for minors
- **Patron statuses**: ACTIVE, SUSPENDED (auto-liftable), BLOCKED (manual), DECEASED
- **2FA support**: TOTP via pyotp with QR code generation
- **Account security**: Dedicated endpoint module for security operations

### 4.2 Core Modules (`backend/app/core/`)

| Module | Purpose |
|--------|---------|
| `config.py` | pydantic-settings based configuration, all env vars |
| `security.py` | JWT creation/validation, password hashing |
| `database.py` | Async SQLAlchemy engine and session management |
| `cache.py` / `cache_strategies.py` / `dashboard_cache.py` | Redis caching strategies |
| `authorization.py` | Role and permission checks |
| `coppa.py` | COPPA compliance for minors |
| `totp.py` | Two-factor authentication |
| `rate_limit.py` | slowapi rate limiting (intentionally disabled for testing) |
| `email.py` / `email_safeguards.py` | Email service with safeguards |
| `sms.py` | SMS notification service |
| `encryption.py` | Data encryption utilities |
| `i18n.py` | Backend internationalization |
| `tracing.py` | OpenTelemetry instrumentation |
| `monitoring.py` | Sentry setup |
| `logging.py` | Structured logging setup |
| `pagination.py` | Standardized pagination |
| `scheduler.py` | Background job scheduling |
| `websocket.py` | WebSocket support |
| `input_validation.py` / `file_validation.py` | Input sanitization |
| `pii_audit.py` / `pii_scope.py` | PII protection and auditing |
| `error_codes.py` / `errors.py` / `exceptions.py` | Error handling |

### 4.3 Data Model (183 model files)

The data model is organized by domain:

**Core Library Operations:**
- `user.py` — Users with 9 roles, multi-branch support
- `branch.py` — Library branches
- `permission.py` — Granular permissions
- `catalog.py` — Catalog items (books, media, etc.)
- `circulation.py` — Checkouts, returns
- `fine.py` — Fine management
- `series_management.py` — Book series tracking

**Collections & Cataloging:**
- `comic_cataloging.py` — Comic book cataloging
- `manga_cataloging.py` — Manga-specific cataloging
- `bibframe.py` — BIBFRAME linked data
- `collection.py` / `collection_alert.py` — Collection management
- `weeding.py` — Collection weeding/deaccessioning
- `shelf_reading.py` — Shelf inventory

**Patron Services:**
- `event.py` / `event_registration.py` / `event_review.py` — Events & programs
- `book_club.py` — Book clubs and meetings
- `room.py` — Room reservations
- `computer.py` — Computer session management
- `household.py` — Family/household linking
- `card_application.py` — Library card applications
- `reading.py` / `reading_list.py` / `reading_status.py` — Reading tracking
- `favorite.py` — Patron favorites
- `patron_account.py` / `patron_activity.py` / `patron_boundaries.py` — Patron management
- `patron_communication.py` / `patron_segmentation.py` — CRM features
- `notification.py` / `notification_preference.py` — Notifications

**Digital Services:**
- `ebook_access_card.py` / `ebook_checkout_log.py` / `ebook_curation.py` — E-book management
- `overdrive.py` — OverDrive/Libby integration
- `digital_access.py` — Digital resource access
- `streaming.py` — Streaming content
- `gutenberg.py` / `standard_ebooks.py` / `manybooks.py` / `feedbooks.py` / `librivox.py` — Free content integrations

**Indie Author Platform:**
- `indie_author.py` — Local author profiles
- `indie_features.py` / `indie_analytics.py` — Platform features & analytics
- `indie_reading_list.py` — Curated lists

**Learning & Gamification:**
- `learning.py` / `learning_path.py` / `learning_platform_enhanced.py` — Learning management
- `gamification.py` — Achievements, badges, leaderboards
- `literacy_learner.py` / `literacy_tutor.py` / `literacy_matching.py` / `literacy_outcomes.py` — Adult literacy programs
- `book_challenge.py` — Reading challenges
- `storytime.py` — Children's storytime

**Staff Operations:**
- `staff_schedule_fairness.py` / `fair_scheduling.py` — Fair scheduling
- `pto.py` — Paid time off management
- `shift_swap.py` — Shift trading
- `cash_drawer.py` — Cash handling
- `end_of_day.py` / `end_of_shift.py` — Closing procedures
- `focus_time.py` — Focus/deep work time
- `staff_message_board.py` — Internal communication
- `staff_safety.py` / `panic_alert.py` / `threat_response.py` — Safety systems
- `attendance.py` — Attendance tracking
- `work_relationships.py` — Workplace wellness

**Makerspace & Technology:**
- `equipment.py` — Equipment management (3D printers, laser cutters)
- `makerspace.py` — Makerspace operations
- `tech_booking.py` — Tech equipment booking
- `rfid.py` — RFID integration
- `sip2.py` — SIP2 protocol (self-checkout)
- `print.py` / `print_notice.py` — Print management

**Governance & Compliance:**
- `cipa_compliance.py` — CIPA (Children's Internet Protection Act)
- `compliance_tracking.py` / `legal_compliance.py` — Legal compliance
- `dmca.py` — DMCA handling
- `privacy_ledger.py` — Patron privacy audit trail
- `law_enforcement_request.py` — Law enforcement data requests
- `public_records_request.py` — FOIA/public records
- `state_compliance.py` — State reporting requirements
- `board_audit_log.py` — Board governance auditing

**Strategic & Financial:**
- `strategic.py` — Strategic planning
- `annual_report.py` — Annual reports
- `acquisition.py` — Materials acquisition
- `marketing.py` — Marketing campaigns
- `usage_statistics.py` — Usage analytics

**Community & Outreach:**
- `community.py` — Community features
- `announcements.py` — Public announcements
- `volunteer.py` — Volunteer management
- `teen_volunteer.py` — Teen volunteer program
- `immigrant_services.py` — Immigrant/newcomer services
- `genealogy.py` / `genealogy_research.py` — Genealogy research
- `cannabis_strain.py` — Cannabis education information
- `home_delivery.py` — Homebound delivery service
- `outreach.py` — Outreach programs

**System & Infrastructure:**
- `embeddings.py` — pgvector embeddings for semantic search
- `audit_log.py` — System audit trail
- `monitoring.py` — System health monitoring
- `system_status.py` — Service status tracking
- `import_job.py` / `migration_job.py` — Data import/migration
- `signage.py` / `signage_advanced.py` — Digital signage
- `workflows.py` — Workflow automation
- `version_history.py` — Record versioning

### 4.4 API Surface (246 route files)

Routes organized as:
- **Top-level** (`api/v1/`): Core features — auth, catalog, circulation, events, users, rooms, etc.
- **Subdirectories** for complex domains:
  - `board/` — Board governance
  - `indie/` — Indie author platform
  - `legal/` — Legal/law enforcement
  - `staff/` — Staff operations
  - `strategic/` — Strategic planning
- **Registry pattern**: All routers registered in `api/v1/registry.py`
- **Feature guards**: Each major module can be toggled on/off via feature flags (e.g., `require_makerspace_enabled`)

Key API domains include:
- Authentication & accounts (auth, account_security, onboarding, patron_account)
- Circulation (circulation_unified_router, book_drop, interlibrary_loan)
- Catalog & search (catalog via registry, semantic_search, postgres_search, unified_search, site_search, z3950_cataloging)
- Events & programs (events, event_marketing, reading_programs, storytime)
- Digital lending (overdrive, ebook_access_cards, free_ebooks, gutenberg, standard_ebooks, librivox, manybooks, feedbooks, metislib_ebooks)
- Staff operations (staff via subdir, scheduler_admin, pto, shift_swap, cash_drawer, end_of_day, end_of_shift, focus_time)
- Emergency & safety (panic_alert, emergency_operations, emergency_routing, threat_response)
- AI features (ai_tools, ai_settings, faq_chatbot, library_agents, ollama_admin)
- Compliance (cipa_compliance, compliance, law_enforcement, state_compliance, unified_compliance_audit)
- Reporting (reports, unified_reports, financial_reports, annual_reports, report_exports, stats, usage_statistics)

### 4.5 Services Layer (300 service files)

Business logic separated from routes. Services handle complex operations like:
- Circulation workflows (checkout, return, hold placement, fine calculation)
- Notification dispatch (email, SMS, in-app)
- Search indexing and semantic search
- Scheduling algorithms
- Report generation
- External API integrations (OverDrive, Project Gutenberg, etc.)
- Background job processing

### 4.6 Testing

- **608 test files** using pytest
- Async test support
- Test utilities in `core/test_utils.py`

---

## 5. Frontend — Deep Dive

### 5.1 Application Shell (`App.tsx`)

The app uses a deeply nested provider tree:

```
QueryClientProvider (TanStack Query)
  └─ I18nProvider (internationalization)
      └─ AuthProvider (JWT auth state)
          └─ EssentialsModeProvider (simplified UI mode)
              └─ PanicAlertProvider (emergency alerts)
                  └─ OnboardingProvider (new user flows)
                      └─ OrganizationFeaturesProvider (feature flags)
                          └─ UnifiedAccessibilityProvider (a11y controls)
                              └─ PreferencesProvider (user prefs)
                                  └─ AdvancedSearchProvider (search state)
                                      └─ AppRoutes
```

TanStack Query configuration:
- 5 min stale time, 30 min garbage collection
- `offlineFirst` network mode (cached data served immediately)
- Auto-refetch on window focus and reconnect
- No retry on 401/403/404

### 5.2 Context Providers (9 contexts)

| Context | Purpose |
|---------|---------|
| `AuthContext` | JWT token management, login/logout, current user, role checks |
| `I18nContext` | Language switching, translation function |
| `EssentialsModeContext` | Toggle simplified UI for low-literacy or accessibility needs |
| `PanicAlertContext` | Discrete panic button system for staff safety |
| `OnboardingContext` | Guided onboarding flow for new users |
| `OrganizationFeaturesContext` | Feature flag checks from backend |
| `PreferencesContext` | User display/behavior preferences |
| `AdvancedSearchContext` | Search filters, facets, query state |
| `NeurodivergentSettingsContext` | Neurodivergent-friendly UX settings |
| `ComplianceContext` | Compliance state tracking |

### 5.3 Pages (327 page files)

Pages are organized by route/domain. Major page areas include:

- **Public pages**: Home, catalog browsing, event listings, branch finder, reading lists
- **Patron portal**: Account, checkouts, holds, fines, reading history, favorites, preferences
- **Staff dashboard**: Circulation desk, patron management, cataloging, reports
- **Admin**: User management, branch management, system settings, analytics
- **Events**: Calendar, registration, marketing, reviews
- **Digital**: E-book browsing, OverDrive, free e-book sources
- **Learning**: Learning paths, lessons, quizzes, certificates, gamification
- **Indie authors**: Author portal, submissions, catalog, analytics
- **Makerspace**: Equipment booking, scheduling
- **Board**: Governance, meetings, motions, committees
- **Strategic**: Goals, milestones, planning
- **Staff ops**: Scheduling, PTO, shift swaps, cash drawer, end-of-day
- **Emergency**: Panic alerts, threat response
- **Compliance**: CIPA, legal requests, privacy

### 5.4 Components (110+ standalone + 35+ directories)

**Layout & Navigation:**
- `Layout.tsx` — Main application shell with header, sidebar, footer
- `AppRoutes.tsx` — Route definitions
- `Breadcrumb.tsx` / `Breadcrumbs.tsx` — Navigation breadcrumbs
- `NavigationProgress.tsx` — Page transition progress bar
- `Footer.tsx` — Site footer
- `MobileMoreMenu.tsx` — Mobile navigation
- `NavDropdown.tsx` — Header dropdowns
- `ScrollToTop.tsx` — Scroll restoration
- `RouteAnnouncer.tsx` — Screen reader route announcements
- `StandardPageLayout.tsx` — Consistent page wrapper

**Authentication & Authorization:**
- `AuthModals.tsx` — Login/register modals
- `ProtectedRoute.tsx` / `RequireAuth.tsx` / `RequireRole.tsx` — Route guards
- `RequireFeature.tsx` / `RequireStreamingFeature.tsx` — Feature-gated content
- `SessionTimeoutWarning.tsx` — Inactivity warning

**Search:**
- `HeaderSearch.tsx` — Global search bar
- `CommandPalette/` — Ctrl+K command palette (directory with sub-components)

**UI Primitives:**
- `Modal.tsx` — Modal dialog
- `ConfirmDialog.tsx` — Confirmation prompts
- `LoadingSpinner.tsx` — Loading states
- `Skeleton.tsx` / `PageSkeleton.tsx` — Loading skeletons
- `PageTransition.tsx` — Animated page transitions
- `VirtualizedList.tsx` — Virtualized rendering for long lists
- `RichTextEditor.tsx` — Rich text editing
- `InfoCard.tsx` / `HomePageCard.tsx` — Card components
- `FormField.tsx` / `EnhancedFormField.tsx` — Form fields

**Accessibility & Inclusivity:**
- `AccessibilityQuickControls.tsx` — Quick a11y toggles
- `NeuroInclusiveControls.tsx` — Neurodivergent-friendly controls
- `KeyboardShortcutsHelpModal.tsx` — Keyboard shortcut reference
- `LanguageSwitcher.tsx` — Language selection

**Safety:**
- `DiscretePanicButton.tsx` — Hidden panic button for staff
- `HeaderSOSButton.tsx` — SOS in header
- `PanicAlertSystem.tsx` — Alert system
- `ThreatResponseCenter.tsx` — Threat management UI

**Events & Programs:**
- `EventCalendarView.tsx` / `EventAgendaView.tsx` — Calendar views
- `EventDetailModal.tsx` / `EventForm.tsx` / `EventFilters.tsx` — Event CRUD
- `EventAccessibilityControls.tsx` — Event-specific a11y
- `EventMarketingDashboard.tsx` — Marketing tools
- `ProgramCard.tsx` / `ProgramDetailModal.tsx` / `ProgramFilters.tsx` — Programs
- `PrintableCalendar.tsx` — Print-friendly calendar

**Component Subdirectories (35+):**
- `account/` — Account management components
- `acquisition/` — Materials acquisition
- `admin/` — Admin panel components
- `annual-reports/` — Annual report builder
- `board/` — Board governance
- `catalog/` — Catalog browsing/editing
- `charts/` — Data visualization
- `circulation/` — Circ desk components
- `delivery/` — Home delivery
- `events/` — Event components
- `indie/` — Indie author components
- `knowledge-base/` — Help/KB components
- `learning/` / `learning-paths/` — Learning platform
- `legal/` — Legal compliance
- `linked-data/` — BIBFRAME/linked data
- `marketing/` — Marketing tools
- `neurodivergent/` — Neurodivergent UX
- `onboarding/` — Onboarding flows
- `overdrive/` — OverDrive integration
- `print/` — Printing
- `pto/` — PTO management
- `rubrics/` — Assessment rubrics
- `settings/` — Settings panels
- `shift-swap/` — Shift trading
- `staff/` — Staff tools
- `tech-booking/` — Equipment booking
- `training/` — Training modules
- `ui/` — Shared UI primitives
- `walk-in/` — Walk-in room booking

### 5.5 Custom Hooks (70+)

Key hooks by category:

**Data & API:**
- `useFetchData` — Generic data fetching
- `useDashboardMetrics` / `useDashboardLayout` — Dashboard state
- `useDashboardWebSocket` — Real-time dashboard updates
- `useRealtimeQuery` — WebSocket-enhanced queries
- `useComplianceApi` — Compliance data
- `useAccountData` — Account information
- `useReviews` — Review data
- `useLibraryEvents` — Event queries
- `useLearningPath` — Learning path state

**UI & UX:**
- `useDebounce` / `useAdaptiveDebounce` — Input debouncing
- `useStickyHeader` — Sticky header behavior
- `useScrollReveal` — Scroll-triggered animations
- `useLazyLoad` — Lazy loading
- `usePageTitle` — Document title management
- `useBreadcrumbs` — Breadcrumb generation
- `useChartColors` — Theme-aware chart colors
- `useDyslexicDesign` — Dyslexia-friendly mode
- `useNeurodivergentUX` — Neurodivergent accommodations
- `useThemeToggle` — Dark/light mode
- `useHapticFeedback` — Mobile haptics

**Forms & Actions:**
- `useAutoSave` / `useAutoSaveIndieDraft` / `usePatronAutoSave` / `useSystemAutoSave` — Auto-save
- `useConfirmedAction` / `useDestructiveAction` — Action confirmation
- `useFormModal` — Modal form state
- `useUndoManager` / `useUndoableAction` / `useRegretRecovery` — Undo system

**Navigation & Keyboard:**
- `useNavigation` — Programmatic navigation
- `useKeyboardShortcuts` / `usePatronKeyboardShortcuts` — Keyboard shortcuts
- `useKeyboardNavigation` — Arrow key navigation
- `useFocusTrap` — Focus trapping for modals

**Offline & Performance:**
- `useOfflineMode` / `useOfflineCheckout` — Offline support
- `usePrefetch` — Data prefetching
- `useWebVitals` — Core Web Vitals monitoring
- `useServiceWorker` — Service worker registration

**Domain-Specific:**
- `useBookmarks` / `useFavoriteActions` — Bookmarks/favorites
- `useReadingStatus` — Reading progress
- `useRecentPatrons` / `useRecentSearches` — Recent items
- `useFocusTimer` — Focus/pomodoro timer
- `usePrintQueue` / `usePrinterPreferences` — Print management
- `useInventoryScanner` — Barcode/RFID scanning
- `useShelfStatusMap` — Shelf status visualization
- `usePanicAlertShortcut` / `usePanicAlertServiceWorker` — Safety
- `useEventPersonalization` — Personalized event recommendations
- `useGlossaryTerms` — Glossary tooltip system
- `useNotificationPreferences` — Notification settings
- `useSecurity` — Security utilities
- `useReceiving` — Materials receiving

### 5.6 Feature Modules (`features/`)

| Module | Purpose |
|--------|---------|
| `accessibility/` | Unified accessibility provider and controls |
| `account/` | Account management features |
| `computers/` | Computer reservation/session management |
| `equipment/` | Equipment booking and management |
| `federated-search/` | Cross-catalog federated search |
| `patron/` | Patron-facing features |
| `printing/` | Print job management |
| `rooms/` | Room reservation system |

### 5.7 API Layer

- **openapi-fetch**: Type-safe API client generated from backend OpenAPI schema
- **schema.d.ts**: ~150,000 lines auto-generated TypeScript types (not hand-written)
- Type generation ensures frontend/backend contract stays in sync

### 5.8 Internationalization

7 languages supported:
- English (`en.json`)
- Spanish (`es.json`)
- French (`fr.json`)
- German (`de.json`)
- Russian (`ru.json`)
- Arabic (`ar.json`)
- Chinese (`zh.json`)

Configured in `i18n/config.ts`, provided via `I18nContext`, with a `LanguageSwitcher` component.

### 5.9 Styling

- **Tailwind CSS** for utility-first styling
- Theme system with design tokens
- Some inline styles (known tech debt)
- Neurodivergent-friendly and dyslexia-friendly design modes
- Dark/light mode toggle

---

## 6. CI/CD (18 GitHub Actions Workflows)

| Workflow | Purpose |
|----------|---------|
| `ci.yml` | Main CI pipeline |
| `backend-tests.yml` | pytest suite |
| `frontend-build.yml` | Vite build verification |
| `lint.yml` | Code linting |
| `security-scan.yml` | Security vulnerability scanning |
| `secrets-scan.yml` | Detect committed secrets |
| `deploy-production.yml` | Production deployment |
| `build-images.yml` | Docker image builds |
| `api-contract-tests.yml` | API schema contract validation |
| `api-coverage.yml` | API endpoint coverage |
| `accessibility.yml` | Accessibility checks |
| `journey-smoke-tests.yml` | End-to-end user journey tests |
| `mutation-testing.yml` | Mutation testing |
| `perf-benchmarks.yml` | Performance benchmarks |
| `public-pages-tests.yml` | Public page rendering |
| `test-405-errors.yml` | Method-not-allowed validation |
| `claude-code-review.yml` | AI-assisted code review |
| `claude.yml` | Claude integration |

---

## 7. Key Design Decisions

1. **Async throughout**: SQLAlchemy async with `selectinload()` for relationship loading. No lazy loading in async context.
2. **pgvector for semantic search**: Uses PostgreSQL's vector extension rather than a separate vector database.
3. **Monorepo**: Backend and frontend in one repo for coordinated deploys.
4. **Generated types**: Frontend TypeScript types generated from backend OpenAPI schema — not manually maintained.
5. **Seed-first development**: Rich seed data so the app looks lived-in from first run.
6. **Feature guards**: Major modules togglable via feature flags without code changes.
7. **Offline-first frontend**: TanStack Query configured for `offlineFirst` network mode with extended cache times.
8. **OpenTelemetry**: Full observability stack (traces for FastAPI, SQLAlchemy, Redis, httpx) with OTLP exporter.
9. **Rate limiting**: slowapi integrated but intentionally disabled during testing phase.

---

## 8. Deployment

- **Server**: SSH to stacks server, deployed at `/opt/l30`
- **Deploy command**: `docker compose -f docker-compose.prod.yml up -d --build`
- **Domain**: librarians.cloud
- **Quick start**: Clone repo → `cp .env.example .env.prod` → `docker compose up -d --build`

---

## 9. Conventions & Standards

### Code Style
- **Error handling**: Sentry for error tracking (not `console.error`/`console.warn` in frontend)
- **Logging**: Python lazy formatting (`logger.info("msg %s", val)` not f-strings)
- **Toast notifications**: `react-hot-toast` (not sonner)
- **Commits**: Conventional commits (`feat:`, `fix:`, `refactor:`, `test:`)

### Testing
- **Backend**: pytest (608 test files)
- **Frontend unit**: vitest
- **Frontend e2e**: Playwright
- **CI**: Mutation testing, journey smoke tests, accessibility checks, API contract tests

### Protected Files
- `.env*`, `*.db`, `migrations/*` — do not modify
- `rate_limit.py` — do not modify without explicit permission
- No secrets in code

---

## 10. Current State & Known Tech Debt

**Intentional:**
- Rate limiting disabled for testing

**Delegated to another team:**
- API client consolidation
- API directory reorganization
- Pokemon exception handling

**Backlog (no urgency):**
- Break up god components (>500 lines)
- Replace `:any` types with proper TypeScript types
- Reduce inline styles in favor of Tailwind utilities

---

## 11. Scale Summary

| Metric | Count |
|--------|-------|
| Backend route files | 246 |
| SQLAlchemy model files | 183 |
| Service files | 300 |
| Backend test files | 608 |
| Frontend page files | 327 |
| Frontend components | 110+ files + 35+ directories |
| Custom React hooks | 70+ |
| React context providers | 9 |
| Feature modules | 8 |
| CI/CD workflows | 18 |
| Supported languages | 7 |
| User roles | 9 |
| Docker containers (prod) | 5 |
