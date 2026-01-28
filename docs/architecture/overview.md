# LSC Library - Architecture Overview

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

**Last Updated:** January 28, 2026
**Architecture Version:** 1.0
**Next Review:** July 28, 2026
