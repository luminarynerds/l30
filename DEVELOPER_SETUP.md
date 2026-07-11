<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Developer Setup

Get the L30 library system running locally for code review and testing.

## Prerequisites

- Docker Compose v2+
- Git
- (Optional) Node 18+ and Python 3.11+ for running outside Docker

## Quick Start

    # Clone
    git clone git@github.com:luminarynerds/l30.git
    cd l30

    # Configure environment
    cp .env.example .env

    # Start all services
    docker compose up -d

    # Verify
    curl http://localhost:8000/health    # Backend API
    open http://localhost:8080            # Frontend app

All five containers should be healthy within 60 seconds: database, redis, l30-backend, frontend, nginx.

## Environment Variables

.env.example contains all configuration with sensible defaults for local development.

Required (have defaults that work locally):
- DATABASE_URL: PostgreSQL connection string (points to Docker container)
- REDIS_URL: Redis connection string (points to Docker container)
- SECRET_KEY: JWT signing key (default provided, change in production)

Optional (features degrade gracefully without these):
- SENTRY_DSN / VITE_SENTRY_DSN: Error tracking. Without it, errors go to console only.
- SENDGRID_API_KEY: Email delivery. Without it, emails are logged but not sent.
- OPENAI_API_KEY: AI features (semantic search, etc.). Without it, AI features are disabled.

Most of the application works without any third-party credentials.

## Seed Data

The database is seeded automatically on first run. The seed data includes:

- 36 user accounts across all role types
- 78 catalog items (books, audiobooks, comics) with real Open Library cover images
- 141 checkouts with return history
- 6 book clubs with members and meeting history
- 8 announcements (active and upcoming)
- 8 rooms with 33 reservations
- 12 upcoming events with registrations
- 2 indie authors with 6 ebooks
- 12 achievements and user stats
- 6 learning paths
- Staff picks lists with curated selections

## Test Accounts

All test accounts use the password: Patron@LSC2026!

| Role | Email | Access Level |
|------|-------|-------------|
| Director | director@yourlibrary.org | Full admin + sensitive operations |
| Admin | admin@yourlibrary.org | Administrative functions |
| Staff | staff@yourlibrary.org | Staff tools and patron management |
| Patron | elena.vasquez@yourlibrary.org | Patron-facing features |
| Child | yuki.sato@yourlibrary.org | Age-restricted patron account |

Additional patron accounts: marcus.chen@, priya.sharma@, jamal.washington@, sophie.dubois@ (all @yourlibrary.org).

The email domain for seed accounts comes from `EMAIL_DOMAIN` in your `.env` file.
In the L30 production instance, this is `l30.org`.

## Useful Commands

    # Logs
    docker compose logs -f l30-backend # API request/response logs
    docker compose logs -f frontend    # Build and serve logs
    docker compose logs -f nginx       # Request routing logs
    docker compose logs -f database    # PostgreSQL logs (slow queries >500ms)

    # Database access
    docker compose exec database psql -U l30 l30_library

    # Run backend tests
    docker compose exec l30-backend pytest -v

    # Run frontend unit tests
    docker compose exec frontend npm test

    # Run frontend e2e tests (Playwright)
    npx playwright test

    # Rebuild after code changes
    docker compose up -d --build l30-backend  # Backend only
    docker compose up -d --build frontend  # Frontend only
    docker compose up -d --build           # Everything

## Production vs Local

Self-hosted installs use docker-compose.dist.yml (builds from source; see
INSTALL.md). The reference l30.org deployment layers docker-compose.prod.yml
on top, which is operator-specific and not part of a fresh install. Both configure:
- Pinned container names (l30-backend, l30-frontend, etc.)
- Pinned volume names (l30_postgres_data, etc.)
- Resource limits and security settings
- Host nginx on the server proxies the public domain to container port 8081

Do not use docker-compose.prod.yml for local development. The default docker-compose.yml is configured for local use.

## Branding

Library identity (name, domain, contact info, colors) is configured in
`branding.json`. Copy `branding.json.example` to get started:

```
cp branding.json.example branding.json
```

The frontend reads branding values at build time. The backend reads
`LIBRARY_NAME`, `FROM_EMAIL`, `FRONTEND_URL`, and `EMAIL_DOMAIN` from
environment variables in `.env`.

## Primary Domain

The L30 production site is at l30.org. A second domain (librarians.cloud)
also resolves to the same application, left over from testing. Other
instances will use whatever domain is configured in `DOMAIN` and
`FRONTEND_URL`.

## Repository

git@github.com:luminarynerds/l30.git - main branch
