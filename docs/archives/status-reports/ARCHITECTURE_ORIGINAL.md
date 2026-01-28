# LSC Library - Architecture Documentation

## Table of Contents
- [System Overview](#system-overview)
- [Technology Stack](#technology-stack)
- [Architecture Diagram](#architecture-diagram)
- [Backend Architecture](#backend-architecture)
- [Frontend Architecture](#frontend-architecture)
- [Database Schema](#database-schema)
- [API Design](#api-design)
- [Authentication Flow](#authentication-flow)
- [Deployment Architecture](#deployment-architecture)
- [Design Decisions](#design-decisions)
- [Scalability](#scalability)

---

## System Overview

LSC Library is a full-stack Integrated Library System (ILS) that manages circulation, acquisitions, learning, and governance for libraries.

**Core Functions:**
- Patron account management
- Catalog search and discovery
- Checkout and hold management
- Fine calculation and payment
- Staff dashboard and reporting
- Learning path management
- Board governance tools
- Strategic planning

**User Types:**
- Patrons: Library users (checkout items, manage holds)
- Staff: Library employees (process circulation, manage inventory)
- Administrators: System managers (configuration, user management)

---

## Technology Stack

### Backend
- **Framework:** FastAPI 0.109+ (async Python)
- **Database:** PostgreSQL 16 with pgvector
- **ORM:** SQLAlchemy 2.0+ (async)
- **Authentication:** JWT with python-jose
- **Password Hashing:** bcrypt
- **Validation:** Pydantic v2
- **Caching:** Redis 7
- **Rate Limiting:** slowapi
- **Server:** Uvicorn (ASGI)

### Frontend
- **Framework:** React 18.2
- **Build Tool:** Vite 7.3
- **Routing:** React Router v6
- **State Management:** Context API + TanStack Query
- **UI Components:** Custom + Tailwind CSS 3.4
- **HTTP Client:** Fetch API + custom wrapper
- **Testing:** Vitest + React Testing Library

### Infrastructure
- **Containerization:** Docker + Docker Compose
- **Reverse Proxy:** Nginx (Alpine)
- **Web Server:** Uvicorn (Production)
- **CI/CD:** GitHub Actions
- **Monitoring:** Sentry + stdout logging

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      Internet / Browser                      │
└────────────────────────┬──────────────────────────────────────┘
                         │ HTTPS
                         ▼
        ┌────────────────────────────────────┐
        │      Nginx Reverse Proxy            │
        │   - SSL/TLS Termination            │
        │   - Static File Serving            │
        │   - Request Routing                │
        └────┬──────────────────────┬────────┘
             │                      │
      ┌──────▼──────┐    ┌──────────▼──────┐
      │  Frontend    │    │  Backend API    │
      │  (React SPA) │    │  (FastAPI)      │
      │  Port 80     │    │  Port 8000      │
      └──────┬──────┘    └──────┬──────────┘
             │                  │
             │    ┌─────────────┼─────────────┐
             │    │             │             │
             │    ▼             ▼             ▼
             │  ┌──────────┐  ┌────────┐  ┌────────┐
             │  │PostgreSQL│  │ Redis  │  │ Files  │
             │  │ Database │  │ Cache  │  │Storage │
             │  │Pgvector  │  │        │  │        │
             │  └──────────┘  └────────┘  └────────┘
             │
             └─ (Can be served from same server)

All services in isolated Docker containers on private network.
Public internet access: Only Nginx (ports 80, 443)
```

---

## Backend Architecture

### Project Structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI app entry point
│   ├── api/
│   │   └── v1/                 # API v1 routes (22 modules)
│   │       ├── auth.py         # Authentication (8 endpoints)
│   │       ├── catalog.py      # Search & discovery (6 endpoints)
│   │       ├── circulation.py  # Checkouts & holds (10 endpoints)
│   │       ├── staff.py        # Staff operations (25 endpoints)
│   │       ├── reports.py      # Analytics (17 endpoints)
│   │       ├── acquisition.py  # Purchasing (20 endpoints)
│   │       └── ...13 more modules
│   ├── models/                 # SQLAlchemy ORM models (39 total)
│   │   ├── user.py             # User, UserRole
│   │   ├── circulation.py      # Checkout, Hold, CheckoutStatus
│   │   ├── fine.py             # Fine, FineStatus, FineType
│   │   ├── catalog.py          # CatalogItem, ItemStatus
│   │   └── ...more models
│   ├── schemas/                # Pydantic request/response models
│   │   ├── user.py
│   │   ├── circulation.py
│   │   └── ...more schemas
│   ├── services/               # Business logic layer
│   │   ├── analytics_service.py
│   │   ├── po_pdf.py           # PDF generation
│   │   ├── google_books_fetcher.py
│   │   └── ...more services
│   ├── core/                   # Cross-cutting concerns
│   │   ├── config.py           # Settings, environment variables
│   │   ├── database.py         # Database connection & session
│   │   ├── security.py         # Password hashing, JWT tokens
│   │   ├── rate_limit.py       # Rate limiting configuration
│   │   └── email.py            # Email sending
│   └── templates/              # Email templates
│
├── tests/                      # Test suite
│   ├── conftest.py             # Pytest fixtures & configuration
│   ├── unit/                   # Unit tests
│   │   ├── test_auth.py        # Password hashing, tokens
│   │   ├── test_models.py      # ORM model validation
│   │   └── test_validation.py  # Schema validation
│   └── integration/            # Integration tests
│       ├── test_auth_endpoints.py
│       ├── test_circulation_endpoints.py
│       └── ...more endpoint tests
│
├── alembic/                    # Database migrations
├── pyproject.toml              # Dependencies & configuration
└── Dockerfile                  # Container image
```

### Request Flow

```
1. Client sends HTTP request
2. Nginx routes to backend
3. FastAPI middleware processes:
   - CORS validation
   - Rate limiting
   - Request logging
4. Route handler:
   - Dependency injection (database, user)
   - Input validation (Pydantic)
   - Business logic (service layer)
   - Database queries
5. Response:
   - Serialization (Pydantic)
   - HTTP status code
   - JSON body
6. Middleware post-processing:
   - Response logging
   - Security headers
```

### Key Design Patterns

**Dependency Injection:**
```python
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    # FastAPI automatically provides db and token
```

**Async/Await Throughout:**
- All database operations async
- Non-blocking I/O
- Concurrent request handling

**Service Layer:**
- Business logic separated from routes
- Reusable across endpoints
- Easier testing

**Pydantic Validation:**
- Input validation at endpoint
- Type safety
- Automatic OpenAPI documentation

---

## Frontend Architecture

### Component Structure

```
frontend/src/
├── main.tsx                    # Vite entry point
├── App.tsx                     # Root component
├── pages/                      # Route pages (50+ components)
│   ├── HomePage.tsx
│   ├── CatalogPage.tsx        # Book search & discovery
│   ├── CheckoutPage.tsx       # My checkouts & holds
│   ├── AccountPage.tsx        # User profile
│   ├── StaffPage.tsx          # Staff dashboard
│   └── ...more pages
├── components/                 # Reusable components
│   ├── Layout.tsx             # App header/footer
│   ├── Navbar.tsx
│   ├── SearchBox.tsx
│   ├── ItemCard.tsx
│   └── ...more components
├── services/                   # API client
│   └── api.ts                 # Centralized API calls
├── contexts/                   # Global state
│   ├── AuthContext.tsx        # User authentication
│   ├── PreferencesContext.tsx
│   └── FeaturesContext.tsx    # Feature flags
├── hooks/                      # Custom React hooks
│   ├── useAuth.ts
│   ├── useLocalStorage.ts
│   └── ...more hooks
├── features/                   # Feature modules
│   ├── accessibility/
│   └── ...more features
├── utils/                      # Utility functions
└── styles/                     # Global styles (Tailwind)

tests/
└── __tests__/                  # Test files
    ├── api.test.ts            # API client tests
    ├── components/            # Component tests
    └── setup.ts               # Test configuration
```

### State Management

**Authentication (AuthContext):**
- Stores access token and refresh token
- Auto-refresh before expiry
- Logout and token clearing
- User role/permissions

**Preferences (PreferencesContext):**
- Theme (light/dark)
- Language
- Display preferences

**API Data:**
- React Query for caching
- Automatic refetching
- Request deduplication
- Pagination handling

### API Client Pattern

```typescript
// services/api.ts - Single source of truth
export const api = {
  auth: {
    login: async (email, password) => { ... },
    refresh: async (token) => { ... },
    logout: async () => { ... },
  },
  catalog: {
    search: async (query) => { ... },
    getItem: async (id) => { ... },
  },
  circulation: {
    checkout: async (itemId) => { ... },
    getMyCheckouts: async () => { ... },
  },
  // ...more
}
```

---

## Database Schema

### Core Tables (39 total)

**Users:**
- `users` - Patron/staff/admin accounts
- `user_preferences` - Theme, language, display options
- `user_search_history` - Search tracking (optional)

**Catalog:**
- `catalog_items` - Book metadata
- `item_copies` - Individual physical items
- `item_condition` - Physical condition tracking
- `tags` - Content tagging
- `item_tags` - Tag assignment

**Circulation:**
- `checkouts` - Checked out items
- `holds` - Holds/requests queue
- `fines` - Late fees and other fines
- `notifications` - Email/SMS notifications

**Acquisitions:**
- `purchase_orders` - PO records
- `purchase_order_items` - Line items
- `vendors` - Supplier information
- `selection_lists` - Pre-purchase selections
- `funds` - Budget allocation

**Content:**
- `courses` - Learning courses
- `lessons` - Course lessons
- `events` - Calendar events
- `reading_programs` - Reading challenges

**Governance:**
- `board_members` - Board roster
- `board_meetings` - Meeting records
- `board_minutes` - Meeting minutes
- `strategic_plans` - Strategic documents

**Other:**
- `organization_features` - Feature flags
- `system_logs` - Audit trail
- `announcements` - System messages

### Key Relationships

```
User ──┬─→ Checkout ──→ CatalogItem
       ├─→ Hold ──→ CatalogItem
       ├─→ Fine
       ├─→ BoardMember
       └─→ CourseLearner

CatalogItem ──→ ItemCopy ──→ Checkout
            ├─→ Hold
            └─→ Tags

PurchaseOrder ──→ Vendor
              ├─→ Fund
              └─→ PurchaseOrderItem ──→ CatalogItem
```

### Indexes for Performance

```sql
-- User lookups
CREATE INDEX idx_user_email ON users(email);

-- Circulation queries
CREATE INDEX idx_checkout_user_status ON checkouts(user_id, status);
CREATE INDEX idx_checkout_due_date ON checkouts(due_date);
CREATE INDEX idx_hold_queue ON holds(item_id, position);

-- Fine queries
CREATE INDEX idx_fine_user_status ON fines(user_id, status);

-- Catalog queries
CREATE INDEX idx_catalog_title ON catalog_items(title);
CREATE INDEX idx_catalog_author ON catalog_items(author);
```

---

## API Design

### RESTful Principles

```
GET    /api/v1/catalog              # List items
GET    /api/v1/catalog/{id}         # Get item details
POST   /api/v1/catalog              # Create item (staff)
PUT    /api/v1/catalog/{id}         # Update item (staff)
DELETE /api/v1/catalog/{id}         # Delete item (staff)

GET    /api/v1/users/me             # Get current user
GET    /api/v1/users/{id}           # Get user details
PATCH  /api/v1/users/me             # Update profile
```

### Versioning Strategy

```
/api/v1/...     # Current version
/api/v2/...     # Future (if breaking changes needed)
```

Only one version supported at a time. Major breaking changes go to v2.

### Error Responses

```json
{
  "detail": "User not found",
  "code": "USER_NOT_FOUND",
  "status": 404
}
```

### Authentication Headers

```
Authorization: Bearer <access_token>
```

Token must be included in Authorization header for protected endpoints.

---

## Authentication Flow

### Registration → Login → Access Flow

```
1. User Registration
   POST /api/v1/auth/register
   {email, password, first_name, last_name}
   ↓
   Validate email & password
   Hash password with bcrypt
   Create user in database
   Send verification email
   ↓
   Response: {access_token, refresh_token, user}

2. Email Verification
   PATCH /api/v1/auth/verify-email?token=<token>
   ↓
   Mark email_verified = true
   ↓
   User can now fully access system

3. Login
   POST /api/v1/auth/login
   {username: email, password}
   ↓
   Look up user by email
   Verify password with bcrypt
   Check if account locked (>5 failed attempts)
   Generate access token (15 min expiry)
   Generate refresh token (7 day expiry)
   ↓
   Response: {access_token, refresh_token, token_type}

4. API Access
   GET /api/v1/users/me
   Header: Authorization: Bearer <access_token>
   ↓
   Validate token signature
   Check token expiry
   Look up user from token
   Return user data
   ↓
   Response: {id, email, role, ...}

5. Token Refresh (before expiry)
   POST /api/v1/auth/refresh
   {refresh_token}
   ↓
   Validate refresh token
   Generate new access token
   ↓
   Response: {access_token, token_type}

6. Logout
   POST /api/v1/auth/logout
   ↓
   Invalidate session (if stored)
   Frontend deletes tokens
   ↓
   Response: {ok: true}
```

### Token Structure

```
Access Token:
{
  "sub": "user@example.com",
  "exp": 1705334400,  # Now + 15 minutes
  "type": "access",
  "iat": 1705333500
}

Refresh Token:
{
  "sub": "user@example.com",
  "exp": 1705939200,  # Now + 7 days
  "type": "refresh",
  "iat": 1705333500
}

Signed with: HS256 algorithm + SECRET_KEY
```

---

## Deployment Architecture

### Docker Services

```
Network: lsc_network (internal)

┌─────────────────────────────────────────────────┐
│ postgres:16-pgvector                            │
│ - Port: 5432 (internal only)                    │
│ - Volume: lsc_postgres_data                     │
│ - Health: pg_isready every 5s                   │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ redis:7-alpine                                  │
│ - Port: 6379 (internal only)                    │
│ - Volume: lsc_redis_data                        │
│ - Health: redis-cli ping every 5s               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ FastAPI Backend                                 │
│ - Port: 8000 (internal only)                    │
│ - Depends on: postgres, redis (healthy)         │
│ - Health: curl /health every 30s                │
│ - Environment: All from .env                    │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ React Frontend (Nginx)                          │
│ - Port: 80 (internal to nginx)                  │
│ - Serves: Static SPA + proxies /api → backend   │
│ - Health: curl / every 30s                      │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ Nginx Reverse Proxy                             │
│ - Port: 8080 (public HTTP)                      │
│ - Port: 8443 (public HTTPS)                     │
│ - Routes: / → frontend, /api/ → backend         │
│ - SSL: Cloudflare (or local cert)               │
└─────────────────────────────────────────────────┘
```

---

## Design Decisions

### Why FastAPI?

✅ **Async/Await Native** - Non-blocking I/O for concurrent requests
✅ **Automatic OpenAPI** - Self-documenting API
✅ **Pydantic Integration** - Type safety + validation
✅ **Performance** - One of fastest Python frameworks
✅ **Easy Testing** - TestClient built-in

### Why React?

✅ **Component Reusability** - DRY, modular UI
✅ **Community** - Largest ecosystem of libraries
✅ **Performance** - Virtual DOM, efficient updates
✅ **Developer Experience** - Hot reload, dev tools
✅ **Job Market** - Many developers know React

### Why PostgreSQL?

✅ **Reliability** - ACID transactions, data integrity
✅ **Features** - JSONB, arrays, custom types
✅ **Scalability** - Handles millions of records
✅ **pgvector** - Vector similarity for AI features (future)
✅ **Open Source** - No licensing costs

### Why SQLAlchemy 2.0?

✅ **Async Support** - async/await compatible
✅ **Type Safety** - Mypy compatible
✅ **ORM + Core** - Flexible query building
✅ **Maintainability** - Active development

### Why Docker?

✅ **Reproducibility** - Same environment everywhere
✅ **Isolation** - Services don't interfere
✅ **Scaling** - Easy horizontal scaling
✅ **DevOps** - Industry standard

---

## Scalability

### Horizontal Scaling

**Add More Backend Instances:**
```bash
docker-compose up -d --scale backend=3
```
Nginx load balances requests across instances.

**Add Read Replicas:**
```
PostgreSQL Primary
    └─ Replica 1 (read-only)
    └─ Replica 2 (read-only)
```
Direct SELECT queries to replicas for reporting.

**Separate Search Service:**
```
Elasticsearch/Solr for full-text catalog search
```

### Vertical Scaling

**Increase Resource Limits:**
- Backend: Increase CPU/RAM
- Database: Larger instance type
- Redis: More memory for larger cache

### Caching Strategy

**Layer 1 - Browser Cache:**
- Static assets (CSS, JS) cached indefinitely
- API responses cached per business logic

**Layer 2 - Redis Cache:**
- Popular items (top 100 books)
- User search history
- Session data
- Rate limiting counters

**Layer 3 - Database Queries:**
- Indexes for frequent filters
- Connection pooling
- Query optimization

### Monitoring Scalability

**Metrics to Track:**
- Request latency (p50, p95, p99)
- Error rate
- Database connection pool usage
- Redis memory usage
- CPU/RAM utilization

**Scaling Triggers:**
- P95 latency > 500ms → Scale backend
- Error rate > 1% → Investigate issue
- DB connections near max → Scale database
- Redis memory > 80% → Increase cache size

---

**Last Updated:** January 15, 2026
**Architecture Version:** 1.0
**Next Review:** July 15, 2026
