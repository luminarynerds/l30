<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Architecture

## What L30 Is

L30 is a free, open-source integrated library system (ILS) built for public libraries. The reference deployment serves "L30 Library." The codebase was co-authored with Claude (Anthropic) as an AI pair programmer.

## Philosophy

AI built the foundation. Human review and refinement is the next phase. That is why you are here.

The goal was to build a complete, realistic ILS quickly, then bring in experienced developers to audit, refine, and harden it. This is not a demo or proof-of-concept. It is intended for real library adoption. Your job is to tell us what is production-ready, what needs work, and what to prioritize.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend API | Python 3.11+ / FastAPI 0.109+ / Uvicorn |
| ORM | SQLAlchemy 2.0 (async) / asyncpg |
| Database | PostgreSQL 16 with pgvector extension |
| Cache / Sessions | Redis |
| Frontend | React 18 / TypeScript / Vite / Tailwind CSS |
| Data Fetching | TanStack Query (React Query) / openapi-fetch |
| Routing | react-router-dom |
| Charts | Recharts |
| Icons | Lucide React |
| Observability | Sentry (frontend @sentry/browser, backend sentry-sdk) / OpenTelemetry |
| Auth | JWT (PyJWT) / bcrypt / TOTP (pyotp) |
| Containerization | Docker Compose |
| Reverse Proxy | nginx (container) + nginx (host) |
| CI/CD | GitHub Actions (18 workflows) |
| Package Management | uv (Python) / npm (frontend) |

## Directory Map

```
/opt/l30/
├── backend/
│   └── app/
│       ├── api/v1/          # 173 route files, 5 subdirectories
│       │   ├── board/       # Board governance endpoints
│       │   ├── indie/       # Indie author platform endpoints
│       │   ├── legal/       # Legal/law enforcement endpoints
│       │   ├── staff/       # Staff operations endpoints
│       │   └── strategic/   # Strategic planning endpoints
│       ├── models/          # 147 SQLAlchemy models
│       ├── services/        # Business logic (16 service directories)
│       ├── schemas/         # Pydantic request/response validation
│       ├── core/            # Auth, config, middleware, security
│       ├── seeds/           # Database seed scripts
│       ├── templates/       # Email/document templates (Jinja2)
│       ├── tests/           # 608 test files (pytest)
│       └── main.py          # FastAPI app entry point
├── frontend/
│   └── src/
│       ├── pages/           # 20 page directories (route-based)
│       ├── components/      # 40+ component directories
│       ├── features/        # 10 feature modules
│       ├── api/             # API client layer + generated types
│       │   └── generated/
│       │       └── schema.d.ts  # 150K lines, auto-generated from OpenAPI
│       ├── hooks/           # Custom React hooks
│       ├── contexts/        # React context providers
│       ├── types/           # TypeScript type definitions
│       ├── i18n/            # Internationalization
│       ├── theme/           # Design tokens and theming
│       ├── App.tsx          # Root component
│       └── main.tsx         # Vite entry point + Sentry init
├── docker-compose.prod.yml  # Production compose (pinned names)
├── docker-compose.yml       # Local development compose
├── nginx/
│   └── nginx.prod.conf      # Container nginx config
├── scripts/                 # Deployment, backup, utility scripts
├── .github/workflows/       # 18 CI/CD workflows
├── docs/                    # Project documentation
└── .env.example             # Environment variable template
```

## Service Topology

Five Docker containers in production:

