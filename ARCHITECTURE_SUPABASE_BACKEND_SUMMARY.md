# LSC Library System - Architecture Summary: Supabase & Backend Integration

## Executive Summary

The LSC Library System uses a **self-hosted PostgreSQL + custom backend architecture** (NOT Supabase). The system has prepared for potential Supabase integration through SQL migrations in the `/opt/lsc/supabase/migrations/` directory, but currently operates as a standalone system with direct PostgreSQL access via SQLAlchemy ORM.

---

## Current Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                          Browser/Frontend                        │
│                      (React 18.2 + Vite)                        │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Nginx Reverse Proxy                           │
│         (SSL/TLS Termination, Static Files, Routing)            │
│                    Ports 80/443 (Public)                        │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
                ┌─────────────┴─────────────┐
                ▼                           ▼
        ┌──────────────┐          ┌──────────────┐
        │   Frontend   │          │   Backend    │
        │   (React)    │          │  (FastAPI)   │
        │  Port 80     │          │  Port 8000   │
        └──────────────┘          └──────────────┘
                                        ▲
                                        │
                        ┌───────────────┼───────────────┐
                        ▼               ▼               ▼
                  ┌──────────┐    ┌──────────┐    ┌──────────┐
                  │PostgreSQL│    │  Redis   │    │  Files   │
                  │ Database │    │  Cache   │    │ Storage  │
                  │  Port    │    │ Port 6379│    │          │
                  │  5432    │    │          │    │          │
                  └──────────┘    └──────────┘    └──────────┘
```

---

## System Components

### 1. Frontend (React/TypeScript)
**Location:** `/opt/lsc/frontend/`

**Purpose:** User-facing interface for patrons, staff, and administrators

**Key Files:**
- `src/services/api.ts` - Centralized API client for all backend communication
- `src/services/auth-api.ts` - Authentication endpoints
- `src/lib/api-client.ts` - Fetch wrapper with consistent error handling
- `src/contexts/AuthContext.tsx` - Global authentication state
- `src/pages/` - 50+ page components for different features

**How It Works:**
1. Frontend makes HTTP requests via the centralized `fetchApi()` function
2. Requests include JWT token in Authorization header
3. httpOnly refresh token sent automatically via cookies
4. Responses parsed and stored in React Context or TanStack Query cache
5. No direct database connection - all data flows through backend API

**API Base URL:** Environment-dependent
- Development: `http://localhost:8000`
- Production: `https://littleschitt.com/api`

---

### 2. Backend (FastAPI/Python)
**Location:** `/opt/lsc/backend/`

**Purpose:** REST API server handling all business logic, database operations, authentication

**Architecture:**

```
backend/app/
├── main.py                 # FastAPI app + middleware setup
├── api/v1/                 # API route handlers (22+ modules)
│   ├── auth.py             # Authentication (8 endpoints)
│   ├── catalog.py          # Book search (6 endpoints)
│   ├── circulation.py      # Checkouts/holds (10 endpoints)
│   ├── staff.py            # Staff operations (25 endpoints)
│   ├── reports.py          # Analytics (17 endpoints)
│   └── ...20+ more modules
├── models/                 # SQLAlchemy ORM models (39 tables)
│   ├── user.py             # User accounts and roles
│   ├── circulation.py      # Checkouts, holds, renewals
│   ├── fine.py             # Fines and fees
│   ├── catalog.py          # Books and inventory
│   └── ...more models
├── services/               # Business logic layer
│   ├── checkout_service.py # Lending rules
│   ├── fine_service.py     # Fine calculation
│   ├── sms_service.py      # Notifications
│   └── ...50+ service files
├── core/                   # Cross-cutting concerns
│   ├── config.py           # Environment variables & settings
│   ├── database.py         # PostgreSQL connection (SQLAlchemy)
│   ├── security.py         # JWT tokens, bcrypt hashing
│   ├── email.py            # SendGrid integration
│   └── logging.py          # Structured logging
├── middleware/             # Request/response processing
│   ├── security_headers.py # CORS, security headers
│   ├── logging_middleware.py # Request/response logging
│   └── endpoint_tracker.py # API usage tracking
└── schemas/                # Pydantic request/response models
    ├── user.py             # UserCreate, UserResponse, etc.
    └── ...more schemas
```

**Key Design Patterns:**
1. **Async Throughout** - All database operations are async (non-blocking)
2. **Dependency Injection** - FastAPI provides database sessions & user context
3. **Service Layer** - Business logic separated from route handlers
4. **Pydantic Validation** - Input validation at endpoint entry point
5. **Exception Hierarchy** - Domain exceptions mapped to HTTP responses

