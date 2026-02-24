# Quick Reference Guide

A comprehensive quick reference for common commands and workflows in the LSC Library System.

## Table of Contents

- [Docker Commands](#docker-commands)
- [Database Commands](#database-commands)
- [Backend Commands](#backend-commands)
- [Frontend Commands](#frontend-commands)
- [Git Workflow](#git-workflow)
- [Debugging Tips](#debugging-tips)

## Docker Commands

### Starting and Stopping Services

```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d backend

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: Deletes data)
docker-compose down -v

# Restart all services
docker-compose restart

# Restart specific service
docker-compose restart backend
```

### Building and Rebuilding

```bash
# Build all services
docker-compose build

# Build specific service
docker-compose build backend

# Rebuild and restart all services
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build frontend

# Force rebuild (no cache)
docker-compose build --no-cache
```

### Viewing Logs

```bash
# View all logs (follow mode)
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f database
docker-compose logs -f redis
docker-compose logs -f frontend

# View last 100 lines
docker-compose logs --tail=100 backend

# View logs with timestamps
docker-compose logs -f -t backend
```

### Checking Service Status

```bash
# List running containers
docker-compose ps

# Check service health
docker-compose ps
docker inspect lsc-backend --format='{{.State.Health.Status}}'

# View resource usage
docker stats

# View specific container stats
docker stats lsc-backend lsc-database
```

### Accessing Containers

```bash
# Access backend container shell
docker exec -it lsc-backend bash

# Access database container shell
docker exec -it lsc-database bash

# Access frontend container shell
docker exec -it lsc-frontend sh

# Run command in container without entering
docker exec lsc-backend pytest tests/ -v

# Access container as root (if needed)
docker exec -it -u root lsc-backend bash
```

### Cleaning Up

```bash
# Remove stopped containers
docker-compose rm

# Remove unused images
docker image prune

# Remove unused volumes
docker volume prune

# Remove everything (careful!)
docker system prune -a --volumes
```

## Database Commands

### Alembic Migrations

```bash
# Access backend container first
docker exec -it lsc-backend bash

# Run all migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1

# Rollback to specific revision
alembic downgrade <revision_id>

# Check current migration version
alembic current

# View migration history
alembic history

# Create new migration (auto-generate)
alembic revision --autogenerate -m "Description of changes"

# Create empty migration
alembic revision -m "Description"

# Show SQL that would be executed
alembic upgrade head --sql
```

### Direct Database Access

```bash
# Access PostgreSQL shell
docker exec -it lsc-database psql -U lsc -d lsc_library

# Run SQL file
docker exec -i lsc-database psql -U lsc -d lsc_library < schema.sql

# Execute SQL command directly
docker exec -it lsc-database psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM users;"

# List all tables
docker exec -it lsc-database psql -U lsc -d lsc_library -c "\dt"

# Describe table structure
docker exec -it lsc-database psql -U lsc -d lsc_library -c "\d users"
```

### Database Backup and Restore

```bash
# Create backup
docker exec lsc-database pg_dump -U lsc lsc_library > backup_$(date +%Y%m%d_%H%M%S).sql

# Create compressed backup
docker exec lsc-database pg_dump -U lsc lsc_library | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Restore from backup
docker exec -i lsc-database psql -U lsc -d lsc_library < backup.sql

# Restore from compressed backup
gunzip < backup.sql.gz | docker exec -i lsc-database psql -U lsc -d lsc_library

# Copy database
docker exec lsc-database pg_dump -U lsc lsc_library | docker exec -i lsc-database psql -U lsc -d lsc_library_copy
```

### Database Seeding

```bash
# Access backend container
docker exec -it lsc-backend bash

# Run seed script (if available)
python -m app.scripts.seed_database

# Create admin user
python -m app.scripts.create_admin

# Reset database (development only)
alembic downgrade base
alembic upgrade head
python -m app.scripts.seed_database
```

## Backend Commands

### Running the Backend

```bash
# In Docker (already running)
docker-compose up -d backend

# Local development (with hot reload)
cd backend
source venv/bin/activate  # or .\venv\Scripts\activate on Windows
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Production mode
uvicorn app.main:app --host 0.0.0.0 --port 8000

# With Gunicorn (production)
gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Testing

```bash
# Run all tests
pytest tests/ -v

# Run with coverage
pytest tests/ -v --cov=app

# Run with coverage report (HTML)
pytest tests/ -v --cov=app --cov-report=html

# Run specific test file
pytest tests/test_auth.py -v

# Run specific test function
pytest tests/test_auth.py::test_login -v

# Run tests matching pattern
pytest tests/ -k "auth" -v

# Run tests with markers
pytest tests/ -m "unit" -v
pytest tests/ -m "integration" -v

# Run tests in parallel (faster)
pytest tests/ -n auto

# Run with verbose output and show print statements
pytest tests/ -v -s

# Stop on first failure
pytest tests/ -x

# Run only failed tests from last run
pytest --lf
```

### Linting and Formatting

```bash
# Run flake8 (linting)
flake8 app tests

# Run mypy (type checking)
mypy app

# Run black (formatting - if configured)
black app tests

# Run isort (import sorting - if configured)
isort app tests

# Check without modifying
black --check app tests
isort --check-only app tests
```

### Package Management

```bash
# Install dependencies
pip install -e ".[dev]"

# Install specific package
pip install package-name

# Update requirements
pip freeze > requirements.txt

# Upgrade package
pip install --upgrade package-name

# Uninstall package
pip uninstall package-name
```

## Frontend Commands

### Running the Frontend

```bash
# Development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Type checking
npm run typecheck
```

### Testing

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e

# Run E2E tests with UI
npm run test:e2e:ui

# Run E2E tests in headed mode (see browser)
npm run test:e2e:headed

# Run E2E tests in debug mode
npm run test:e2e:debug

# Show E2E test report
npm run test:e2e:report

# Run accessibility tests
npm run test:a11y

# Run link checker
npm run test:links

# Run all tests
npm run test:all
```

### Linting and Formatting

```bash
# Run ESLint
npm run lint

# Fix ESLint issues automatically
npm run lint -- --fix

# Type check
npm run typecheck
```

### Package Management

```bash
# Install all dependencies
npm install

# Install specific package
npm install package-name

# Install dev dependency
npm install --save-dev package-name

# Update all packages
npm update

# Update specific package
npm update package-name

# Check for outdated packages
npm outdated

# Audit for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix
```

### Building and Deployment

```bash
# Build for production
npm run build

# Build with type checking
npm run typecheck && npm run build

# Preview build locally
npm run preview

# Analyze bundle size (if configured)
npm run build -- --analyze
```

## Git Workflow

### Branching

```bash
# Create new feature branch
git checkout -b feature/your-feature-name

# Create new bugfix branch
git checkout -b fix/bug-description

# Switch to branch
git checkout branch-name

# List all branches
git branch -a

# Delete local branch
git branch -d branch-name

# Delete remote branch
git push origin --delete branch-name
```

### Committing Changes

```bash
# Check status
git status

# View changes
git diff
git diff --staged

# Stage changes
git add .
git add specific-file.py

# Commit with message
git commit -m "Add: Description of changes"
git commit -m "Fix: Bug description"
git commit -m "Update: What was updated"

# Amend last commit
git commit --amend

# Stage and commit in one command
git commit -am "Message"
```

### Pushing and Pulling

```bash
# Push to remote
git push origin branch-name

# Push and set upstream
git push -u origin branch-name

# Pull latest changes
git pull origin main

# Fetch without merging
git fetch origin

# Pull with rebase
git pull --rebase origin main
```

### Syncing with Main

```bash
# Update main branch
git checkout main
git pull origin main

# Rebase feature branch on main
git checkout feature/your-feature
git rebase main

# If conflicts, resolve them, then:
git add .
git rebase --continue

# Abort rebase if needed
git rebase --abort

# Merge main into feature (alternative to rebase)
git checkout feature/your-feature
git merge main
```

### Stashing

```bash
# Stash current changes
git stash

# Stash with message
git stash save "Work in progress"

# List stashes
git stash list

# Apply most recent stash
git stash apply

# Apply specific stash
git stash apply stash@{0}

# Apply and remove stash
git stash pop

# Remove stash
git stash drop stash@{0}

# Clear all stashes
git stash clear
```

### Pull Requests

```bash
# Push branch and create PR
git push -u origin feature/your-feature

# Then go to GitHub and create PR, or use GitHub CLI:
gh pr create --title "Add feature X" --body "Description of changes"

# View PRs
gh pr list

# Check out PR locally
gh pr checkout PR-NUMBER

# View PR status
gh pr status
```

## Debugging Tips

### Backend Debugging

```bash
# View backend logs in real-time
docker-compose logs -f backend

# Check API health
curl http://localhost:8000/health

# Test specific endpoint
curl -X GET http://localhost:8000/api/v1/users

# Test with authentication
curl -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer YOUR_TOKEN"

# Access Python shell in container
docker exec -it lsc-backend python

# Access iPython shell (if installed)
docker exec -it lsc-backend ipython

# Run debugger in test
pytest tests/test_file.py -v -s --pdb
```

### Database Debugging

```bash
# Check database logs
docker-compose logs -f database

# Check active connections
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT pid, usename, application_name, client_addr, state FROM pg_stat_activity;"

# Check slow queries
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT query, calls, total_time, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# Check table sizes
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size FROM pg_tables ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 10;"
```

### Frontend Debugging

```bash
# View frontend logs
docker-compose logs -f frontend

# Check nginx logs
docker-compose logs -f nginx

# View browser console
# Open Developer Tools (F12) in browser

# Check network requests
# Open Developer Tools > Network tab

# Enable React DevTools
# Install React Developer Tools browser extension
```

### Redis Debugging

```bash
# Access Redis CLI
docker exec -it lsc-redis redis-cli -a $REDIS_PASSWORD

# Inside Redis CLI:
# Check all keys
KEYS *

# Get specific key
GET key_name

# Check memory usage
INFO memory

# Monitor commands in real-time
MONITOR

# Clear all data (WARNING: Deletes everything!)
FLUSHALL
```

### Network Debugging

```bash
# Check if service is listening on port
netstat -tuln | grep 8000
lsof -i :8000

# Test connectivity between containers
docker exec lsc-backend ping database
docker exec lsc-backend nc -zv database 5432

# Check DNS resolution
docker exec lsc-backend nslookup database

# View container network settings
docker inspect lsc-backend | grep -A 20 NetworkSettings
```

### Performance Debugging

```bash
# Check container resource usage
docker stats

# Check backend performance with profiling
# Add to code: import cProfile; cProfile.run('function_name()')

# Check database query performance
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "EXPLAIN ANALYZE SELECT * FROM users WHERE email='test@example.com';"

# Check slow API endpoints
# Use browser DevTools > Network > Timing

# Generate load test (if tool installed)
# ab -n 1000 -c 10 http://localhost:8000/api/v1/health
```

### Breakpoints

```bash
# Backend: Add to Python code
import pdb; pdb.set_trace()

# Or use ipdb (if installed)
import ipdb; ipdb.set_trace()

# Or use breakpoint() (Python 3.7+)
breakpoint()

# Frontend: Add to JavaScript/TypeScript code
debugger;

# Then run tests with:
pytest tests/test_file.py -s
```

### IDE Debugging (VS Code)

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Python: FastAPI",
      "type": "python",
      "request": "launch",
      "module": "uvicorn",
      "args": ["app.main:app", "--reload"],
      "jinja": true
    },
    {
      "name": "Python: Pytest",
      "type": "python",
      "request": "launch",
      "module": "pytest",
      "args": ["-v", "-s"]
    }
  ]
}
```

## Environment Variables Quick Reference

```bash
# View all environment variables in container
docker exec lsc-backend env

# View specific variable
docker exec lsc-backend env | grep DATABASE_URL

# Set variable temporarily for one command
DATABASE_URL=new_value python app.py

# Update .env and restart
docker-compose down
docker-compose up -d
```

## Quick Troubleshooting

```bash
# Service won't start
docker-compose ps
docker-compose logs <service-name>

# Database connection error
docker-compose logs database
docker exec -it lsc-database psql -U lsc -d lsc_library

# Port conflict
lsof -i :<port>  # Find process using port
kill -9 <PID>    # Kill process

# Permission denied
sudo chown -R $USER:$USER .
chmod -R 755 .

# Clear everything and start fresh
docker-compose down -v
docker system prune -a
docker-compose up -d --build
```

## Useful Aliases

Add to your `~/.bashrc` or `~/.zshrc`:

```bash
# Docker shortcuts
alias dc='docker-compose'
alias dcup='docker-compose up -d'
alias dcdown='docker-compose down'
alias dclogs='docker-compose logs -f'
alias dcps='docker-compose ps'
alias dcrestart='docker-compose restart'

# Container access
alias backend='docker exec -it lsc-backend bash'
alias frontend='docker exec -it lsc-frontend sh'
alias db='docker exec -it lsc-database psql -U lsc -d lsc_library'

# Common tasks
alias migrate='docker exec lsc-backend alembic upgrade head'
alias test-backend='docker exec lsc-backend pytest tests/ -v'
alias test-frontend='cd frontend && npm test'
```

## Resources

- **API Documentation**: http://localhost:8000/docs
- **Main Documentation**: `/home/user/lsc/docs/`
- **Architecture**: `/home/user/lsc/docs/architecture/`
- **Troubleshooting**: `/home/user/lsc/docs/guides/troubleshooting.md`
- **Testing Guide**: `/home/user/lsc/docs/development/testing.md`
