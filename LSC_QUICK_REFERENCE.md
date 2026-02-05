# LSC Codebase - Quick Reference Guide

## What is LSC?

**Little Schitt Creek Library System** - A production-ready, full-stack Integrated Library System (ILS) built with React (frontend) and FastAPI (backend). It manages library operations for patrons, staff, and administrators.

**Status:** Production Ready | **Last Updated:** February 3, 2026

---

## Quick Navigation

### Key Directory Locations

| Component | Path | Purpose |
|-----------|------|---------|
| Backend API | `/opt/lsc/backend/app/` | FastAPI application code |
| Frontend UI | `/opt/lsc/frontend/src/` | React application code |
| API Routes | `/opt/lsc/backend/app/api/v1/` | 132 endpoint modules |
| Services | `/opt/lsc/backend/app/services/` | 108 business logic modules |
| Data Models | `/opt/lsc/backend/app/models/` | 74 SQLAlchemy models |
| Pages | `/opt/lsc/frontend/src/pages/` | 176 page components |
| Components | `/opt/lsc/frontend/src/components/` | 215+ reusable UI components |
| Database Migrations | `/opt/lsc/backend/alembic/versions/` | 58+ schema migrations |
| Documentation | `/opt/lsc/docs/` | Comprehensive guides |

---

## Technology Stack at a Glance

### Backend
```
Python 3.11+ 
├─ FastAPI (web framework)
├─ SQLAlchemy (ORM)
├─ PostgreSQL 16 + pgvector (database)
├─ Redis 7 (cache/sessions)
├─ APScheduler (background jobs)
├─ JWT (authentication)
├─ Pydantic (validation)
└─ Sentry (error tracking)
```

### Frontend
```
React 18.2.0
├─ TypeScript 5.3.3 (typing)
├─ Vite 7.3.1 (build tool)
├─ TanStack React Query (data fetching)
├─ React Router v6 (routing)
├─ Tailwind CSS (styling)
├─ Lucide React (icons)
├─ Vitest (testing)
└─ Playwright (E2E testing)
```

### Infrastructure
```
Docker + Docker Compose
├─ PostgreSQL 16 (database)
├─ Redis 7 (cache)
├─ FastAPI (backend API)
├─ React build (frontend)
└─ Nginx (reverse proxy)
```

---

## Entry Points

### Backend
- **Main App:** `/opt/lsc/backend/app/main.py` (526 lines)
  - FastAPI initialization
  - Middleware stack setup
  - Router registration
  - Health check endpoints

### Frontend
- **App Root:** `/opt/lsc/frontend/src/App.tsx`
  - Context provider setup (7 providers)
  - Query client initialization
  - Authentication context
  
- **Routing:** `/opt/lsc/frontend/src/components/AppRoutes.tsx`
  - 60+ routes with role-based access

---

## Major Features

### For Patrons
- Account management & reading history
- Advanced catalog search (Boolean operators, fuzzy matching)
- Borrowing (checkout, holds, renewals, returns)
- Learning programs & courses
- Book reviews & reading lists

### For Staff
- Dashboard with key metrics
- Circulation management (batch operations)
- Patron account management
- Catalog administration
- Fine & fee management
- Reporting & analytics

### For Administrators
- Board governance (meetings, motions, voting)
- User & permission management
- Financial tracking
- Acquisition management
- Compliance configuration (COPPA, GDPR, CIPA)
- Content moderation

### Advanced Features
- Indie author/ebook management
- SIP2 self-checkout kiosk integration
- RFID reader management
- Linked Data/BIBFRAME support
- Federated search
- Streaming service integration
- Cannabis strain collection
- Book challenge tracking
- Homebound delivery services

---

## Common Tasks

### Running Locally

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
# Access at http://localhost
```

### Testing

```bash
# Backend unit tests
cd backend
pytest tests/unit -v

# Frontend tests
cd frontend
npm test

# E2E tests
npm run test:e2e

# Accessibility audit
npm run test:a11y

# All tests
npm run test:all
```

### Database Operations

```bash
# Create migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

### Code Quality

```bash
# Lint frontend
npm run lint

# Type check
npm run typecheck

# Validate translations
npm run validate:translations
```

---

## Architecture Patterns

### Backend Patterns
1. **Layered Architecture:** Routes → Services → Models → Database
2. **Facade Service Pattern:** High-level services abstract complexity
3. **Repository Pattern:** Data access through SQLAlchemy ORM
4. **Middleware Chain:** Security, logging, rate limiting
5. **Dependency Injection:** FastAPI depends for database sessions

### Frontend Patterns
1. **Provider Pattern:** Nested context providers for global state
2. **Component Composition:** Pages → Features → Components
3. **Server State Management:** TanStack React Query handles API data
4. **Route Guards:** Role-based access control on routes
5. **Custom Hooks:** Shared logic abstraction

---

## Database Schema

### Core Tables
- `users` - User accounts with roles
- `catalog_items` - Books with MARC fields
- `checkouts` - Borrowing transactions
- `holds` - Reservation queue
- `fines` - Overdue fees
- `courses, lessons, quizzes` - Learning content
- `board_meetings, board_motions` - Governance
- `vendors, purchase_orders` - Acquisitions

### Extensions
- `pgvector` - Vector search for recommendations
- `MARC fields` - Library cataloging standards
- `BIBFRAME` - Semantic web/linked data
- `JSON fields` - Flexible metadata

---

## Key Statistics

- **Code:** 70,000+ lines
- **API Endpoints:** 132 modules
- **Services:** 108 modules
- **Data Models:** 74 models
- **Pages:** 176 pages
- **Components:** 215+ components
- **Database Tables:** 39+
- **Migrations:** 58+
- **Test Coverage:** 70%+ required