---

### 3. Database (PostgreSQL 16)
**Location:** Docker container `lsc-database`
**Port:** 5432 (internal only, not exposed to public)

**Connection Details:**
- Driver: asyncpg (async PostgreSQL driver)
- ORM: SQLAlchemy 2.0+ with async support
- Data Storage: pgvector extension for vector embeddings (AI features)

**Schema Includes 39 Tables:**
- User Management (users, roles, permissions)
- Circulation (checkouts, holds, renewals, fines)
- Catalog (books, inventory, availability)
- Acquisitions (purchase orders, vendors, funds)
- Learning (courses, lessons, certificates)
- Board Governance (meetings, minutes, votes)
- And 25+ more tables for specialized features

**Configuration:**
```python
# From core/database.py
engine_kwargs = {
    "pool_size": 20,           # Concurrent connections
    "max_overflow": 30,        # Extra connections during spikes
    "pool_timeout": 30,        # Wait time for connection
    "pool_recycle": 3600,      # Recycle connections after 1 hour
    "pool_pre_ping": True,     # Test connections before use
}

# Production: Enforce SSL
if settings.environment == "production":
    connect_args["ssl"] = "require"
```

**Access Pattern:**
- Backend connects via SQLAlchemy AsyncSession
- Frontend never connects directly - all queries go through API
- Transactions handled at service layer

---

### 4. Redis Cache
**Location:** Docker container `lsc-redis`
**Port:** 6379 (internal only)

**Purpose:**
- Session storage (for authentication)
- Rate limiting (slowapi library)
- Caching frequently accessed data
- Job queue for background tasks (scheduler)

**Configuration:**
```yaml
redis:
  image: redis:7-alpine
  command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
  volumes:
    - lsc_redis_data:/data
```

---

### 5. Nginx Reverse Proxy
**Location:** Docker container `lsc-nginx`
**Ports:** 80 (HTTP), 443 (HTTPS)

**Responsibilities:**
1. **SSL/TLS Termination** - Handles HTTPS encryption
2. **Static File Serving** - Serves frontend assets (JS, CSS, images)
3. **Request Routing:**
   - `/` → Frontend (React app)
   - `/api/` → Backend (FastAPI)
4. **Load Balancing** - Can distribute requests across multiple backend instances
5. **Rate Limiting** - Throttles requests by IP/endpoint
6. **Security Headers** - CORS, CSP, X-Frame-Options, etc.

---

## Authentication Flow

### JWT + httpOnly Cookies (Secure Pattern)

```
1. Login Request
   └─> POST /api/v1/auth/login
       {username, password}
       ▼
       Backend validates credentials against bcrypt hash
       ▼
       Generates two tokens:
       - Access Token (15 min expiry) → Sent in response body
       - Refresh Token (7 day expiry) → Set as httpOnly cookie

2. Authenticated Requests
   └─> GET /api/v1/users/me
       Header: Authorization: Bearer <access_token>
       Cookie: refresh_token=<value> (auto-sent)
       ▼
       Backend validates JWT signature
       ▼
       Returns user data

3. Token Refresh
   └─> POST /api/v1/auth/refresh
       Cookie: refresh_token=<value> (auto-sent)
       ▼
       Backend validates refresh token
       ▼
       Issues new access token → Response body
       ▼
       New refresh token → httpOnly cookie (overwrite)

4. Logout
   └─> POST /api/v1/auth/logout
       ▼
       Backend:
       - Adds token to blacklist (Redis)
       - Clears refresh token cookie
       ▼
       Frontend:
       - Clears access token from memory
       - Redirects to login
```

**Security Features:**
- Access token: Only in memory (XSS protection)
- Refresh token: httpOnly cookie (CSRF + XSS protection)
- Tokens signed with SECRET_KEY (HMAC-SHA256)
- Account lockout after 5 failed login attempts (15 min)
- Rate limiting: 5 login attempts per minute

---

## Supabase Integration Files (Future Use)

**Location:** `/opt/lsc/supabase/migrations/`

**Current Status:** Prepared but NOT actively used

### File: `001_user_sync_trigger.sql`

This SQL file demonstrates how the system COULD integrate with Supabase:

```sql
-- Supabase uses auth.users table for authentication
-- This trigger would sync auth.users → public.users

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When user signs up via Supabase Auth
  INSERT INTO public.users (id, email, name, role, created_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    'learner',
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, public.users.name);
  RETURN NEW;
END;
$$;

-- Trigger fires on auth.users INSERT
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
```

