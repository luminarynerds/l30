# Little Schitt Creek (LSC) -- Technical Specifications

**Version:** 0.1.0
**Last Updated:** February 2026

---

## What Is It?

Little Schitt Creek (LSC) is a full-stack **Integrated Library System (ILS)** designed to run the complete operations of a modern public library. It covers patron services, staff workflows, cataloging, circulation, acquisitions, board governance, learning programs, accessibility compliance, and more -- all in a single web application.

If someone asked you to describe it in one sentence:

> A modern, open-source library management platform built with React and FastAPI that handles everything from checking out books to running board meetings.

---

## Architecture Overview

```
┌────────────────────────────────────┐
│       Frontend (React 18 + TS)     │
│       Vite 6 / Tailwind CSS 3.4   │
└──────────────┬─────────────────────┘
               │ HTTP/JSON
┌──────────────▼─────────────────────┐
│         Nginx Reverse Proxy        │
│        (TLS termination)           │
└──────────────┬─────────────────────┘
               │
┌──────────────▼─────────────────────┐
│     Backend API (FastAPI/Python)   │
│     SQLAlchemy 2.0 + Pydantic v2  │
└───────┬──────────────┬─────────────┘
        │              │
┌───────▼──────┐ ┌─────▼──────┐
│ PostgreSQL 16│ │  Redis 7   │
│  (pgvector)  │ │  (cache)   │
└──────────────┘ └────────────┘
```

---

## Frontend Stack

| Technology | Version | Purpose |
|---|---|---|
| React | 18.2 | UI framework |
| TypeScript | 5.3 | Type safety |
| Vite | 6.0 | Build tooling / dev server |
| Tailwind CSS | 3.4 | Utility-first styling |
| TanStack React Query | v5 | Server state / data fetching |
| React Router | v6 | Client-side routing (60+ routes) |
| Recharts | 3.6 | Charts and data visualization |
| Lucide React | 0.453 | Icon library |
| DOMPurify | 3.3 | XSS sanitization |
| date-fns | 3.0 | Date utilities |
| focus-trap-react | 10.3 | Accessible focus management |
| Sentry Browser SDK | 10.39 | Error tracking |

### Frontend Scale

- **176 pages** across patron, staff, and admin interfaces
- **215+ components** with consistent design patterns
- **40+ custom hooks** for shared logic
- **7 context providers** (Auth, i18n, Onboarding, Feature Flags, Accessibility, Preferences, Query Client)
- **Role-based access control** with 6 user roles

### Frontend Testing

| Tool | Purpose |
|---|---|
| Vitest | Unit / component tests |
| Playwright | End-to-end tests (50+ scenarios) |
| Testing Library | DOM assertions / user event simulation |
| jest-axe | Automated accessibility assertions |
| Storybook 8.6 | Component isolation / visual testing |
| Lighthouse CI | Performance audits |
| Linkinator | Broken link detection |
| axe-core | WCAG compliance scanning |

---

## Backend Stack

| Technology | Version | Purpose |
|---|---|---|
| Python | 3.11+ | Runtime |
| FastAPI | 0.109+ | Web framework / API |
| Uvicorn | 0.27+ | ASGI server |
| Gunicorn | 21+ | Process manager (production) |
| SQLAlchemy | 2.0 | ORM / database toolkit |
| Alembic | 1.13 | Database migrations |
| asyncpg | 0.29 | Async PostgreSQL driver |
| Pydantic | v2 | Data validation / serialization |
| Redis (py) | 5.0 | Cache / session client |
| APScheduler | 3.10 | Background job scheduling |
| slowapi | 0.1.9 | Rate limiting |
| PyJWT | 2.8 | JWT authentication tokens |
| passlib + bcrypt | -- | Password hashing |
| httpx | 0.26 | Async HTTP client |
| OpenTelemetry | 1.20+ | Distributed tracing (FastAPI, SQLAlchemy, Redis, httpx) |
| Sentry SDK | 1.40+ | Error monitoring |
| pymarc | 5.0 | MARC record processing |
| reportlab | 4.0 | PDF generation |
| openpyxl | 3.1 | Excel export |
| pgvector | 0.4 | Vector similarity search |
| paramiko | 3.4 | SFTP / SSH operations |
| Jinja2 | 3.1 | Email / report templating |

### Backend Scale

- **132 API route modules** under `/api/v1/`
- **108 service modules** (business logic layer)
- **74 SQLAlchemy data models**
- **58+ Alembic migrations**
- **5 middleware layers** (security headers, endpoint tracking, request logging, memory profiler, CORS)

### Backend Testing

| Tool | Purpose |
|---|---|
| pytest | Test runner |
| pytest-asyncio | Async test support |
| pytest-cov | Coverage reporting |
| Faker | Test data generation |

**Coverage thresholds:**
- Global: **85% minimum**
- Auth / Security / Privacy: **95% minimum**
- Financial / Payment workflows: **90% minimum**

---

## Database

| Attribute | Detail |
|---|---|
| Engine | PostgreSQL 16 |
| Extensions | pgvector (vector search), pg_stat_statements (query analysis) |
| Tables | 39+ |
| Models | 74 SQLAlchemy models |
| Migrations | 58+ (Alembic) |
| Connection Pooling | Yes (shared_buffers=512MB, max_connections=100) |
| Async Driver | asyncpg |
| Slow Query Logging | 500ms threshold |
| Autovacuum | Tuned (scale factor 0.05/0.02) |

