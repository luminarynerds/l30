<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Self-Hosting L30

A practical guide for deploying your own L30 library instance. Assumes familiarity with Docker, Docker Compose, and basic Linux server administration.

## Quick Start (Pre-Built Images)

The recommended way to run L30 is with pre-built Docker images. No source
code or build step needed.

```bash
mkdir -p /opt/l30 && cd /opt/l30

# Download distribution files
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/docker-compose.dist.yml
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/.env.dist
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/setup.sh
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/branding.json.example
chmod +x setup.sh

# Generate secrets and configure your library
./setup.sh

# Start the stack
docker compose -f docker-compose.dist.yml up -d
```

### Building from source

If you need to modify the code, clone the repository and build locally:

```bash
git clone https://github.com/luminarynerds/l30.git
cd l30
./setup.sh
cp .env .env.prod

# Review .env.prod and adjust anything setup.sh didn't ask about (see
# Environment Variables below). .env.example is a stub, not a working
# config -- don't use it.
nano .env.prod

# Build and start everything
docker compose -f docker-compose.prod.yml up -d --build
```

The backend entrypoint handles database initialization, migrations, and seed data automatically on first boot. Watch the logs to confirm:

```bash
docker compose -f docker-compose.prod.yml logs -f l30-backend
```

The application will be available on port 8081 (localhost only). You need a reverse proxy (nginx, Caddy, etc.) in front for SSL termination and public access.

## Branding Your Instance

### Backend

Set these environment variables in `.env.prod`:

| Variable | Purpose | Default |
|----------|---------|---------|
| `LIBRARY_NAME` | Appears in emails, SIP2, and API responses | `My Library` |
| `FROM_EMAIL` | Sender address for all outgoing email | `noreply@yourlibrary.org` |
| `EMAIL_DOMAIN` | Domain used for email addresses | `yourlibrary.org` |
| `FRONTEND_URL` | Base URL of your public site | `https://yourlibrary.org` |

### Frontend

The frontend stores brand-related constants in `frontend/src/constants/`:

- `contact.ts` -- email addresses, phone number, physical address
- `brandMessages.ts` -- loading messages, empty states, error messages (uses i18n keys; actual strings are in `frontend/src/i18n/translations/`)

Edit these files and rebuild the frontend container.

The frontend API base URL defaults to `/api/v1` but can be overridden at build time:

```bash
VITE_API_BASE=https://api.yourlibrary.org/api/v1
```

## Environment Variables

The `.env.example` file documents all 60+ variables. Most have sensible defaults. The ones you must set:

| Variable | Notes |
|----------|-------|
| `DATABASE_URL` | `postgresql+asyncpg://user:pass@database:5432/dbname` |
| `DB_PASSWORD` | Used by the Postgres container directly |
| `REDIS_PASSWORD` | Required in production; also referenced in `REDIS_URL` |
| `REDIS_URL` | `redis://:yourvalue@redis:6379/0` |
| `SECRET_KEY` | Min 48 chars. Generate with `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `JWT_SECRET_KEY` | Same generation method as SECRET_KEY |
| `PII_ENCRYPTION_KEY` | Fernet key. Generate with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"` |
| `FRONTEND_URL` | Full URL of your frontend (e.g. `https://yourlibrary.org`) |
| `CORS_ORIGINS` | Comma-separated list of allowed origins |
| `FROM_EMAIL` | Sender address for outgoing email |
| `SENDGRID_API_KEY` | Required if you want to send email (holds, overdue notices, etc.) |

### Optional integrations

These are disabled by default and only needed if you use them:

- `SENTRY_DSN` -- error tracking
- `OLLAMA_BASE_URL`, `OLLAMA_MODEL` -- AI-powered recommendations (requires a running Ollama instance)
- `METISLIB_ENABLED` -- cooperative ebook integration
- `SIP2_ENABLED` -- self-checkout kiosk protocol
- `SMS_ENABLED` -- Twilio SMS notifications
- `S3_BUCKET` -- S3-compatible storage for uploads (default is local filesystem)

Route-related variables (`ROUTE_*`) have sensible defaults and are covered in the Frontend Route Convention section below.

## Database Setup

Database initialization is fully automatic. On first boot, the backend entrypoint:

1. Runs `scripts/init_db.py` to create the schema from SQLAlchemy models (with retries until Postgres is ready)
2. Runs `alembic upgrade head` to apply any migrations
3. Runs the seed CLI to bootstrap core reference data (branches, roles, permissions, etc.)
4. Validates enum values are lowercase (blocks startup if violated)
5. Runs schema drift detection

The Postgres container also runs two init scripts on first creation (mounted into `/docker-entrypoint-initdb.d/`):

- `scripts/init-db.sql` -- creates extensions: `pg_stat_statements`, `vector` (pgvector), `pg_trgm`
- `scripts/init-bootstrap.sql` -- creates a bootstrap marker table

These only run on the first `docker compose up` when the data volume is empty.

### Manual migration

If you need to run migrations manually (e.g., after pulling an update), **run the preflight gate first** -- L30's main branch periodically ships with multi-head migrations, and `alembic upgrade head` will silently advance only one lineage:

```bash
bash /opt/l30/scripts/preflight-alembic.sh
docker compose -f docker-compose.prod.yml exec l30-backend alembic upgrade head
```

