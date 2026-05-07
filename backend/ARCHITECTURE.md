<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Backend Architecture

## Overview

L30 is a full-featured library management system (ILS) built with FastAPI, SQLAlchemy 2.0 (async), and PostgreSQL 16 with pgvector. It serves two domains: **librarians.cloud** and **l30.org**.

## Stack

| Layer | Technology |
|-------|-----------|
| API Framework | FastAPI (Python 3.12) |
| ORM | SQLAlchemy 2.0 async with asyncpg |
| Database | PostgreSQL 16 + pgvector |
| Cache | Redis 7 |
| Rate Limiting | SlowAPI |
| Auth | JWT (access + refresh tokens), magic links, session management |
| Container | Docker Compose (backend, frontend, nginx, database, redis) |
| Frontend | React + TypeScript + Vite + Tailwind CSS |

## Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app, middleware, router registration
│   ├── api/v1/              # Route handlers (400 files)
│   │   ├── __init__.py      # Module registry
│   │   ├── auth/            # Auth package (helpers, login, registration, etc.)
│   │   ├── catalog/         # Catalog package (browse, crud, search, images)
│   │   ├── circulation/     # Circulation package (checkouts, holds, hold_shelf, jobs)
│   │   ├── privacy/         # Privacy/GDPR package
│   │   ├── staff/           # Staff operations package
│   │   ├── indie/           # Indie author platform package
│   │   ├── board/           # Board governance package
│   │   ├── acquisition/     # Acquisitions package
│   │   ├── legal/           # Legal resources package
│   │   └── *.py             # Flat route modules (not yet split into packages)
│   ├── models/              # SQLAlchemy models (179 files)
│   ├── schemas/             # Pydantic schemas (126 files)
│   ├── services/            # Business logic (296 files)
│   ├── core/                # Config, database, auth, rate limiting, caching
│   └── middleware/          # Request logging
├── scripts/                 # Seed data scripts
├── tests/                   # Test suite
└── entrypoint.sh            # Container entrypoint (schema sync, seeds, gunicorn)
```

## Route Organization

Routes follow two patterns:

### 1. Domain Packages (preferred)
Large route files are split into packages with sub-modules:

```
api/v1/catalog/
├── __init__.py      # Merges sub-routers, re-exports shared names
├── helpers.py       # Shared utilities (no router)
├── browse.py        # Public read endpoints
├── crud.py          # Staff write endpoints
├── search.py        # Advanced search
└── images.py        # Cover/image management
```

Each sub-module has its own `router = APIRouter()`. The package `__init__.py` merges them:

```python
router = APIRouter(prefix="/catalog", tags=["catalog"])
router.include_router(browse.router)
router.include_router(crud.router)
```

**Current packages:** auth, catalog, circulation, privacy, outreach, staff_fines, acquisition, board, indie, legal, staff, staff_lost_damaged, strategic

### 2. Flat Modules (legacy)
Smaller route files remain as single `.py` files in `api/v1/`. These are registered directly in `main.py`.

## Router Registration

`main.py` imports and registers all routers via `app.include_router(module.router, prefix="/api/v1")`. Modules are imported directly — there is no auto-discovery.

`api/v1/__init__.py` serves as a secondary registry that tracks which modules are enabled vs disabled. Disabled modules are commented out with reasons (missing models, optional features, broken dependencies).

## Key Patterns

### Authentication
- `get_current_user` dependency in `api/v1/auth/helpers.py` — imported by most route modules
- JWT access tokens (short-lived) + httpOnly refresh token cookie
- `get_optional_user` for endpoints that work with or without auth

### Database
- Async sessions via `get_db` dependency
- Schema sync on startup (entrypoint.sh runs DDL generation from models)
- 1010 tables in production

### Caching
- Redis-backed with `get_cached`/`set_cached` helpers in `core/cache.py`
- Cache keys generated via `make_cache_key`

### Rate Limiting
- SlowAPI with per-endpoint limits via `@limiter.limit("60/minute")`

### Pagination
- `PaginationDefaults` in `core/pagination_config.py`
- Standard params: `page` (1-based), `per_page` (default 20, max varies)

## Disabled Modules

~46 modules are disabled in `api/v1/__init__.py` with documented reasons. Common reasons:
- **Missing model dependencies** (makerspace, notifications, strategic)
- **Optional features** not yet enabled (RFID, SIP2, SPARQL, streaming)
- **Contract cancelled** (OverDrive)
- **Broken dependencies** (compliance import cycle, teen_volunteer timestamp)

These modules' `.py` files exist on disk but are not imported or registered.

## Nginx Architecture

```
Internet → System Nginx (SSL termination, /etc/nginx/sites-enabled/)
         → Docker Nginx (nginx.prod.conf, port 8081)
           → Frontend container (React SPA, port 80)
           → Backend container (FastAPI/Gunicorn, port 8000)
```

The Docker nginx config is `nginx/nginx.prod.conf` (not `nginx.conf` — that's the dev fallback).

## Development Notes

- Backend port: 8804 (direct), 8081 (through nginx)
- Database: `l30` user, `l30_library` database, port 5435
- Redis: port 6381
- Rebuild after code changes: `docker compose up -d --build backend`
- Health check: `curl http://localhost:8081/api/v1/health`