```
                    ┌─────────────────┐
    Internet ───────│  Host nginx     │
    (l30   │  :443 -> :8080  │
     .com)          └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  l30-nginx      │
                    │  :8080 -> :80   │
                    └───┬─────────┬───┘
                        │         │
               ┌────────▼──┐  ┌──▼────────┐
               │ l30-backend│  │l30-frontend│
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

Host nginx handles TLS termination and proxies to container nginx on port 8080. Container nginx routes /api/* to the backend and everything else to the frontend.

Database is exposed on host port 5434 (not 5432) for direct access without conflicting with any host PostgreSQL.

## Data Model

147 SQLAlchemy models organized by domain:

| Domain | Key Models | Description |
|--------|-----------|-------------|
| Core | User, Branch, Permission | Users with 9 roles, multi-branch support |
| Circulation | Checkout, Hold, Fine | Check in/out, holds queue, fine management |
| Catalog | CatalogItem, Series, Comic | Books, audiobooks, comics, manga |
| Events | Event, EventRegistration, EventReview | Programs, registration, feedback |
| Community | BookClub, BookClubMeeting, Announcement | Clubs, meetings, public announcements |
| Rooms | Room, RoomReservation | Study rooms, meeting rooms, makerspace |
| Learning | LearningPath, Achievement, UserStats | Courses, gamification, progress tracking |
| Indie Authors | IndieAuthor, IndieEbook | Local author self-publishing platform |
| Makerspace | Equipment, Booking | 3D printers, laser cutters, reservations |
| Cannabis Ed | CannabisStrain | Educational cannabis information |
| Genealogy | GenealogyInquiry, GenealogyResearch | Family history research support |
| Operations | StaffSchedule, PTO, ShiftSwap, CashDrawer | Staff scheduling, time off, cash handling |
| Emergency | EmergencyAlert, PanicAlert, ThreatResponse | Safety and emergency protocols |
| Digital | EbookAccessCard, OverdriveIntegration | Digital lending, Overdrive, Libby |
| Compliance | CIPACompliance, PrivacyLedger, DMCA | Legal compliance, patron privacy |

## API Surface

173 route files providing RESTful endpoints. Routes are organized as:
- Top-level files in api/v1/ for core features (auth, catalog, circulation, events)
- Subdirectories for complex domains (board/, indie/, legal/, staff/, strategic/)
- Registry pattern: all routers registered in api/v1/registry.py

## Authentication and Authorization

- JWT-based: Access tokens issued on login, passed via Authorization header
- 9 roles (highest to lowest privilege): SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL, STAFF, BOOKMOBILE, HOMEBOUND, PATRON, CHILD
- Role enforcement: Dependency injection (require_admin(), require_staff(), check_staff_access()) in route decorators
- COPPA compliance: Age threshold of 13, CHILD role for minors
- Patron statuses: ACTIVE, SUSPENDED (auto-liftable), BLOCKED (manual), DECEASED
- 2FA support: TOTP via pyotp with QR code generation

## Frontend Architecture

- Routing: react-router-dom with page-based organization
- Data fetching: TanStack Query for server state, openapi-fetch for type-safe API calls
- Type generation: OpenAPI schema generates schema.d.ts (150K lines, not hand-written)
- State management: React context providers for auth, theme, i18n
- Styling: Tailwind CSS with some inline styles (known issue)
- Error tracking: Sentry initialized in main.tsx
- i18n: Internationalization support built in

## CI/CD

18 GitHub Actions workflows in .github/workflows/:

| Workflow | Purpose |
|----------|---------|
| ci.yml | Main CI pipeline |
| backend-tests.yml | pytest suite |
| frontend-build.yml | Vite build verification |
| lint.yml | Code linting |
| security-scan.yml | Security vulnerability scanning |
| secrets-scan.yml | Detect committed secrets |
| deploy-production.yml | Production deployment |
| build-images.yml | Docker image builds |
| api-contract-tests.yml | API schema contract validation |
| api-coverage.yml | API endpoint coverage |
| accessibility.yml | a11y checks |
| journey-smoke-tests.yml | End-to-end user journey tests |
| mutation-testing.yml | Mutation testing |
| perf-benchmarks.yml | Performance benchmarks |
| public-pages-tests.yml | Public page rendering |
| test-405-errors.yml | Method-not-allowed validation |
| claude-code-review.yml | AI-assisted code review |
| claude.yml | Claude integration |

## Key Design Decisions

- Async throughout: SQLAlchemy async with selectinload() for relationship loading. No lazy loading in async context.
- pgvector: Semantic search via PostgreSQL vector extension rather than a separate vector DB.
- Monorepo: Backend and frontend in one repo for coordinated deploys.
- Generated types: Frontend TypeScript types generated from backend OpenAPI schema, not manually maintained.
- Seed-first development: Rich seed data so the app looks lived-in from first run.
- Rate limiting: slowapi integrated but intentionally disabled during current testing phase.
- OpenTelemetry: Full observability stack (traces for FastAPI, SQLAlchemy, Redis, httpx) with OTLP exporter.