---

## Important Endpoints

### Public Endpoints
- `GET /health` - Basic health check
- `GET /api/v1/health` - API health
- `GET /api/v1/health/db` - Database health
- `GET /docs` - Swagger UI
- `GET /redoc` - ReDoc UI

### Authentication Endpoints
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Token refresh
- `POST /api/v1/auth/logout` - Logout

### Patron Endpoints
- `GET /api/v1/catalog` - Search catalog
- `POST /api/v1/circulation/checkouts` - Checkout item
- `POST /api/v1/circulation/holds` - Place hold
- `GET /api/v1/users/me` - Current user profile

### Staff Endpoints
- `GET /api/v1/staff/dashboard` - Staff dashboard
- `POST /api/v1/staff/circulation/batch-checkin` - Batch checkin
- `GET /api/v1/staff/reports` - Reports

### Admin Endpoints
- `GET /api/v1/admin/users` - User management
- `POST /api/v1/admin/roles` - Role management
- `GET /api/v1/board/meetings` - Board meetings

---

## Configuration

### Essential Environment Variables
```
# Database
DATABASE_URL=postgresql://...
DB_USER=lsc
DB_PASSWORD=...
DB_NAME=lsc_library

# Cache
REDIS_URL=redis://redis:6379/0

# Security
SECRET_KEY=...  (48+ chars)
JWT_SECRET=...  (48+ chars)

# Email
SENDGRID_API_KEY=...
FROM_EMAIL=noreply@littleschitt.com

# Monitoring
SENTRY_DSN=...
ENVIRONMENT=production

# Features
SCHEDULER_ENABLED=true
CACHE_WARMING_ENABLED=true
```

---

## Security Overview

### Authentication
- JWT tokens with refresh mechanism
- Bcrypt password hashing
- Rate limiting on sensitive endpoints
- Failed login attempt tracking

### Encryption
- TLS/HTTPS in production
- PII encryption (Fernet)
- Database SSL requirement
- JWT token signing

### Access Control
- Role-based permissions
- Resource-level authorization
- Audit logging
- Permission configuration

### Compliance
- COPPA (children's privacy)
- GDPR (data rights)
- CIPA (internet protection)
- State-specific compliance
- WCAG 2.1 AA accessibility

---

## Monitoring & Health

### Health Endpoints
```
/health                    - Basic service health
/api/v1/health            - API availability
/api/v1/health/db         - Database connection & latency
```

### What Gets Monitored
- Database connection pool status
- Query latency
- Cache performance
- Memory usage (optional)
- Endpoint usage (optional)
- Error rates (Sentry)

---

## Development Workflow

### Before Committing
1. Run linting: `npm run lint` (frontend), `pylint` (backend)
2. Run tests: `npm test` (frontend), `pytest` (backend)
3. Check types: `npm run typecheck` (frontend)
4. Check accessibility: `npm run test:a11y` (frontend)

### Deployment
1. All services dockerized
2. CI/CD via GitHub Actions
3. Environment-based configuration
4. Database migrations run automatically
5. Health checks verify readiness

---

## Common Issues & Solutions

### Backend Issues
- **Database connection errors:** Check DATABASE_URL and network
- **JWT token expired:** Use refresh endpoint
- **Rate limit exceeded:** Wait or adjust limits in config
- **Cache miss:** Check Redis connection

### Frontend Issues
- **Components not rendering:** Check context providers in App.tsx
- **API calls failing:** Verify CORS settings and backend URL
- **State not updating:** Check React Query invalidation
- **Accessibility issues:** Run `npm run test:a11y`

---

## Useful Commands Reference

```bash
# Backend development
cd backend
pip install -e ".[dev]"              # Install dev dependencies
pytest tests/ -v                      # Run tests
pytest tests/ --cov=app              # With coverage
uvicorn app.main:app --reload        # Dev server
python -m black .                     # Format code
python -m pylint app/                # Lint code

# Frontend development
cd frontend
npm install                           # Install dependencies
npm run dev                           # Dev server (port 5173)
npm run build                         # Production build
npm test                              # Run tests
npm run lint                          # Lint code
npm run typecheck                     # Type checking
npm run test:e2e                      # End-to-end tests
npm run test:a11y                     # Accessibility audit

# Docker
docker-compose up -d                  # Start all services
docker-compose logs -f                # View logs
docker-compose down                   # Stop services
docker-compose exec backend bash      # Shell into backend

# Database
cd backend
alembic upgrade head                  # Apply migrations
alembic revision --autogenerate -m "" # Create migration
alembic downgrade -1                  # Rollback
```

---

## Next Steps for New Developers

1. **Read:** `/opt/lsc/README.md` - Project overview
2. **Setup:** Follow "Quick Start" in README
3. **Explore:** Backend main.py to understand structure
4. **Run:** Start with `docker-compose up -d`
5. **Test:** Run test suite locally
6. **Code:** Make changes in feature branches
7. **Review:** Create PR with tests and documentation

---

## Additional Resources

- **Architecture:** `/opt/lsc/docs/architecture/`
- **Development:** `/opt/lsc/docs/development/`
- **Deployment:** `/opt/lsc/docs/operations/`
- **API Docs:** `http://localhost:8000/docs` (running)
- **GitHub:** github.com/luminarynerds/lsc

---

## Support & Contact

- **Issues:** GitHub Issues
- **Security:** security@littleschitt.com
- **Documentation Index:** `/opt/lsc/docs/index.md`

---

**Last Updated:** February 3, 2026  
**Status:** Production Ready
