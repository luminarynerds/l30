# L30 — Little Schitt Creek Library System

> **⚠️ BE CAREFUL — WE ARE LIVE ON PROD**

## Access

- Working dir: `/opt/l30`
- Domains: littleschitt.com, librarians.cloud
- Live URL: https://littleschitt.com
- Local: http://localhost:8081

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

## Enum Rules (MANDATORY)

Enum drift has caused repeated production issues. These rules are non-negotiable:

1. **Enum VALUES must be lowercase**: `ACTIVE = "active"`, not `ACTIVE = "ACTIVE"`
2. **All new SQLEnum columns** must use `EnumColumn()` from `app.core.enum_helpers`:
   ```python
   from app.core.enum_helpers import EnumColumn
   status = EnumColumn(MyStatus, nullable=False, index=True)
   ```
3. **If editing existing SQLEnum columns**, add `values_callable=lambda x: [e.value for e in x]`
4. **Never use string literals for enum values** in seeds or services:
   ```python
   # BAD:  status="active"
   # GOOD: status=MyStatus.ACTIVE.value
   ```
5. **Unique enum names**: grep first — if your name exists in another model, prefix with domain
6. **After adding/changing enums**: run `python scripts/check_drift.py --check enum_sync`
7. **After changing Pydantic schemas**: run `cd frontend && npm run api:generate`

## Tech Debt (non-blocking backlog)

- ~99 `any` TypeScript types remaining

## Deploy / Rebuild

```bash
# Rebuild a service (e.g. backend)
cd /opt/l30 && docker-compose -f docker-compose.prod.yml build --no-cache l30-backend

# Restart with new image
docker-compose -f docker-compose.prod.yml up -d l30-backend

# Verify
docker-compose -f docker-compose.prod.yml ps
curl -s http://localhost:8081/api/health
docker-compose -f docker-compose.prod.yml logs --tail=50 l30-backend
```

**Rollback:** `git revert <bad-commit>`, then rebuild and redeploy.

<!-- Git rules, denies, deploy sequence, and rollback are in the global CLAUDE.md -->
