# LSC Library System

LSC is a full-stack Integrated Library System (ILS) with patron, staff, and operations workflows.

## What is in this repository

- **Backend API** (`backend/`): FastAPI + SQLAlchemy + PostgreSQL + Redis.
- **Frontend app** (`frontend/`): React + Vite + Tailwind.
- **Ops config** (`docker-compose.yml`, `nginx/`): containerized production-style runtime.
- **Documentation** (`docs/`): architecture, API, setup, and runbooks.

## Quick start (works with current compose config)

### Prerequisites

- Docker 20.10+
- Docker Compose v2 (`docker compose`)
- Git

### 1) Clone and configure environment

```bash
git clone https://github.com/luminarynerds/lsc.git
cd lsc
cp .env.example .env.prod
```

> `docker-compose.yml` loads backend variables from `.env.prod`.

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

## Documentation map

- Start here: [`docs/README.md`](docs/README.md)
- Setup: [`docs/development/setup.md`](docs/development/setup.md)
- API docs: [`docs/api/README.md`](docs/api/README.md)
- Architecture: [`docs/architecture/overview.md`](docs/architecture/overview.md)
- Deployment: [`docs/operations/DEPLOYMENT.md`](docs/operations/DEPLOYMENT.md)
- Runbooks: [`docs/operations/RUNBOOKS.md`](docs/operations/RUNBOOKS.md)
- Environment variables: [`docs/operations/ENVIRONMENT_VARIABLES.md`](docs/operations/ENVIRONMENT_VARIABLES.md)

## Status

- Version: `0.1.0`
- Documentation refresh: February 2026
