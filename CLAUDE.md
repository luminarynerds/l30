# L30 — Little Schitt Creek Library System

## Access

- SSH: `ssh stacks`
- Working dir: `/opt/l30`
- Domains: littleschitt.com, librarians.cloud

## Stack

- Backend: FastAPI + Python
- Frontend: React + TypeScript
- DB: PostgreSQL + pgvector
- Cache: Redis
- Proxy: Nginx
- Orchestration: Docker Compose (`docker-compose.prod.yml`)

## Docker — NEVER change these values

| Name | Type | Port |
|------|------|------|
| l30-backend | container | 127.0.0.1:8804->8000 |
| l30-frontend | container | 80 (internal) |
| l30-nginx | container | 127.0.0.1:8081->80, 443 |
| l30-database | container | 127.0.0.1:5435->5432 |
| l30-redis | container | 127.0.0.1:6381->6379 |
| l30_postgres_data | volume | — |
| l30_redis_data | volume | — |
| l30_nginx_cache | volume | — |
| l30_uploads | volume | — |

Changing container names, ports, or volume names breaks host nginx.
Host nginx config: `/etc/nginx/sites-available/l30` → proxies to `127.0.0.1:8081`

## Database

- User: `l30`
- Database: `l30_library`

## Rules

- Rate limiting is intentionally disabled for testing — do not re-enable
- Always check Docker container state before AND after changes
- Never change container/volume names without updating host nginx

## Do Not Touch (delegated to another team)

- API consolidation (4 clients → 1)
- API directory reorg (see `API_REORGANIZATION.md`)
- Pokemon exception handling (bare except clauses)

## Outstanding Issues

- `/catalog?type=non-book` query param ignored (defaults to Book filter)
- `/business?tab=career` query param ignored (defaults to Research Databases)

## Tech Debt (non-blocking backlog)

- 284 `any` TypeScript types
- God components (e.g. GenealogyResearch with 44 useState)
- i18n decision pending (6,564 t() calls, English-only)
- bcrypt/passlib upgrade
- Dependabot high severity vulnerability
- Alembic migration adoption

## Git

- Only commit/push when explicitly asked
- Never push directly to main — use PRs
- Conventional commits: `feat:`, `fix:`, `refactor:`, `test:`
