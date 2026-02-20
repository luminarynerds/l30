# Development Setup

This setup is validated against the current repository layout (`backend/`, `frontend/`, `docker-compose.yml`).

## Prerequisites

- Docker 20.10+
- Docker Compose v2 (`docker compose`)
- Python 3.11+
- Node.js 20+
- Git

## Option A: Run full stack with Docker (recommended first run)

```bash
git clone https://github.com/luminarynerds/lsc.git
cd lsc
cp .env.example .env.prod
docker compose up -d --build
```

Verify:

```bash
docker compose ps
curl -f http://localhost:8000/health
curl -I http://localhost:8080/
```

## Option B: Run backend/frontend directly for development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend local URL: `http://localhost:5173`

## Test commands

```bash
# backend tests
cd backend && pytest tests/ -q

# frontend tests
cd frontend && npm test -- --run
```

## Known gotchas (tribal knowledge)

- The backend container loads `.env.prod`, not `.env`.
- If database/redis credentials are changed in `.env.prod`, recreate containers so dependent services pick up new values.
- Some API routes are lazily imported at startup; always verify with running `/docs` before declaring endpoint docs complete.

**Last reviewed:** 2026-02-20