If preflight fails, resolve per `docs/runbooks/drift-response.md` Section 2.8 before upgrading.

### Backups

The database container mounts `./backups:/backups`. Use `pg_dump` inside the container:

```bash
docker compose -f docker-compose.prod.yml exec database \
  pg_dump -U l30 l30_library > ./backups/backup_$(date +%Y%m%d).sql
```

For automated nightly backups with off-site replication, see `scripts/automated-backup.sh`. To encrypt those archives at rest, set `BACKUP_AGE_RECIPIENTS_FILE` to the path of a file containing one or more age public recipients — see `docs/security/disk-encryption.md`.

### At-rest encryption

The DB cluster, uploads, audit logs, Redis data, and backup archives can be placed on a LUKS2-encrypted volume (auto-unlocked at boot via Tang/Clevis NBDE). Provisioning script: `scripts/setup-luks-nbde.sh`. Full runbook including data migration and rollback: `docs/security/disk-encryption.md`.

## Using a Custom Frontend

The backend is a REST API served at `/api/v1/`. Interactive API docs are available at `/docs` (disabled in production by default; set `API_DOCS_ENABLED=true` to enable).

To use your own frontend:

1. Point your frontend at the API. The default frontend uses:

   ```typescript
   export const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'
   ```

   If your frontend is on a different domain, set `CORS_ORIGINS` in `.env.prod` to include it.

2. Update the nginx config to proxy to your frontend instead of the built-in one. In `docker-compose.prod.yml`, the nginx service uses environment variables:

   ```yaml
   environment:
     - FRONTEND_BACKEND=http://your-frontend:80
   ```

   Or remove the `frontend` service entirely and serve your frontend separately, proxying only `/api/` to the L30 backend.

3. Set `FRONTEND_URL` to your frontend's public URL. The backend uses this to generate links in emails and notifications.

## Frontend Route Convention

The backend generates URLs for emails, notifications, and redirects using route patterns defined in `backend/app/core/frontend_routes.py`. These are the default routes:

| Route | Default Path | Used For |
|-------|-------------|----------|
| `catalog` | `/catalog` | Category browsing links in emails |
| `catalog_item` | `/catalog/{id}` | Direct item links |
| `account` | `/account` | Account page links |
| `account_holds` | `/my-account/holds` | Hold-ready notifications |
| `account_checkouts` | `/my-account/checkouts` | Checkout reminder emails |
| `reset_password` | `/reset-password` | Password reset emails |
| `verify_email` | `/verify-email` | Email verification links |
| `events` | `/events` | Event notification links |
| `rooms` | `/rooms` | Room booking links |
| `unsubscribe` | `/unsubscribe` | Email unsubscribe links |
| `newsletter_confirm` | `/newsletter/confirm` | Newsletter double opt-in |

If your frontend uses these same paths, everything works out of the box. If your frontend uses different paths, override them with environment variables:

```bash
ROUTE_CATALOG=/browse
ROUTE_CATALOG_ITEM=/browse/{id}
ROUTE_ACCOUNT=/my-account
ROUTE_RESET_PASSWORD=/forgot-password
ROUTE_VERIFY_EMAIL=/confirm-email
```

Every route has a corresponding `ROUTE_*` env var. See `backend/app/core/frontend_routes.py` for the full list.

## Email Branding

Outgoing emails use the `LIBRARY_NAME`, `FROM_EMAIL`, and `FRONTEND_URL` values from your environment.

Email templates are in `backend/app/templates/email/`. The current templates cover purchase order workflows (approval, submission, rejection). If you need deeper customization, edit those HTML templates directly.

The backend builds all email links using the frontend route configuration described above, so setting `FRONTEND_URL` and any necessary `ROUTE_*` overrides is usually sufficient.

## License

L30 is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).
If you modify the source code and make it available over a network, you must
publish your modifications under the same license. Running unmodified pre-built
images does not trigger this requirement. See the LICENSE file for details.

## Security Checklist

Before going live:

- [ ] Generate unique values for `SECRET_KEY`, `JWT_SECRET_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`, and `PII_ENCRYPTION_KEY`. Never reuse the example values. (The `setup.sh` script does this automatically.)
- [ ] Set `PII_ENCRYPTION_ENABLED=true` (required for patron data protection).
- [ ] Set `DEBUG=false` and `API_DOCS_ENABLED=false`.
- [ ] Set `CORS_ORIGINS` to only your domain(s). Do not use `*`.
- [ ] Configure SSL termination on your reverse proxy. The L30 nginx container listens on HTTP (port 80) and expects a host-level proxy to handle TLS.
- [ ] Firewall: only expose ports 22 (SSH), 80, and 443. The internal ports (5432 for Postgres, 6379 for Redis, 8081 for the app) bind to 127.0.0.1 and should never be public.
- [ ] Set `TRUSTED_HOSTS` to your domain(s).
- [ ] Remove or change all `TEST_PASSWORD_*` values. Those are for development only. The entrypoint only seeds test accounts when `ENVIRONMENT != production`.
- [ ] Set up log rotation. Docker JSON log driver is configured with size limits (100MB/10 files for backend, 50MB/5 files for Redis), but monitor disk usage.
- [ ] Consider enabling Sentry (`SENTRY_DSN`) for production error tracking.
