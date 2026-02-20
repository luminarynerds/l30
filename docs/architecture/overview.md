# Architecture Overview

## System summary

LSC is a containerized web application with:

- React frontend (`frontend/`)
- FastAPI backend (`backend/`)
- PostgreSQL + pgvector
- Redis
- Nginx reverse proxy

## Runtime topology

```text
Browser
  -> Nginx (8080/8443 host ports)
      -> Frontend container (serves SPA)
      -> Backend container (:8000)
          -> PostgreSQL (:5432 internal, mapped to localhost:5434)
          -> Redis (:6379 localhost-bound)
```

## Backend architecture

- Entry point: `backend/app/main.py`
- API routers: `backend/app/api/v1/registry.py`
- Config/settings: `backend/app/core/config.py`
- ORM/migrations: SQLAlchemy + Alembic

### Key behaviors

- Router registration occurs at startup.
- Global exception handlers standardize error payloads.
- Middleware stack handles logging, CORS, caching headers, and optional tracking/profiling.

## Frontend architecture

- React 18 + Vite 7.
- Feature-oriented source layout under `frontend/src/features/`.
- API interaction through shared constants and fetch wrappers.

## Deployment architecture

Primary deployment entrypoint is `docker-compose.yml` with production-oriented defaults (healthchecks, restart policies, resource constraints).

## Known documentation boundary

Detailed endpoint-level API design should be consumed from generated OpenAPI docs (`/docs`) to avoid drift.

**Last reviewed:** 2026-02-20
