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
    # Edit .env — fill in the TENANT CONFIGURATION section and required secrets

    # Start all services
    docker compose up -d

    # Verify
    curl http://localhost:8000/health    # Backend API
    open http://localhost:8080            # Frontend app

All five containers should be healthy within 60 seconds: database, redis, backend, frontend, nginx.

## Environment Variables

`.env.example` contains all configuration with sensible defaults for local development.

Required (have defaults that work locally):
- `DATABASE_URL`: PostgreSQL connection string (points to Docker container)
- `REDIS_URL`: Redis connection string (points to Docker container)
- `SECRET_KEY`: JWT signing key (default provided, change in production)

Tenant configuration (set these for your library):
- `LIBRARY_FULL_NAME`: Your library's formal name
- `LIBRARY_CODE`: Short code (e.g., "MPL")
- `LIBRARY_EMAIL`: Contact email
- `LIBRARY_PHONE`: Contact phone
- `LIBRARY_DOMAIN`: Your domain
- `FROM_EMAIL`: Sender email for notifications

Optional (features degrade gracefully without these):
- `SENTRY_DSN` / `VITE_SENTRY_DSN`: Error tracking. Without it, errors go to console only.
- `SENDGRID_API_KEY`: Email delivery. Without it, emails are logged but not sent.
- `OPENAI_API_KEY`: AI features (semantic search, etc.). Without it, AI features are disabled.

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

Test account passwords are configured via `TEST_PASSWORD_*` environment variables in `.env`. See `.env.example` for defaults.

| Role | Email | Access Level |
|------|-------|-------------|
| Director | director@example.com | Full admin + sensitive operations |
| Admin | admin@example.com | Administrative functions |
| Staff | staff@example.com | Staff tools and patron management |
| Patron | patron@example.com | Patron-facing features |

Actual test emails depend on your seed data configuration.

## Useful Commands

    # Logs
    docker compose logs -f backend     # API request/response logs
    docker compose logs -f frontend    # Build and serve logs
    docker compose logs -f nginx       # Request routing logs
    docker compose logs -f database    # PostgreSQL logs (slow queries >500ms)

    # Database access
    docker compose exec database psql -U l30 l30_library

    # Run backend tests
    docker compose exec backend pytest -v

    # Run frontend unit tests
    docker compose exec frontend npm test

    # Run frontend e2e tests (Playwright)
    npx playwright test

    # Rebuild after code changes
    docker compose up -d --build backend   # Backend only
    docker compose up -d --build frontend  # Frontend only
    docker compose up -d --build           # Everything

## Production vs Local

Production uses `docker-compose.prod.yml` with:
- Pinned container names (`l30-backend`, `l30-frontend`, etc.)
- Pinned volume names (`l30_postgres_data`, etc.)
- Resource limits and security settings
- Host nginx proxies your domain to container port 8080

Do not use `docker-compose.prod.yml` for local development. The default `docker-compose.yml` is configured for local use.
