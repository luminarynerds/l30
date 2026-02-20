# Deployment Guide

This runbook matches the current `docker-compose.yml` in repo root.

## Prerequisites

- Docker Engine 20.10+
- Docker Compose v2 (`docker compose` command)
- Git

## 1) Prepare host

```bash
git clone https://github.com/luminarynerds/lsc.git
cd lsc
cp .env.example .env.prod
chmod 600 .env.prod
```

> The backend service explicitly loads `.env.prod` via `env_file` in compose.

## 2) Configure secrets and required values

At minimum set these in `.env.prod`:

- `DATABASE_URL`
- `DB_PASSWORD`
- `REDIS_PASSWORD`
- `REDIS_URL`
- `SECRET_KEY`
- `JWT_SECRET`
- `CORS_ORIGINS`

Generate secure values:

```bash
python3 - <<'PY'
import secrets
print('SECRET_KEY=' + secrets.token_urlsafe(48))
print('JWT_SECRET=' + secrets.token_urlsafe(48))
print('DB_PASSWORD=' + secrets.token_urlsafe(24))
print('REDIS_PASSWORD=' + secrets.token_urlsafe(24))
PY
```

## 3) Build and launch

```bash
docker compose up -d --build
docker compose ps
```

Expected container names include:

- `lsc-database`
- `lsc-redis`
- `lsc-backend`
- `lsc-frontend`
- `lsc-nginx`

## 4) Post-deploy verification

```bash
# backend health
curl -f http://localhost:8000/health

# reverse proxy and frontend
curl -I http://localhost:8080/

# service status
docker compose ps
```

OpenAPI should be reachable at `http://localhost:8000/docs`.

## 5) Logs and rollback

```bash
# logs
 docker compose logs --tail=200 backend

# restart single service
 docker compose restart backend

# full teardown
 docker compose down
```

For incident handling, use [RUNBOOKS.md](./RUNBOOKS.md).

**Last reviewed:** 2026-02-20
