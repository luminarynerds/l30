# L30 Library System

L30 is an open-source Integrated Library System (ILS) for small and medium
libraries. Patron accounts, circulation, catalog, events, reading programs,
and more -- packaged as Docker containers that any library can run.

Licensed under AGPL-3.0. Live demo at [l30.org](https://l30.org).

## What is in this repository

- **Backend API** (`backend/`): FastAPI + SQLAlchemy + PostgreSQL + Redis.
- **Frontend app** (`frontend/`): React + Vite + Tailwind.
- **Ops config** (`docker-compose.yml`, `nginx/`): containerized production-style runtime.

## Documentation

Start with the [documentation guide](docs/README.md) to find material for
developers, library staff, administrators, and operators.

## Quick Start for Other Libraries

Want to run your own instance? You do not need the source code. Download
three files and run the setup script:

```bash
mkdir -p /opt/l30 && cd /opt/l30
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/docker-compose.dist.yml
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/.env.dist
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/setup.sh
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/branding.json.example
chmod +x setup.sh
./setup.sh
docker compose -f docker-compose.dist.yml up -d --build
```

The setup script generates secrets, asks for your library name and domain,
and creates your configuration files. The first `up --build` compiles the
backend and frontend images from this repo (10-20 minutes on a small VPS);
later restarts reuse them.

For detailed instructions, see [INSTALL.md](INSTALL.md) (for non-technical
librarians) or [SELF_HOSTING.md](SELF_HOSTING.md) (for sysadmins).

## Quick start (development)

### Prerequisites

- Docker 20.10+
- Docker Compose v2 (`docker compose`)
- Git

### 1) Clone and configure environment

```bash
git clone https://github.com/luminarynerds/l30.git
cd l30
./setup.sh
cp .env .env.prod
```

> `docker-compose.yml` loads backend variables from `.env.prod`. `./setup.sh`
> generates `.env` from `.env.dist` with secrets auto-generated; copy it to
> `.env.prod` for this compose file to pick up. (`.env.example` is a stub,
> not a working config -- don't use it.)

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
- License: AGPL-3.0
- Last updated: August 2026
