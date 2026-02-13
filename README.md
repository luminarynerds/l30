# LSC Library System

A comprehensive Integrated Library System (ILS) for managing library operations.

**Core Purpose:**
Helps libraries manage books, patrons, and operations in one system.

---

## Features

### For Patrons
- **Patron Management** — Create accounts, save favorites, track reading history
- **Catalog Search** — Find books with filtering by type, author, subject
- **Borrowing** — Check out books, place holds, renew items, return books
- **Learning** — Take courses, complete reading programs, earn certificates

### For Staff
- **Staff Dashboard** — View system health and key metrics
- **Inventory Management** — Track books and materials
- **Patron Management** — Manage patron accounts and settings
- **Analytics** — View circulation stats and financial reports

### For Leadership
- **Board Governance** — Schedule meetings, record minutes, track votes
- **Fine Management** — Set fees, track payments, manage overdue items
- **Reporting** — Generate financial and operational reports
- **Compliance** — Meet WCAG 2.1 AA accessibility standards

---

## Documentation

All documentation is in the `/docs/` directory.

### Start Here (Pick Your Role)

**I'm new to the project:**
1. [Getting Started Guide](/docs/guides/getting-started.md) — Set up your computer
2. [Quick Reference](/docs/guides/quick-reference.md) — Common commands
3. [Architecture Overview](/docs/architecture/overview.md) — How the system works

**I'm a developer:**
- [Development Setup](/docs/development/setup.md) — Environment setup
- [Backend Architecture](/docs/architecture/backend.md) — API structure
- [Frontend Architecture](/docs/architecture/frontend.md) — React patterns
- [Testing Guide](/docs/development/testing.md) — Writing tests
- [Learning Journeys Walkthrough](/docs/guides/LEARNING_JOURNEYS_WALKTHROUGH.md) — Understand the system through patron personas

**I'm running this in production:**
- [Deployment Guide](/docs/operations/DEPLOYMENT.md) — Deploy to production
- [Runbooks](/docs/operations/RUNBOOKS.md) — Fix problems fast
- [Monitoring](/docs/operations/monitoring/) — Watch system health
- [Backup & Recovery](/docs/operations/backup/) — Protect your data

**I handle security:**
- [Security Overview](/docs/security/overview.md) — Security architecture
- [Incident Response](/docs/security/incident-response.md) — Handle security issues

### See Everything

Full documentation: [/docs/README.md](/docs/README.md)

Historical notes archive: [/docs/archive/engineering-notes/](/docs/archive/engineering-notes/)

---

## Quick Start (Development)

### What You Need

**Must have:**
- Docker 20.10 or later
- Docker Compose 1.29 or later
- Git

**Optional (for direct backend/frontend work):**
- Python 3.11+ for backend
- Node.js 20+ for frontend

### Supported Versions

**Node.js:**
- Required: Node.js 20 or newer (20 LTS recommended)
- All CI/CD workflows use Node 20
- Earlier versions (18 and below) are not supported

**Python:**
- Required: Python 3.11 or newer
- Production runs Python 3.11

### Get Started in 3 Steps

**Step 1: Clone and configure**

```bash
git clone https://github.com/luminarynerds/lsc.git
cd lsc
cp .env.example .env
```

**Step 2: Start services**

```bash
docker-compose up -d
```

**Step 3: Seed demo data (optional but recommended)**

```bash
cd backend
python scripts/seed_learning_journeys.py  # Create 3 educational patron profiles
python scripts/seed_all_item_types.py     # Create catalog items (18 types)
```

**Step 4: Verify**

- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs
- Frontend: http://localhost:80

**Step 5: Explore (after seeding)**

```bash
# Interactive exploration of demo data
python debug_seeded_data.py --learn
```

---

### Backend Development

Work on backend code:

```bash
cd backend
pip install -e ".[dev]"
pytest tests/ -v --cov=app
uvicorn app.main:app --reload
```

---

### Frontend Development

Work on frontend code:

```bash
cd frontend
npm install
npm run dev
```

---

## Tech Stack

### Backend
- FastAPI — Web server
- PostgreSQL — Database
- SQLAlchemy — Database connector
- Redis — Caching
- Pydantic — Data validation

### Frontend
- React — User interface
- Vite — Build tool
- Tailwind CSS — Styling
- React Router — Page navigation

### Infrastructure
- Docker — Containerization
- Nginx — Reverse proxy
- GitHub Actions — Automated testing

---

## Security

**What we protect:**
- User passwords (bcrypt hashing)
- API tokens (JWT with refresh)
- Admin accounts (lockout after failed attempts)
- Sensitive endpoints (rate limiting)
- Production data (HTTPS/TLS)

**See also:** [Security documentation](/docs/security/overview.md)

---

## Database

**39 tables** organized by function:
- User accounts & roles
- Books & inventory
- Checkouts & holds
- Purchase orders
- Courses & lessons
- Meetings & voting

---

## Testing

**Run tests locally:**

Backend:
```bash
cd backend
pytest tests/ -v --cov=app
```

Frontend:
```bash
cd frontend
npm test
```

---

## CI/CD

Tests run automatically when you push code:
- Backend tests
- Frontend tests
- Code style checks
- Type checking
- Security scans

---

## Deployment

**What you need:**
- PostgreSQL 16
- Docker & Docker Compose
- Sentry account (errors)
- SendGrid account (email)

**Deploy:**
```bash
cp .env.example .env.production
# Edit values in .env.production
docker-compose up -d
```

**More details:** [Deployment Guide](/docs/operations/DEPLOYMENT.md)

## Troubleshooting

For common issues and solutions:
- **[Troubleshooting Guide](/docs/guides/troubleshooting.md)** - Common problems and solutions
- **[Runbooks](/docs/operations/RUNBOOKS.md)** - Emergency procedures and operations
- **[Quick Reference](/docs/guides/quick-reference.md)** - Command cheatsheet

## Support

- **Issues:** https://github.com/luminarynerds/lsc/issues
- **Security:** security@littleschitt.com
- **Documentation:** See links above

## License

MIT License

## Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes and run tests
3. Commit with descriptive message
4. Push to remote and create pull request
5. Ensure CI/CD passes
6. Request code review

See [CONTRIBUTING.md](./docs/development/CONTRIBUTING.md) for detailed guidelines.

---

**Version:** 0.1.0
**Last Updated:** January 15, 2026
**Status:** Production Ready

