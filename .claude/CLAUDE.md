# L30 - Little Schitt Creek Library System

## Stack
- **Backend**: Python 3.11+ / FastAPI / SQLAlchemy / asyncpg / pgvector
- **Frontend**: React / TypeScript / Vite / TanStack Query / Tailwind CSS / i18n
- **Database**: PostgreSQL 16 with pgvector extension
- **Cache**: Redis
- **Proxy**: nginx
- **Monitoring**: Sentry (frontend @sentry/browser, backend sentry-sdk)
- **Containers**: Docker Compose (dev, prod)
- **CI/CD**: GitHub Actions (18 workflows)
- **Package Manager**: uv (Python), npm (frontend)

## Architecture
- Backend API: FastAPI routers in backend/app/api/v1/
- Frontend pages: frontend/src/pages/
- Frontend components: frontend/src/components/
- Frontend API layer: frontend/src/api/
- Config: backend/app/core/config.py (pydantic-settings, env vars)
- Auth: JWT-based (backend/app/api/v1/auth.py)

## Deployment
- Server: ssh stacks -> /opt/l30
- Deploy: docker compose -f docker-compose.prod.yml up -d --build
- Domain: littleschitt.com (alias: librarians.cloud)

## Conventions
- Error handling: Sentry (not console.error/warn) in frontend
- Logging: Python lazy formatting (logger.info("msg %s", val) not f-strings)
- Toast: react-hot-toast (not sonner)
- Tests: vitest (unit), playwright (e2e), pytest (backend)

## Git
- Only commit/push when explicitly asked
- Conventional commits: feat:, fix:, refactor:, test:
- Never --force on main

## Current State
- Rate limiting intentionally disabled for testing (do not re-enable)
- Items delegated to another team: API client consolidation, API directory reorg, Pokemon exception handling
- Backlog (no urgency): break up god components (>500 lines), replace :any types, reduce inline styles

## Denies
- Protected: .env*, *.db, migrations/*
- No secrets in code
- Do not modify rate_limit.py without explicit permission
