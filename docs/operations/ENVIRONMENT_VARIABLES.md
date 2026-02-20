# Environment Variables Reference

This page documents the **operationally critical** environment variables for current deployment.

Primary source files:

- `.env.example`
- `docker-compose.yml`
- `backend/app/core/config.py`

## Files used by deployment

- Compose project variables: `.env` (optional standard compose behavior)
- Backend runtime variables: `.env.prod` (explicit `env_file` for backend service)

Recommended workflow:

```bash
cp .env.example .env.prod
chmod 600 .env.prod
```

## Required for boot

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Async SQLAlchemy connection string for backend |
| `DB_PASSWORD` | PostgreSQL password used by compose database service |
| `REDIS_PASSWORD` | Redis auth password |
| `REDIS_URL` | Redis connection string used by backend |
| `SECRET_KEY` | Core application secret |
| `JWT_SECRET` | JWT signing secret |

## Commonly required in real environments

| Variable | Purpose |
|---|---|
| `ENVIRONMENT` | Runtime mode (e.g. production) |
| `DEBUG` | Enables debug behavior when true |
| `CORS_ORIGINS` | Allowed browser origins for API requests |
| `SENTRY_DSN` | Error reporting integration |
| `SENDGRID_API_KEY` | Email delivery integration |
| `FROM_EMAIL` | Outbound sender address |

## Storage-related variables

| Variable | Purpose |
|---|---|
| `STORAGE_BACKEND` | `local` or object storage backend |
| `STORAGE_LOCAL_PATH` | Local upload path in container |
| `S3_BUCKET` / `S3_REGION` / `S3_ENDPOINT_URL` | Object storage settings |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Object storage credentials |

## Security notes

- Use strong random values for all secrets.
- Never commit `.env.prod`.
- Restrict file permissions (`chmod 600`).
- Rotate secrets after incident response events.

## Drift prevention checklist

When adding a new setting in backend config:

1. Add with sensible default and validation in `backend/app/core/config.py`.
2. Add to `.env.example` with comment.
3. If operationally relevant, document it here.

**Last reviewed:** 2026-02-20
