# LSC (Little Schitt Creek Library System) - Codebase Analysis

## Executive Summary

**LSC** is a production-ready, full-stack Integrated Library System (ILS) designed to manage comprehensive library operations. It serves patrons, library staff, and organizational leadership with tools for patron management, book circulation, learning programs, board governance, financial tracking, and advanced features like indie ebook management, homebound services, and accessibility compliance.

**Status:** Production Ready  
**Last Updated:** February 3, 2026  
**Repository:** github.com/luminarynerds/lsc  

---

## 1. Overall Project Structure

### Root Directory Organization

```
/opt/lsc/
├── backend/                 # Python FastAPI backend
├── frontend/                # React/TypeScript frontend
├── nginx/                   # Reverse proxy configuration
├── docs/                    # Comprehensive documentation
├── scripts/                 # Deployment and utility scripts
├── monitoring/              # Prometheus, alerting configs
├── cron/                    # Scheduled job definitions
├── public/                  # Static assets (icons, images)
├── docker-compose.yml       # Development environment
├── docker-compose.prod.yml  # Production environment
├── docker-compose.dev.yml   # Extended dev environment
└── package.json            # Root project metadata
```

### Backend Structure (/opt/lsc/backend)

```
backend/
├── app/
│   ├── main.py              # FastAPI application entry point
│   ├── api/v1/              # 132 API endpoint modules
│   ├── models/              # 74 SQLAlchemy database models
│   ├── services/            # 108 business logic services
│   ├── schemas/             # Pydantic validation schemas
│   ├── core/                # Configuration, logging, database
│   ├── middleware/          # Request/response middleware
│   ├── clients/             # External API clients
│   ├── utils/               # Utility functions
│   └── tests/               # Integration test suites
├── alembic/                 # Database migrations (58+)
├── tests/                   # Unit and integration tests
├── pyproject.toml           # Python dependencies
└── Dockerfile*              # Container definitions
```

### Frontend Structure (/opt/lsc/frontend)

```
frontend/
├── src/
│   ├── main.tsx             # React entry point
│   ├── App.tsx              # Root component with providers
│   ├── components/          # 215+ reusable components
│   ├── pages/               # 176 page components
│   ├── services/            # API client services
│   ├── hooks/               # Custom React hooks
│   ├── contexts/            # React context providers
│   ├── features/            # Feature-specific logic
│   ├── lib/                 # Utility libraries
│   ├── i18n/                # Internationalization
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # Helper functions
│   ├── data/                # Static data
│   └── __tests__/           # Test files
├── public/                  # Static assets
├── e2e/                     # End-to-end tests
├── vite.config.ts           # Build configuration
├── package.json             # Dependencies
└── Dockerfile*              # Container definitions
```

---

## 2. Technology Stack

### Backend Architecture

#### Core Framework & Web Server
- **Framework:** FastAPI 0.109.0+
- **ASGI Server:** Uvicorn with Gunicorn for production
- **Python Version:** 3.11+

#### Database Layer
- **Primary Database:** PostgreSQL 16 with pgvector extension
- **ORM:** SQLAlchemy 2.0.25+ with async support
- **Driver:** asyncpg (async), psycopg2 (sync)
- **Migrations:** Alembic 1.13.1+
- **Data Models:** 74 models covering:
  - Patron management (users, accounts, preferences)
  - Book catalog (items, editions, MARC records)
  - Circulation (checkouts, holds, renewals, returns)
  - Acquisitions (vendors, purchase orders)
  - Learning (courses, lessons, quizzes, certificates)
  - Board governance (meetings, motions, voting)
  - Staff operations (dashboards, fines, reports)
  - Compliance (CIPA, state compliance, content flagging)
  - Advanced features (indie authors, book challenges, cannabis strains, homebound services)

#### Caching & Session Management
- **Cache Store:** Redis 7 (Alpine)
- **Purpose:** Session storage, query result caching, rate limit tracking
- **Configuration:** Connection pooling, optional SSL/TLS

#### Authentication & Security
- **JWT Tokens:** python-jose with cryptography
- **Refresh Tokens:** Sliding window refresh mechanism
- **Password Hashing:** bcrypt 4.0.1
- **Encryption:** cryptography 43.0.1+ (Fernet for PII encryption)
- **Rate Limiting:** slowapi for endpoint protection