### Key Data Domains

- **User Management** -- Users, Roles, Permissions
- **Catalog** -- CatalogItem, Edition, MARC fields, BIBFRAME linked data
- **Circulation** -- Checkout, Hold, Fine, ClaimsReturned, Renewal
- **Learning** -- Course, Lesson, Quiz, Certificate
- **Governance** -- BoardMeeting, BoardMotion, Committee
- **Acquisitions** -- PurchaseOrder, Vendor, MaterialCost
- **Compliance** -- CIPACompliance, StateCompliance, ContentFlag, AuditLog

---

## Caching & Sessions

| Attribute | Detail |
|---|---|
| Engine | Redis 7 |
| Use Cases | Session storage, rate limit tracking, query result caching, recommendation cache, temporary tokens |
| Cache Warming | Pre-populated on startup |

---

## Infrastructure & Deployment

### Containerization

- **Docker Compose** (v3.9 config)
- Multi-stage production builds (builder stage + slim runtime)
- Immutable images -- code baked in, only data volumes mounted
- Non-root container user (`appuser`)
- Health checks on all services
- Resource limits configured

### Services

| Service | Image / Stack | Ports |
|---|---|---|
| Database | pgvector/pgvector:pg16 | 5432 (internal), 5434 (localhost) |
| Cache | Redis 7 | 6379 (internal), 6381 (localhost) |
| Backend | Python 3.11 + FastAPI | 8000 |
| Frontend | React build served by Nginx | 80 |
| Reverse Proxy | Nginx | 80, 443 |

### Networking

- All services on a Docker bridge network (`lsc_network`)
- Nginx routes `/` to frontend, `/api/*` to backend
- TLS termination at the Nginx layer

### Monitoring

- **Sentry** for error tracking (frontend + backend)
- **OpenTelemetry** for distributed tracing
- **pg_stat_statements** for query performance
- Request logging middleware
- Memory profiler middleware
- Endpoint tracker middleware
- Prometheus metrics support

---

## External Integrations

| Integration | Purpose |
|---|---|
| SendGrid | Transactional email delivery |
| Sentry | Error tracking and alerting |
| Stripe | Payment processing (fines, fees) |
| Library of Congress | BIBFRAME / MARC linked data |
| Project Gutenberg | Free ebook catalog |
| Z39.50 | Inter-library search protocol |
| SIP2 | Self-checkout kiosk communication |
| RFID | Item tracking via WebSocket |
| Hoopla / Kanopy / OverDrive | Digital streaming services |

---

## Feature Domains (40+)

**Core Library Operations:**
Catalog search, circulation (checkout/checkin/holds/renewals), fine management, patron accounts, inter-library loan (ILL), acquisitions/purchasing, serials management, MARC cataloging

**Patron Services:**
Reading lists, reading programs, book challenges, learning courses, equipment reservations, room booking, home delivery, makerspace scheduling

**Staff & Admin:**
Staff dashboard, role-based permissions, analytics/reporting, content moderation, feature flags, essentials mode, panic alerts

**Governance & Compliance:**
Board meeting management, motions/voting, committee tracking, CIPA/COPPA/GDPR/CAN-SPAM compliance, law enforcement audit trails, annual reporting

**Discovery & Content:**
Federated search, indie ebook/audiobook discovery, linked data (BIBFRAME), cannabis strain catalog, intellectual freedom resources

---

## Compliance & Accessibility

| Standard | Status |
|---|---|
| WCAG 2.1 AA | Compliant (36/36 tests passing) |
| Keyboard Navigation | Full implementation |
| Screen Reader (ARIA) | Complete |
| Color Contrast | 4.5:1+ ratios |
| COPPA | Parental consent workflow |
| GDPR | Privacy controls |
| CIPA | Content filtering compliance |
| CAN-SPAM | Email footer + unsubscribe |
| Audit Logging | 100+ action types, immutable trails |

---

## User Roles

| Role | Access |
|---|---|
| Patron | Catalog, account, reading lists, programs, holds |
| Staff | Circulation desk, patron lookup, check-in/out |
| Librarian | Cataloging, acquisitions, collection management |
| Admin | User management, settings, compliance, reports |
| Director | Board governance, budgets, strategic analytics |
| System | API access, scheduled jobs, integrations |

---

## Code Statistics

| Metric | Value |
|---|---|
| Total Lines of Code | ~70,000+ |
| Backend Models | 18,712+ lines |
| API Route Modules | 132 |
| Service Modules | 108 |
| Frontend Pages | 176 |
| Frontend Components | 215+ |
| Custom Hooks | 40+ |
| E2E Test Scenarios | 50+ |
| Compliance Frameworks | 12+ |
| Database Migrations | 58+ |

---

## Development Workflow

### Local Setup (Docker)

```bash
git clone https://github.com/luminarynerds/lsc.git
cd lsc
cp .env.example .env.prod
docker compose up -d --build
```

### Local Setup (Without Docker)

```bash
# Backend
cd backend && pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend
cd frontend && npm install && npm run dev
```

### Key URLs (Local)

- Backend API docs: `http://localhost:8000/docs`
- Backend health: `http://localhost:8000/health`
- Frontend (Vite dev): `http://localhost:5173`
- Frontend (via proxy): `http://localhost:8080`