**What This Does:**
1. When a user signs up via Supabase Auth, trigger fires automatically
2. Creates corresponding row in `public.users` table
3. Syncs email, name, and default role ("learner")
4. ON CONFLICT handles concurrent signup attempts
5. RLS policies ensure users can only see their own data

**Why Prepared But Not Used:**
- The system currently uses PostgreSQL directly (no Supabase wrapper)
- Backend handles authentication via JWT (not Supabase Auth SDK)
- This provides future migration path IF needed
- Current approach gives more control over auth logic

---

## Configuration

### Backend Configuration
**File:** `/opt/lsc/backend/.env`

**Essential Variables:**
```bash
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/dbname
DATABASE_REQUIRE_SSL=false  # true in production

# Redis
REDIS_URL=redis://:password@redis:6379/0

# Authentication
SECRET_KEY=<random 32+ chars>
JWT_SECRET=<random 32+ chars>
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Security
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=<Fernet key>

# CORS
CORS_ORIGINS=http://localhost:8080,https://littleschitt.com

# Integrations (Optional)
SENDGRID_API_KEY=<api key>  # Email
SENTRY_DSN=<dsn>            # Error tracking
```

### Docker Compose
**Files:**
- `docker-compose.yml` - Development
- `docker-compose.prod.yml` - Production with resource limits

**Services:**
1. PostgreSQL (pgvector:pg16-alpine)
2. Redis (redis:7-alpine)
3. Backend (FastAPI, 2 CPUs, 1GB RAM)
4. Frontend (React, 1 CPU, 512MB RAM)
5. Nginx (1 CPU, 512MB RAM)

---

## API Structure

### Endpoint Organization (22+ Modules)

```
/api/v1/
├── /auth/                    # Authentication (8 endpoints)
│   ├── POST /login           # User login
│   ├── POST /register        # Create account
│   ├── POST /logout          # Logout
│   ├── POST /refresh         # Refresh access token
│   ├── GET /me               # Current user
│   └── ...more
│
├── /catalog/                 # Search & discovery (6 endpoints)
│   ├── GET /catalog          # List books
│   ├── GET /catalog/{id}     # Book details
│   ├── GET /catalog/search   # Full-text search
│   └── ...more
│
├── /circulation/             # Borrowing (10 endpoints)
│   ├── GET /circulation/my-checkouts
│   ├── POST /circulation/checkout
│   ├── POST /circulation/place-hold
│   ├── PUT /circulation/{id}/renew
│   └── ...more
│
├── /staff/                   # Staff operations (25 endpoints)
│   ├── GET /staff/dashboard
│   ├── PUT /staff/patron/{id}
│   ├── POST /staff/fine
│   └── ...more
│
├── /acquisition/             # Purchasing (20 endpoints)
│   ├── GET /acquisition/funds
│   ├── POST /acquisition/purchase-order
│   └── ...more
│
├── /reports/                 # Analytics (17 endpoints)
│   ├── GET /reports/circulation
│   ├── GET /reports/financial
│   └── ...more
│
└── ...20+ more modules (learning, events, makerspace, etc.)
```

### Response Format

**Success Response:**
```json
{
  "id": 123,
  "email": "patron@example.com",
  "first_name": "Jane",
  "role": "PATRON",
  "created_at": "2026-01-15T10:30:00Z"
}
```

**Error Response:**
```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with ID 123 not found",
    "request_id": "req-abc123",
    "status": 404
  }
}
```

---

## Data Flow Examples

### Example 1: Patron Searches for Books

```
1. Frontend Component
   └─> User types "fantasy novels" in search box
       ▼
2. Frontend API Call
   └─> GET /api/v1/catalog/search?q=fantasy
       Header: Authorization: Bearer <token>
       ▼
3. Nginx
   └─> Routes to backend:8000
       ▼
4. Backend (catalog.py)
   └─> Route handler receives request
       ▼
5. Dependency Injection
   └─> FastAPI provides:
       - db: AsyncSession (database connection)
       - current_user: User (from JWT token)
       ▼
6. Service Layer (catalog_service.py)
   └─> Searches database:
       SELECT * FROM catalog_items
       WHERE title ILIKE '%fantasy%'
       LIMIT 20
       ▼
7. Database Query
   └─> PostgreSQL executes search
       ▼
8. Response
   └─> [
         { id: 1, title: "The Hobbit", author: "Tolkien" },
         { id: 2, title: "Game of Thrones", author: "Martin" },
         ...
       ]
       ▼
9. Frontend Receives
   └─> Caches in TanStack Query
       ▼
10. UI Updates
    └─> Displays 20 books in search results
```