#### Validation & Serialization
- **Data Validation:** Pydantic v2 with email validation
- **Serialization:** JSON response models with custom encoders

#### Background Jobs & Scheduling
- **Job Scheduler:** APScheduler 3.10.0+
- **Scheduled Tasks:** Overdue fine calculation, hold expiry, cache warming, maintenance jobs

#### Integration & External Services
- **Email Service:** SendGrid integration (environment-based)
- **Error Tracking:** Sentry SDK 1.40.0+
- **File Transfer:** Paramiko for SFTP operations
- **Async File Operations:** aiofiles

#### API Documentation
- **Interactive Docs:** Swagger UI at `/docs`
- **Alternative Docs:** ReDoc at `/redoc`
- **OpenAPI 3.0** schema generation

#### Logging & Monitoring
- **Logging:** Python JSON logger with structured output
- **Request Tracking:** X-Request-ID propagation
- **Custom Middleware:** Request/response logging, memory profiling, security headers

### Frontend Architecture

#### Core Framework
- **Framework:** React 18.2.0
- **Language:** TypeScript 5.3.3
- **Build Tool:** Vite 7.3.1
- **Bundling:** Rollup with code splitting (vendor chunks)

#### Routing & Navigation
- **Router:** React Router v6.21.3
- **Dynamic Routes:** 176 page components
- **Nested Routing:** Layout components with outlet structure

#### State Management & Data Fetching
- **Query Management:** TanStack React Query v5.17.19
- **Server State:** Automatic caching, invalidation, refetching
- **Cache Strategy:** 5 minute stale time, 15 minute garbage collection

#### Styling & UI
- **CSS Framework:** Tailwind CSS 3.4.1 with custom plugins
- **Icons:** Lucide React 0.453.0
- **Charts:** Recharts 3.6.0
- **Notifications:** Sonner (toast notifications), react-hot-toast
- **Modals & Dialogs:** Custom focus-trap implementations

#### Accessibility & Compliance
- **Standards:** WCAG 2.1 AA compliant
- **Testing:** Jest-axe, @axe-core/react for accessibility audits
- **Components:** Custom accessible form, modal, and dialog components
- **Keyboard Navigation:** Full keyboard support with focus management

#### Internationalization (i18n)
- **Language Support:** Multiple languages configured
- **Translation System:** Context-based i18n provider
- **Locale Files:** Translation JSON files

#### Testing Infrastructure
- **Unit/Component Tests:** Vitest 4.0.18
- **Component Testing Library:** @testing-library/react 16.3.1
- **E2E Testing:** Playwright 1.58.0
- **Visual Regression:** Image SSIM comparison
- **Code Coverage:** Vitest coverage reporting
- **Lighthouse CI:** @lhci/cli for performance monitoring
- **Link Validation:** Linkinator for broken link detection

#### Code Quality
- **Linting:** ESLint 9.0.0 with React plugins
- **Type Checking:** TypeScript strict mode
- **Format Checking:** Tailwind CSS merge warnings

### Infrastructure & DevOps

#### Containerization
- **Container Runtime:** Docker 20.10+
- **Orchestration:** Docker Compose 1.29+
- **Multi-Stage Builds:** Production optimized Dockerfiles

#### Reverse Proxy & Web Server
- **Reverse Proxy:** Nginx (Alpine-based)
- **TLS/HTTPS:** Let's Encrypt certificates
- **Static File Serving:** Optimized with caching headers
- **Load Balancing:** Request routing to backend/frontend

#### CI/CD Pipeline
- **Platform:** GitHub Actions
- **Automated Tests:**
  - Backend: pytest with coverage (70%+ required)
  - Frontend: Vitest, Playwright
  - Code style checks
  - Type checking
  - Security scans
  - Accessibility audits

#### Monitoring & Logging
- **Monitoring Tools:** Prometheus, ELK stack configuration
- **Health Checks:** Custom endpoints for database, cache, service health
- **Metrics:** Connection pool status, query latency, endpoint tracking

