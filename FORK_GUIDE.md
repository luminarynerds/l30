# Fork Guide

How to fork LSC and run it as a different library's backend.

## Quick start

1. Fork and clone the repo
2. Copy `.env.example` to `.env.prod` and set your values (see below)
3. `docker compose up -d --build`
4. Access the API at `http://localhost:8000/docs`

## Step 1: Set branding environment variables

These override the defaults in `backend/app/core/branding.py`. Add them to
your `.env.prod`:

```env
# Your library's identity
PRODUCT_NAME=Springfield Public Library
PRODUCT_SLUG=springfield-library
PRODUCT_FULL_NAME=Springfield Public Library System
PRODUCT_TAGLINE=Books and Beyond
ORG_NAME=Springfield Public Library
ORG_SLUG=springfield

# Your domain and contact
PRODUCT_URL=https://springfieldlibrary.org
SUPPORT_EMAIL=help@springfieldlibrary.org
DOCS_URL=https://springfieldlibrary.org/docs

# API metadata (shown on /docs and /redoc)
API_TITLE=Springfield Library API
API_DESCRIPTION=Springfield Public Library management system
API_VERSION=1.0.0
```

## Step 2: Set core config environment variables

These are in `backend/app/core/config.py` — all have env var aliases:

```env
FRONTEND_URL=https://springfieldlibrary.org
PUBLIC_API_BASE_URL=https://springfieldlibrary.org
FROM_EMAIL=noreply@springfieldlibrary.org
EMAIL_DOMAIN=springfieldlibrary.org
CORS_ORIGINS=https://springfieldlibrary.org
```

## Step 3: Set secrets (required)

Generate unique values — never reuse the examples:

```bash
# Generate secrets
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

```env
SECRET_KEY=<generate>
JWT_SECRET=<generate>
DB_PASSWORD=<generate>
REDIS_PASSWORD=<generate>
```

## Step 4: Initialize the database

The backend uses SQLAlchemy models with `metadata.create_all`. On first boot
with a fresh PostgreSQL database, the schema is created automatically. No
Alembic migration history is required.

If you want seed data for testing, the seed scripts are in
`backend/app/seeds/` and `backend/scripts/seed_*.py`. These contain
Little Schitt Creek-specific test data — you'll want to write your own or
edit them for your library.

## Step 5: Disable modules you don't need

Open `backend/app/api/v1/registry.py`. The `register_all_routers()` function
at the bottom lists every router group. Comment out any you don't want:

```python
def register_all_routers(app: FastAPI) -> None:
    # Core — keep these
    register_auth_routers(app)
    register_catalog_routers(app)
    register_circulation_routers(app)
    register_admin_routers(app)

    # Optional — comment out what you don't need
    # register_indie_platform_routers(app)      # Indie author publishing
    # register_legal_routers(app)               # Legal resources
    # register_wellness_routers(app)            # Perfectionism antidotes
    # register_ai_routers(app)                  # AI library agents
    ...
```

The lazy import system means commented-out routers are never loaded, so this
also improves startup time.

## Step 6: Build your frontend

The backend is a pure JSON REST API. It doesn't serve or depend on any
specific frontend. You can build a new frontend in any framework.

### Generate typed API bindings

The backend auto-generates an OpenAPI spec. From the existing frontend:

```bash
cd frontend
npm run api:generate-spec   # generates backend/openapi.json
npm run api:generate-types  # generates src/api/generated/schema.d.ts
```

Or fetch the spec directly from a running backend:

```bash
curl http://localhost:8000/openapi.json > openapi.json
```

### Authentication

Standard JWT Bearer tokens. Call `POST /api/v1/auth/login` with credentials,
get back an access token, send it as `Authorization: Bearer <token>` on
subsequent requests.

### Frontend route configuration

Backend services send emails and notifications containing links to the
frontend. These routes are centralized in `backend/app/core/frontend_routes.py`
and all default to paths matching the original frontend.

If your new frontend uses different routes, override them via environment
variables:

```env
# Example: your frontend uses /dashboard instead of /my-account
ROUTE_ACCOUNT_CHECKOUTS=/dashboard/checkouts
ROUTE_ACCOUNT_HOLDS=/dashboard/holds
ROUTE_ACCOUNT_FINES=/dashboard/fines
```

All available route overrides are defined as `ROUTE_*` variables in
`backend/app/core/frontend_routes.py`.

## Step 7: Optional integrations

These are all disabled by default or configured via env vars:

| Integration | Env vars | Notes |
|------------|----------|-------|
| SIP2 self-checkout | `SIP2_ENABLED`, `SIP2_INSTITUTION_ID`, `SIP2_LIBRARY_NAME` | Protocol for self-checkout machines |
| Z39.50 cataloging | `Z3950_LOC_HOST`, `Z3950_OCLC_HOST` | Copy cataloging from LOC/WorldCat |
| OverDrive | `OVERDRIVE_*` | Digital lending integration |
| SendGrid email | `SENDGRID_API_KEY` | Transactional email delivery |
| Twilio SMS | `TWILIO_*` | SMS notifications |
| Sentry | `SENTRY_DSN` | Error tracking |
| Ollama AI | `OLLAMA_BASE_URL` | Local LLM for AI features |
| S3 storage | `STORAGE_BACKEND=s3`, `S3_BUCKET`, etc. | File uploads (default is local) |
| PII encryption | `PII_ENCRYPTION_ENABLED=true`, `PII_ENCRYPTION_KEY` | Required in production |

## Files you should know about

| File | Purpose |
|------|---------|
| `backend/app/core/branding.py` | Library name, slug, URLs — all env-overridable |
| `backend/app/core/config.py` | Core settings (DB, Redis, email, CORS, etc.) |
| `backend/app/core/frontend_routes.py` | Frontend URL paths used in emails/notifications |
| `backend/app/core/urls_config.py` | External service URLs (LOC, VIAF, etc.) |
| `backend/app/api/v1/registry.py` | Router registration — enable/disable modules here |
| `.env.example` | Complete env var reference (468 lines, well-documented) |
| `docker-compose.yml` | Production Docker configuration |

## What you can ignore

- `frontend/` — Replace entirely with your own
- `training/` — Staff training docs specific to Little Schitt Creek
- `scripts/seed_*.py` — Test data specific to the original library
- `public/` — Marketing pages for the original site
- `docs/` — Useful for architecture reference, but content is LSC-specific