### Example 2: Patron Checks Out a Book

```
1. User clicks "Check Out"
   ▼
2. Frontend POST /api/v1/circulation/checkout
   {
     "catalog_item_id": 123,
     "library_card": "ABC123"
   }
   Header: Authorization: Bearer <token>
   ▼
3. Backend (circulation.py)
   └─> checkout_service.checkout()
       ▼
4. Service Layer (checkout_service.py)
   ├─> Fetch catalog item → Validate available
   ├─> Fetch user → Validate not suspended
   ├─> Check loan limit → User can borrow 20 items
   ├─> Check overdue items → No blocked checkouts
   ├─> Calculate due date → 21 days from today
   ├─> Create Checkout record
   │   INSERT INTO checkouts (user_id, item_id, due_date, status)
   ├─> Update item status to CHECKED_OUT
   │   UPDATE catalog_items SET status = 'CHECKED_OUT'
   ├─> Log checkout in lifecycle
   └─> Return checkout details
       ▼
5. Frontend Receives
   {
     "id": 456,
     "due_date": "2026-02-05",
     "status": "ACTIVE"
   }
   ▼
6. UI Updates
   └─> Shows "Book checked out. Due: Feb 5"
```

---

## Service Layer Pattern

**Key Services:**

```python
# checkout_service.py
async def checkout(user: User, item_id: int, db: AsyncSession) -> Checkout:
    """Process book checkout with validation and business rules."""
    # Validate business rules
    await check_checkout_limit(user, db)
    await check_overdue_items(user, db)
    
    # Calculate due date based on user role
    loan_period = await get_user_loan_period(user, db)
    due_date = utc_now() + timedelta(days=loan_period)
    
    # Create checkout record
    checkout = Checkout(
        user_id=user.id,
        item_id=item_id,
        due_date=due_date,
        status=CheckoutStatus.ACTIVE
    )
    db.add(checkout)
    
    # Update item availability
    item = await db.get(CatalogItem, item_id)
    item.status = ItemStatus.CHECKED_OUT
    
    # Log event for analytics
    await log_lifecycle_event(user.id, LifecycleEventType.CHECKOUT, db)
    
    await db.commit()
    return checkout

# fine_service.py
async def check_and_create_overdue_fine(checkout: Checkout, db: AsyncSession) -> Optional[Fine]:
    """Check if checkout is overdue and create fine if needed."""
    if checkout.due_date < utc_now():
        days_overdue = (utc_now() - checkout.due_date).days
        fine_amount = Decimal(settings.overdue_fine_per_day) * days_overdue
        
        fine = Fine(
            user_id=checkout.user_id,
            checkout_id=checkout.id,
            amount=fine_amount,
            type=FineType.OVERDUE,
            status=FineStatus.UNPAID
        )
        db.add(fine)
        await db.commit()
        return fine
    return None
```

---

## Security Architecture

### Authentication
- **Algorithm:** HMAC-SHA256 (HS256)
- **Access Token Expiry:** 15 minutes
- **Refresh Token Expiry:** 7 days
- **Refresh Token Storage:** httpOnly cookie (secure)
- **Access Token Storage:** Memory only (no localStorage)

### Authorization
- **Pattern:** Role-Based Access Control (RBAC)
- **Roles:** SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL, STAFF, PATRON, CHILD, BOOKMOBILE, HOMEBOND
- **Implementation:** Dependency injection + decorators

```python
@router.get("/admin/users")
async def list_users(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Only ADMIN or SUPER_ADMIN can access."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")
    # ...
```

### Data Protection
- **Passwords:** bcrypt hashing (salt rounds: 12)
- **Sensitive Data:** Field-level encryption (Fernet) in production
- **Transit:** HTTPS/TLS (enforced in production)
- **Database:** SSL connections (enforced in production)

### Attack Prevention
- **Rate Limiting:** slowapi (5 requests/min per IP)
- **Account Lockout:** 5 failed attempts = 15 min lockout
- **CORS:** Strict origin validation (no localhost in production)
- **CSRF:** SameSite cookie attribute (Lax)
- **XSS:** httpOnly cookies + Content Security Policy

---

## Monitoring & Observability

### Logging
- **Format:** JSON structured logs
- **Level:** Configurable (DEBUG, INFO, WARNING, ERROR, CRITICAL)
- **Output:** stdout (captured by Docker)
- **Destinations:** Sentry (optional error tracking)

