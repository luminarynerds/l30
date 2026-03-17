# L30 — Open-Source Integrated Library System

L30 is a full-stack Integrated Library System (ILS) with patron, staff, and operations workflows. It is designed to be forked and configured for any library.

## What is in this repository

- **Backend API** (`backend/`): FastAPI + SQLAlchemy + PostgreSQL + Redis.
- **Frontend app** (`frontend/`): React + Vite + Tailwind.
- **Ops config** (`docker-compose.yml`, `nginx/`): containerized production-style runtime.
- **Documentation** (`docs/`): architecture, plans, and guides.

## Quick start

### Prerequisites

- Docker 20.10+
- Docker Compose v2 (`docker compose`)
- Git

### 1) Clone and configure environment

```bash
git clone https://github.com/luminarynerds/l30.git
cd l30
cp .env.example .env
```

Edit `.env` and set at minimum the **Tenant Configuration** section (library name, email, domain, etc.) and required secrets (`SECRET_KEY`, `DATABASE_URL`).

### 2) Start the stack

```bash
docker compose up -d --build
```

### 3) Verify services

```bash
docker compose ps
curl -f http://localhost:8000/health
curl -I http://localhost:8080/
```

### 4) Access local endpoints

- Backend API health: `http://localhost:8000/health`
- Backend OpenAPI docs: `http://localhost:8000/docs`
- Frontend via reverse proxy: `http://localhost:8080`

## Local developer workflow (without Docker)

### Backend

```bash
cd backend
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite default URL is `http://localhost:5173`.

## Documentation

- Developer setup: [`DEVELOPER_SETUP.md`](DEVELOPER_SETUP.md)
- Architecture: [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Known issues: [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md)
- Forking guide: [`FORKING.md`](FORKING.md)
- Backend docs: [`backend/docs/INDEX.md`](backend/docs/INDEX.md)
- Plans & decisions: [`docs/plans/`](docs/plans/)

## Forking

L30 is designed to be forked for your library. See [`FORKING.md`](FORKING.md) for a step-by-step guide covering:

- Tenant configuration (library name, branding, contact info)
- Theme customization
- Seed data
- Deployment

## Status

- Version: `0.1.0`
