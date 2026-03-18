# L30 Library System

L30 is a full-stack Integrated Library System (ILS) with patron, staff, and operations workflows. Live at [littleschitt.com](https://littleschitt.com).

## What is in this repository

- **Backend API** (`backend/`): FastAPI + SQLAlchemy + PostgreSQL + Redis.
- **Frontend app** (`frontend/`): React + Vite + Tailwind.
- **Ops config** (`docker-compose.yml`, `nginx/`): containerized production-style runtime.

## Quick start

### Prerequisites

- Docker 20.10+
- Docker Compose v2 (`docker compose`)
- Git

### 1) Clone and configure environment

```bash
git clone https://github.com/luminarynerds/l30.git
cd l30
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
curl -I http://localhost:8081/
```

### 4) Access local endpoints

- Backend API health: `http://localhost:8000/health`
- Backend OpenAPI docs: `http://localhost:8000/docs`
- Frontend via reverse proxy: `http://localhost:8081`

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

## Status

- Version: `0.1.0`
- Last updated: March 2026