```python
logger.info("User logged in", extra={
    "user_id": user.id,
    "ip_address": request.client.host,
    "timestamp": datetime.utcnow().isoformat()
})
```

### Health Checks
```
GET /health → 200 OK
{
  "status": "healthy",
  "database": "connected",
  "redis": "connected"
}
```

### Metrics Tracking
- Endpoint request counts
- Response times
- Error rates
- Active user sessions

---

## Deployment

### Development (docker-compose.yml)
```bash
docker-compose up -d
# Starts all services in development mode
# Frontend: http://localhost:8080
# Backend: http://localhost:8000
# Database: localhost:5434 (local port)
```

### Production (docker-compose.prod.yml)
```bash
docker-compose -f docker-compose.prod.yml up -d
# Starts with:
# - Resource limits
# - Health checks
# - Security hardening
# - Logging configuration
# - No debug mode
```

**Production Resource Limits:**
- PostgreSQL: 2 CPUs, 2GB RAM
- Redis: 1 CPU, 512MB RAM
- Backend: 2 CPUs, 1GB RAM
- Frontend: 1 CPU, 512MB RAM
- Nginx: 1 CPU, 512MB RAM

---

## Summary: Supabase vs. Current Architecture

### Current (Self-Hosted)
```
Pros:
✓ Full control over auth logic
✓ Direct database access (no API wrapper)
✓ Cheaper for moderate scale
✓ Privacy-friendly (data stays in-house)
✓ Customizable security policies

Cons:
✗ Manual database backups needed
✗ Must handle SSL/TLS setup
✗ Scaling requires more infrastructure
✗ On-call for database maintenance
```

### Supabase (If Migrated)
```
Pros:
✓ Managed PostgreSQL (backups, replication)
✓ Built-in auth system (OAuth, SAML)
✓ Real-time database subscriptions
✓ Automatic scaling
✓ Google-managed infrastructure

Cons:
✗ Vendor lock-in
✗ Data hosted on Google servers
✗ Additional API layer (slight latency)
✗ Cost increases with scale
✗ Less control over auth logic
```

**Decision:** Current architecture is better for LSC Library's needs (self-hosted, privacy-focused, moderate scale)

---

## Quick Reference

### Key Files
| Component | Key Files |
|-----------|-----------|
| **Frontend Entry** | `/opt/lsc/frontend/src/main.tsx` |
| **Backend Entry** | `/opt/lsc/backend/app/main.py` |
| **Database** | `/opt/lsc/backend/app/models/` |
| **API Routes** | `/opt/lsc/backend/app/api/v1/` |
| **Services** | `/opt/lsc/backend/app/services/` |
| **Config** | `/opt/lsc/backend/app/core/config.py` |
| **Frontend API** | `/opt/lsc/frontend/src/services/api.ts` |
| **Docker** | `/opt/lsc/docker-compose.yml` |

### Important URLs
| Environment | Frontend | Backend API | Docs |
|-------------|----------|-------------|------|
| **Local Dev** | http://localhost:8080 | http://localhost:8000 | http://localhost:8000/docs |
| **Production** | https://littleschitt.com | https://littleschitt.com/api | https://littleschitt.com/docs |

### Common Commands
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Run database migrations
docker-compose exec backend alembic upgrade head

# Create test user
docker-compose exec backend python -m pytest tests/

# Access database
docker-compose exec database psql -U lsc -d lsc_library
```

---

## Conclusion

The LSC Library System is a well-architected full-stack application with:

1. **Clear Separation of Concerns**
   - Frontend handles UI/UX
   - Backend handles business logic
   - Database handles data persistence
   - Redis handles caching/sessions

2. **Security-First Design**
   - JWT authentication with refresh tokens
   - Role-based access control
   - Rate limiting and account lockout
   - Field-level PII encryption in production

3. **Scalable Architecture**
   - Async/await throughout backend
   - Connection pooling for database
   - Caching layer (Redis)
   - Load balancing via Nginx

4. **Future-Ready**
   - Supabase integration SQL prepared (not activated)
   - API versioning ready for v2
   - Microservices migration path available
   - Cloud-agnostic (works on any Docker-capable server)

5. **Enterprise Features**
   - 39 database tables covering all library operations
   - 100+ API endpoints
   - Comprehensive test suite
   - CI/CD via GitHub Actions
   - Production deployment documentation

The system currently does NOT use Supabase, but the prepared migrations show the path for future migration if business needs change.