#### Service Architecture
- **Database:** PostgreSQL 16 with pgvector
- **Cache:** Redis 7
- **Backend API:** FastAPI on port 8000
- **Frontend:** React dev server/production build on port 80
- **Reverse Proxy:** Nginx on ports 80, 443

---

## 3. Main Features & Functionality

### For Patrons (End Users)
1. **Account Management**
   - User registration and profile management
   - Reading history tracking
   - Saved favorites and reading lists
   - Account preferences and notification settings

2. **Catalog Search**
   - Advanced search with filters (type, author, subject, year)
   - Boolean search operators (AND, OR, NOT)
   - Fuzzy matching and ISBN lookup
   - Browse by category, featured items

3. **Borrowing Services**
   - Check out books and materials
   - Place holds (with expiry management)
   - Renew items
   - Return tracking
   - Fine status viewing

4. **Learning & Development**
   - Enroll in courses and learning paths
   - Complete interactive lessons and quizzes
   - Earn certificates on course completion
   - Gamification with points and badges
   - Reading programs participation

5. **Social Features**
   - Book reviews and ratings
   - Reading list sharing
   - Social media integration (Open Graph, Twitter Cards)
   - Community discussions

6. **Accessibility**
   - Screen reader optimization
   - Keyboard navigation throughout
   - High contrast modes
   - Multiple language support

### For Staff
1. **Staff Dashboard**
   - System health overview
   - Key metrics and analytics
   - Circulation statistics
   - Quick action items

2. **Circulation Management**
   - Batch check-in/check-out
   - Claims returned handling
   - Lost/damaged item management
   - Fine and fee tracking
   - Book drop box management

3. **Patron Account Management**
   - View and edit patron accounts
   - Manage holds and checkouts
   - Process patron communication
   - Patron segmentation and outreach

4. **Catalog Management**
   - Add/edit catalog items
   - MARC record management
   - Duplicate detection (ISBN, title/author matching)
   - Item status tracking
   - Batch import/export

5. **Inventory Management**
   - Physical inventory tracking
   - Equipment management
   - Material cost tracking
   - Lost/damaged tracking
   - Call number organization

6. **Reporting & Analytics**
   - Circulation reports
   - Financial reports
   - Branch performance
   - Custom analytics dashboards

7. **Special Services**
   - Homebound services (volunteer management, deliveries)
   - Outreach program tracking
   - Room and equipment booking
   - Staff picks and recommendations

### For Leadership/Administrators
1. **Board Governance**
   - Meeting scheduling and management
   - Minute recording and publication
   - Motion voting and tracking
   - Public comment handling
   - Committee management

2. **Financial Management**
   - Fine and fee management
   - Payment tracking
   - Financial reports
   - Budget monitoring
   - Vendor management

3. **Acquisition & Collection Building**
   - Vendor management
   - Purchase orders
   - Selection lists
   - External acquisitions
   - Material cost tracking

4. **User & Access Management**
   - Admin user management
   - Role-based access control
   - Permission configuration
   - Audit logging of staff access

