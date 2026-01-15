# LSC Library System

A comprehensive Integrated Library System (ILS) for managing library operations including circulation, acquisitions, learning, and governance.

## 🎯 Features

- **Patron Management** - User accounts, profiles, reading history
- **Catalog Search** - Full-text search with faceted filtering
- **Circulation** - Checkouts, holds, renewals, returns
- **Fine Management** - Automatic fine calculation, payment tracking
- **Learning** - Courses, lessons, reading programs, certifications
- **Staff Tools** - Dashboard, inventory management, patron management
- **Reporting** - Analytics, circulation statistics, financial reports
- **Board Governance** - Meeting management, minutes, voting
- **Accessibility** - WCAG 2.1 AA compliance, inclusive design

## 📚 Documentation

- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Step-by-step production deployment guide
- **[SECURITY.md](./SECURITY.md)** - Security practices, incident response, compliance
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design, database schema, API documentation
- **[MONITORING.md](./MONITORING.md)** - Error tracking, structured logging, performance monitoring
- **[RUNBOOKS.md](./RUNBOOKS.md)** - Operational quick reference, troubleshooting, emergency procedures

## 🚀 Quick Start (Development)

### Prerequisites
- Docker 20.10+ and Docker Compose 1.29+
- Python 3.11+ (for backend)
- Node.js 20+ (for frontend)

### Local Development Setup

```bash
# Clone repository
git clone https://github.com/luminarynerds/lsc.git
cd lsc

# Create .env from example
cp .env.example .env

# Start services
docker-compose up -d

# Backend is at http://localhost:8000
# Frontend is at http://localhost:80
# API docs: http://localhost:8000/docs
```

### Backend Development

```bash
cd backend

# Install dependencies
pip install -e ".[dev]"

# Run tests
pytest tests/ -v --cov=app

# Run type checking
mypy app

# Start development server (auto-reload)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## 🏗️ Tech Stack

**Backend:**
- FastAPI 0.109+ (async)
- PostgreSQL 16 + pgvector
- SQLAlchemy 2.0+ (async ORM)
- Redis 7 (caching)
- Pydantic v2 (validation)

**Frontend:**
- React 18.3
- Vite 5.4 (build tool)
- React Router v6 (routing)
- React Query (data fetching)
- Tailwind CSS 3.4

**Infrastructure:**
- Docker + Docker Compose
- Nginx (reverse proxy)
- GitHub Actions (CI/CD)

## 🔐 Security

**Key Features:**
- JWT authentication with refresh tokens
- bcrypt password hashing
- Account lockout after failed attempts
- Rate limiting on sensitive endpoints
- HTTPS/TLS enforced in production
- Secrets managed via environment variables
- Regular security audits

See [SECURITY.md](./SECURITY.md) for detailed security documentation.

## 📊 Database

**39 Tables** organized by domain:
- Users & Roles
- Catalog & Inventory
- Circulation (Checkouts, Holds, Fines)
- Acquisitions (Purchase Orders, Vendors)
- Learning Content (Courses, Lessons, Programs)
- Governance (Board Members, Meetings, Votes)

See [ARCHITECTURE.md](./ARCHITECTURE.md) for complete schema.

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest tests/ -v --cov=app --cov-report=html

# Frontend tests
cd frontend
npm test

# Test coverage reports
# Backend: backend/htmlcov/index.html
# Frontend: frontend/coverage/index.html
```

**Current Coverage:**
- Backend: 70%+ (target)
- Frontend: 50%+ (target)

## 📈 CI/CD Pipeline

Automated on every push:
- ✅ Backend tests (pytest)
- ✅ Frontend build & tests
- ✅ Linting (flake8, eslint)
- ✅ Type checking (mypy)
- ✅ Security scanning (pip-audit, bandit, trufflehog)
- ✅ Coverage reporting

See `.github/workflows/` for pipeline configuration.

## 🚢 Deployment

**Prerequisites:**
- PostgreSQL 16 server
- Docker & Docker Compose
- Sentry account (error tracking)
- SendGrid account (email)

**Quick Deploy:**
```bash
# See DEPLOYMENT.md for complete guide
cp .env.example .env.production
# Edit .env.production with your values
docker-compose -f docker-compose.yml up -d
```

## 🐛 Troubleshooting

For common issues and solutions, see [RUNBOOKS.md](./RUNBOOKS.md):
- Service health checks
- Emergency procedures
- Database operations
- Performance troubleshooting
- Log analysis

## 📞 Support

- **Issues:** https://github.com/luminarynerds/lsc/issues
- **Security:** security@littleschitt.com
- **Documentation:** See links above

## 📝 License

[Your License Here]

## 👥 Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes and run tests
3. Commit with descriptive message
4. Push to remote and create pull request
5. Ensure CI/CD passes
6. Request code review

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed guidelines.

---

**Version:** 1.0.0
**Last Updated:** January 15, 2026
**Status:** Production Ready ✅