5. **Compliance & Legal**
   - COPPA (Children's Online Privacy) compliance
   - GDPR data management
   - CIPA (Children's Internet Protection Act)
   - State-specific compliance configuration
   - Public records (FOIA) handling
   - Content moderation and flagging
   - Book challenge tracking and responses

6. **Organization Configuration**
   - Feature toggles per organization
   - Branding and customization
   - Email template management
   - API key management

### Advanced/Specialized Features

1. **Digital Collections**
   - Indie author ebook management
   - Indie book discovery and lending
   - Project Gutenberg integration
   - Streaming service integration (Hoopla, Kanopy, OverDrive)
   - Indie author reviews and ratings

2. **Discovery & Cataloging**
   - Federated search across multiple sources
   - Z39.50 protocol integration for library discovery
   - Library of Congress (LOC) BIBFRAME integration
   - Linked Data (SPARQL) support
   - LCSH (Library of Congress Subject Headings)

3. **Technology & Special Formats**
   - SIP2 self-checkout kiosk integration
   - RFID reader/tag management
   - Equipment tracking and booking

4. **Community & Collections**
   - Cannabis strain/seed library (21+ age verification)
   - Book challenges and intellectual freedom resources
   - Legal resources database
   - Community resource directory
   - Curated reading lists

5. **Analytics & AI**
   - Book recommendations
   - Reading minute tracking
   - Cohort analysis
   - Strategic planning data
   - AI-assisted catalog management
   - Content flag detection

6. **Communication & Outreach**
   - Patron segmentation and targeting
   - Bulk patron communication
   - Email campaign management
   - Announcement distribution
   - Social sharing integration

---

## 4. Key Files & Entry Points

### Backend Entry Points

#### Application Startup
- **Main App:** `/opt/lsc/backend/app/main.py` (526 lines)
  - FastAPI application initialization
  - Middleware stack configuration (CORS, security headers, logging, rate limiting)
  - 60+ router registrations
  - Exception handlers for consistent error responses
  - Startup/shutdown hooks for scheduler, SIP2, RFID
  - Health check endpoints

#### Core Configuration
- **Settings:** `/opt/lsc/backend/app/core/config.py`
  - Environment-based configuration
  - Default values and validation
  - Feature flags (scheduler, cache warming, memory profiling)

- **Database:** `/opt/lsc/backend/app/core/database.py`
  - AsyncEngine and AsyncSession factory
  - Connection pool configuration
  - Transaction handling

- **Logging:** `/opt/lsc/backend/app/core/logging.py`
  - Structured JSON logging
  - Sentry integration

#### API Routers (132 modules)
- **Auth:** `auth.py` - JWT token management, login, registration, password reset
- **Catalog:** `catalog.py` - Book search, filtering, detail retrieval, duplicate detection
- **Circulation:** `circulation.py` - Checkouts, holds, renewals, returns, claims
- **Learning:** `learning.py` - Courses, lessons, enrollment
- **Staff Modules:**
  - `staff.py` - Staff account management
  - `staff_dashboard.py` - Metrics and overview
  - `staff_circulation.py` - Batch operations, claims
  - `staff_fines.py` - Fine management
  - `staff_catalog.py` - Catalog administration
  - `staff_patrons_account.py` - Patron management
- **Advanced Modules:**
  - `board.py`, `board_committees.py`, `board_motions.py` - Board governance
  - `acquisition.py`, `acquisition_vendors.py`, `acquisition_po.py` - Purchasing
  - `indie_*.py` (8 modules) - Indie author and ebook management
  - `homebound_*.py` (4 modules) - Homebound services
  - `learning_*.py` (4 modules) - Advanced learning features
  - `sip2.py` - Self-checkout terminal integration
  - `rfid.py` - RFID tag management
  - `streaming.py` - Streaming service integration
  - `linked_data.py`, `sparql.py` - Semantic web features
  - `cannabis_strains.py` - Specialty collection

#### Services Layer (108 modules)
**Key Services:**
- `catalog_search_service.py` - Advanced search with SQL injection protection
- `circulation_service.py` - Checkout/hold/return logic
- `fine_service.py` - Fine calculation and payment
- `user_service.py` - Patron account operations
- `auth_service.py` - JWT token and permission management
- `email_service.py` - SendGrid integration
- `analytics_service.py` - Reporting and metrics
- `scheduler_service.py` - Background job orchestration
- `sip2/server.py` - Self-checkout protocol handler
- `rfid_websocket.py` - Real-time RFID reader management

#### Data Models (74 modules)
**Core Models:**
- `user.py` - User accounts, roles, permissions
- `catalog.py` - Books, editions, item types, status
- `circulation.py` - Checkouts, holds, fines
- `reading_list.py` - User-created reading lists
- `learning.py` - Courses, lessons, certificates
- `board.py` - Meeting, motions, voting
- `acquisition.py` - Vendors, purchase orders
- `homebound.py` - Volunteer, delivery, application management
- `indie_*.py` - Indie author, ebook, review data
- `cipa_compliance.py` - Children's internet protection
- `book_challenge.py` - Censorship challenge tracking
- `cannabis_strain.py` - Specialty collection items

#### Database Migrations
- **Location:** `/opt/lsc/backend/alembic/versions/`
- **Count:** 58+ migration files
- **Notable Migrations:**
  - `001_initial_schema.py` (112KB) - Complete schema
  - `002_add_pgvector.py` - Vector search support
  - `003_add_marc_fields.py` - Library cataloging standards
  - `020_add_indie_tables.py` - Indie author support
  - `045_add_book_challenges.py` - Intellectual freedom tracking

### Frontend Entry Points

#### Application Bootstrap
- **Main Entry:** `/opt/lsc/frontend/src/main.tsx` (17 lines)
  - React 18 DOM rendering
  - Root element mounting

- **Root Component:** `/opt/lsc/frontend/src/App.tsx` (40 lines)
  - Provider stack setup:
    - QueryClientProvider (TanStack React Query)
    - I18nProvider (internationalization)
    - AuthProvider (JWT + user session)
    - OnboardingProvider (new user guidance)
    - OrganizationFeaturesProvider (feature flags)
    - AccessibilityProvider (WCAG compliance)
    - PreferencesProvider (user preferences)
  - Central state management hub

#### Routing
- **Routes Component:** `/opt/lsc/frontend/src/components/AppRoutes.tsx` (37KB)
  - 60+ route definitions
  - Protected routes (staff, admin, patron)
  - Public pages (landing, about, search)
  - Lazy loading with suspense boundaries
  - Role-based access control

#### Core Components (215+ components)
**Foundation Components:**
- `FormField.tsx`, `EnhancedFormField.tsx` - Form input wrappers
- `ConfirmDialog.tsx` - Confirmation modals
- `ErrorBoundary.tsx` - Error catching
- `Footer.tsx` - Site footer with links
- `BranchFinder.tsx` - Location selection

**Feature Components:**
- Event system: `EventForm.tsx`, `EventCalendarView.tsx`, `EventDetailModal.tsx`
- Search: Multiple search component variants
- Catalog: Book display, filtering, details
- Circulation: Checkout, holds, returns UI
- Learning: Course cards, lesson displays
- Staff: Dashboard panels, analytics
- Admin: User management, configuration

#### Context Providers
- `AuthContext.tsx` - JWT tokens, user identity, permissions
- `PreferencesContext.tsx` - User UI preferences
- `OrganizationFeaturesContext.tsx` - Feature flags
- `OnboardingContext.tsx` - First-time user flow
- `I18nContext.tsx` - Translation system

#### Page Components (176 pages)
**Page Categories:**
- Patron: Home, Catalog, Account, Reading Lists, My Loans
- Staff: Dashboard, Circulation, Catalog, Patrons, Reports
- Admin: Users, Settings, Compliance, Financial
- Public: About, Terms, Privacy, Help
- Specialized: Events, Learning, Board, Acquisitions, Indie Books

#### Services (API Clients)
- `authService.ts` - Login, logout, token refresh
- `catalogService.ts` - Book search and retrieval
- `circulationService.ts` - Checkout, hold, renewal operations
- `patternService.ts` - API pattern utilities
- Additional domain-specific services

#### Custom Hooks
- `useAuth()` - Authentication and user context
- `useFetch()` - Data fetching with error handling
- `useLocalStorage()` - Persistent client storage
- `usePageTitle()` - Dynamic page title management
- Many feature-specific hooks

#### Types & Constants
- `types/` directory with TypeScript interfaces
- `constants/` with application-wide constants
- Enum definitions for statuses, roles, item types

#### Build Configuration
- **Vite Config:** `/opt/lsc/frontend/vite.config.ts` (39 lines)
  - React plugin integration
  - Path aliases (@/ = src/)
  - Dev server proxy to backend
  - Production build optimization
  - Vendor code splitting

---

## 5. Architecture Patterns & Design

### Backend Architectural Patterns

#### 1. Layered Architecture
```
HTTP Request
    ↓
Routes (api/v1/*.py)
    ↓
Services (business logic)
    ↓
Models (database)
    ↓
Database (PostgreSQL)
```

#### 2. Facade Service Pattern
High-level services expose simplified interfaces for complex operations. Example:
- `CirculationService` orchestrates checkout logic across multiple models
- `CatalogSearchService` abstracts complex SQL queries

#### 3. Repository Pattern
Data access abstraction through SQLAlchemy ORM models with custom methods

#### 4. Dependency Injection
- FastAPI dependencies for database sessions
- Service instantiation in route handlers
- Configuration injection via environment

#### 5. Middleware Chain
- SecurityHeadersMiddleware (HTTPS headers)
- EndpointTrackerMiddleware (metrics)
- RequestLoggingMiddleware (audit trail)
- MemoryProfilerMiddleware (diagnostics)
- CORSMiddleware (cross-origin requests)

### Frontend Architectural Patterns

#### 1. Provider Pattern (Context API)
Multiple nested context providers for:
- Authentication state
- User preferences
- Feature flags
- I18n configuration
- Accessibility settings

#### 2. Component Composition
- Page components (container-level)
- Feature components (domain logic)
- UI components (presentational)
- Hooks for shared logic

#### 3. Server State Management
TanStack React Query handles:
- API data caching
- Automatic refetching
- Stale-while-revalidate strategy
- Automatic garbage collection

#### 4. Routing Strategy
React Router v6 with:
- Dynamic route loading
- Route guards for permissions
- Layout-based routing
- Nested routes for complex UIs

---

## 6. Key Features Deep Dive

### Advanced Search Implementation
- **Location:** `/opt/lsc/backend/app/services/catalog_search_service.py`
- **Capabilities:**
  - Multi-field search (title, author, subject, ISBN)
  - Boolean operators (AND, OR, NOT)
  - Fuzzy matching for typo tolerance
  - Type and status filtering
  - Year range filtering
  - SQL injection protection via escaping
  - ISBN normalization (remove hyphens)

### Circulation Workflow
- **Checkout:** Validation of patron status, material availability, fine limits
- **Holds:** Queue management, hold expiry (typically 14 days)
- **Renewals:** Limit checking, conflict detection with holds
- **Returns:** Item status updates, fine calculation
- **Claims Returned:** Patron dispute handling, item recovery

### Fine Calculation Engine
- **Location:** `/opt/lsc/backend/app/services/fine_service.py`
- **Features:**
  - Configurable daily rate
  - Configurable maximum fine cap
- **Automation:** Scheduler runs daily to calculate new fines

### Authentication & Authorization
- **JWT Tokens:** Encoded user ID, roles, permissions
- **Refresh Tokens:** Sliding window mechanism
- **Role-Based Access Control (RBAC):** Patron, Staff, Admin roles
- **Permission Model:** Granular per-resource permissions

### Accessibility Compliance
- **Standard:** WCAG 2.1 AA
- **Measures:**
  - Semantic HTML with proper aria-labels
  - Keyboard navigation throughout
  - Color contrast validation
  - Screen reader testing (jest-axe, axe-core)
  - Focus management in modals
  - Reduced motion support
  - Automated accessibility audits in CI/CD

---

## 7. Database Schema Overview

### Core Tables
- **users** - User accounts with roles
- **catalog_items** - Book records with MARC fields
- **checkouts** - Borrowing transactions
- **holds** - Reservation queue
- **fines** - Overdue fees
- **courses, lessons, quizzes** - Learning content
- **board_meetings, board_motions** - Governance
- **vendors, purchase_orders** - Acquisition

### Extended Tables
- **indie_authors, indie_ebooks** - Self-published content
- **homebound_volunteers, homebound_deliveries** - Service delivery
- **book_challenges** - Censorship tracking
- **cannabis_strains** - Specialty collection
- **streaming_titles** - Third-party content

### Special Features
- **pgvector** extension for AI recommendations
- **MARC fields** for librarian cataloging
- **BIBFRAME** linked data support
- **JSON fields** for flexible metadata

---

## 8. Development Workflow

### Local Development
```bash
# Backend
cd backend
pip install -e ".[dev]"
pytest tests/ -v --cov=app
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Using Docker
docker-compose up -d
# Access at http://localhost:80
```

### Testing
- **Backend:** pytest with 70%+ coverage requirement
- **Frontend:** Vitest for unit/component tests
- **E2E:** Playwright for user workflows
- **Accessibility:** Jest-axe for WCAG compliance
- **Performance:** Lighthouse CI
- **Link Validation:** Linkinator

### Code Quality
- **Linting:** ESLint (frontend), pylint (backend)
- **Type Checking:** TypeScript (frontend), mypy (backend)
- **Format:** Black, isort (backend)
- **Pre-commit:** Husky hooks for quality gates

---

## 9. Deployment & Operations

### Docker Containers
- **postgresql:pgvector** - Primary database
- **redis:7-alpine** - Cache and session store
- **backend** - FastAPI application
- **frontend** - React build + Nginx
- **nginx** - Reverse proxy and TLS termination

### Health Checks
- `/health` - Basic service health
- `/api/v1/health` - API availability
- `/api/v1/health/db` - Database connection and latency

### Environment Configuration
**Production Essentials:**
- DATABASE_URL (PostgreSQL connection string)
- REDIS_URL (Redis connection)
- SECRET_KEY (app secret)
- JWT_SECRET (token signing)
- SENDGRID_API_KEY (email)
- SENTRY_DSN (error tracking)

### Monitoring
- Sentry integration for exception tracking
- Structured JSON logging for ELK
- Prometheus metrics export
- Custom health endpoints
- Memory usage profiling (opt-in)
- Endpoint tracking (opt-in)

---

## 10. Security Posture

### Authentication
- JWT tokens with configurable expiry
- Bcrypt password hashing (cost factor 10)
- Rate limiting on login endpoints
- Failed login attempt tracking (max 5)
- Token refresh mechanism

### Encryption
- TLS/HTTPS for all connections
- PII encryption (Fernet) for sensitive fields
- Database SSL requirement (production)
- JWT token encryption

### Access Control
- Role-based permissions (Patron, Staff, Admin, Director)
- Resource-level authorization checks
- Audit logging of staff actions
- Permission configuration UI for admins

### Data Protection
- COPPA compliance (children)
- GDPR support (data deletion, export)
- CIPA compliance (schools)
- PII field encryption
- Secure password reset flow
- Rate limiting on sensitive endpoints

### Code Security
- SQL injection prevention (SQLAlchemy parameterization)
- XSS prevention (Pydantic validation, React escaping)
- CSRF protection (CORS validation)
- Security headers (Content-Security-Policy, X-Frame-Options)
- Dependency vulnerability scanning in CI/CD

---

## 11. Notable Implementation Details

### SIP2 Self-Checkout Protocol
- **Location:** `/opt/lsc/backend/app/services/sip2/server.py`
- **Purpose:** Kiosk self-checkout system integration
- **Features:** Transaction handling, pin validation, item scanning

### RFID Management
- **Location:** `/opt/lsc/backend/app/services/rfid_websocket.py`
- **Features:** Real-time tag reading, session management, cleanup

### Linked Data Integration
- **Location:** `/opt/lsc/backend/app/api/v1/linked_data.py`
- **Standards:** BIBFRAME, RDF, SPARQL
- **Purpose:** Semantic web interoperability

### Federated Search
- **Location:** `/opt/lsc/frontend/src/features/federated-search/`
- **Features:** Multi-source search aggregation
- **Sources:** Local catalog, external APIs, indie discovery

### Scheduler Jobs
- **Location:** `/opt/lsc/backend/app/services/scheduler_service.py`
- **Jobs:** Overdue fine calculation, hold expiry, cache warming, maintenance

### Cache Warming
- **Location:** `/opt/lsc/backend/app/services/cache_warming_service.py`
- **Purpose:** Reduces cold-start latency
- **Strategy:** Pre-populate Redis on startup

---

## Summary

LSC is a comprehensive, production-ready library management system with:

- **70,000+ lines of code** split between backend (Python/FastAPI) and frontend (React/TypeScript)
- **Sophisticated backend** with 132 API endpoints, 108 services, 74 data models
- **Rich frontend** with 176 pages, 215+ components, full accessibility compliance
- **Advanced features** including indie author management, board governance, homebound services
- **Production infrastructure** with Docker, Nginx, PostgreSQL, Redis
- **Enterprise-grade security** with authentication, encryption, audit logging
- **Comprehensive testing** with unit, integration, E2E, and accessibility tests
- **Accessibility-first** design meeting WCAG 2.1 AA standards
- **Scalable architecture** with async database operations, caching, rate limiting

The system serves multiple user types (patrons, staff, administrators) with role-based features and comprehensive compliance with regulations (COPPA, GDPR, CIPA).
