# Alembic Migration Deployment Guide

## Quick Start (3 Commands)

```bash
# 1. Check what will be migrated
cd /opt/lsc/scripts/migrations
./migrate.sh --dry-run

# 2. Run migrations
./migrate.sh

# 3. Verify success
./verify-migrations.sh
```

That's it! Your database is now migrated and verified.

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Deployment Workflows](#deployment-workflows)
4. [CI/CD Integration](#cicd-integration)
5. [Monitoring & Observability](#monitoring--observability)
6. [Troubleshooting](#troubleshooting)
7. [Emergency Procedures](#emergency-procedures)

---

## Overview

### What This Guide Covers

This guide provides comprehensive instructions for deploying Alembic database migrations safely in production. It includes:

- **Automated scripts** for migration execution, rollback, and verification
- **CI/CD integration** patterns for Docker and Kubernetes
- **Monitoring** strategies to track migration health
- **Emergency procedures** for when things go wrong

### Migration Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Migration Workflow                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. Pre-flight Checks                                        │
│     ├─ Database connectivity                                 │
│     ├─ Migration history integrity                           │
│     └─ Pending migrations count                              │
│                                                               │
│  2. Backup Creation                                          │
│     ├─ Full database dump                                    │
│     ├─ Compressed storage                                    │
│     └─ Metadata recording                                    │
│                                                               │
│  3. Migration Execution                                      │
│     ├─ Apply changes sequentially                            │
│     ├─ Log all operations                                    │
│     └─ Track timing metrics                                  │
│                                                               │
│  4. Post-migration Verification                              │
│     ├─ Schema validation                                     │
│     ├─ Constraint checks                                     │
│     ├─ Index verification                                    │
│     └─ Foreign key validation                                │
│                                                               │
│  5. Monitoring & Alerting                                    │
│     ├─ Log migration events                                  │
│     ├─ Record metrics                                        │
│     └─ Send notifications                                    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Prerequisites

### System Requirements

- **Python 3.12+** with Alembic installed
- **PostgreSQL 14+** database
- **Bash 4.0+** for migration scripts
- **pg_dump** for backups (included with PostgreSQL client)

### Environment Variables

Ensure these are set before running migrations:

```bash
# Required
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/dbname

# Optional but recommended
ENVIRONMENT=production
LOG_LEVEL=INFO
SENTRY_DSN=https://...  # For error tracking
```

### File Permissions

Make scripts executable:

```bash
chmod +x /opt/lsc/scripts/migrations/*.sh
```

### Database Access

The migration user needs these permissions:

```sql
GRANT CREATE ON DATABASE lsc_library TO migration_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO migration_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO migration_user;
```

---

## Deployment Workflows

### 1. Development Environment

For local development with fast iteration:

```bash
# Generate migration from model changes
cd /opt/lsc/scripts/migrations
./generate-migrations.sh --message "add user preferences table"

# Review the generated file
cat /opt/lsc/backend/alembic/versions/006_add_user_preferences_table.py

# Apply migration
./migrate.sh --skip-verification --no-backup

# If something goes wrong, rollback
./rollback.sh
```

### 2. Staging Environment

For testing before production:

```bash
# Preview what will change
./migrate.sh --dry-run

# Apply with full verification
./migrate.sh

# Verify all checks pass
./verify-migrations.sh --verbose

# Run integration tests
cd /opt/lsc/backend
pytest tests/integration/test_migrations.py
```

### 3. Production Environment

For production deployments with maximum safety:

```bash
# Step 1: Pre-deployment checks
./migrate.sh --dry-run > /tmp/migration-plan.txt
cat /tmp/migration-plan.txt  # Review carefully

# Step 2: Notify team (manual)
# - Post in #deployments channel
# - Enable maintenance mode if needed
# - Ensure on-call engineer is available

# Step 3: Execute migration
./migrate.sh 2>&1 | tee /tmp/production-migration.log

# Step 4: Verify success
./verify-migrations.sh

# Step 5: Post-deployment
# - Disable maintenance mode
# - Monitor application logs
# - Check error rates in monitoring
```

**Production Checklist:**

- [ ] Code reviewed and approved
- [ ] Tested in staging environment
- [ ] Database backup confirmed recent
- [ ] On-call engineer notified
- [ ] Rollback plan documented
- [ ] Monitoring alerts configured
- [ ] Stakeholders notified of maintenance window

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy with Migrations

on:
  push:
    branches: [main]

jobs:
  migrate:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.12'

      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt

      - name: Check pending migrations
        run: |
          cd backend
          alembic check || echo "Migrations pending"

      - name: Dry run migrations
        run: |
          cd scripts/migrations
          ./migrate.sh --dry-run

      - name: Run migrations
        if: github.ref == 'refs/heads/main'
        run: |
          cd scripts/migrations
          ./migrate.sh
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}

      - name: Verify migrations
        run: |
          cd scripts/migrations
          ./verify-migrations.sh

      - name: Notify on failure
        if: failure()
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: 'Migration failed! Check logs immediately.'
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

### Docker Integration

#### Option 1: Run migrations at container startup

**When to use:** Development, small-scale production

**Pros:** Simple, automatic
**Cons:** Delayed startup, requires database at startup

```dockerfile
# backend/Dockerfile
FROM python:3.12-slim

WORKDIR /app

# ... copy files ...

# Entrypoint runs migrations before starting app
ENTRYPOINT ["./entrypoint.sh"]
```

```bash
# backend/entrypoint.sh
#!/bin/bash
set -e

echo "Running database migrations..."
cd /app
alembic upgrade head

echo "Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### Option 2: Separate migration job (RECOMMENDED)

**When to use:** Production, Kubernetes

**Pros:** Separation of concerns, better error handling, no delayed startup
**Cons:** Requires orchestration

```yaml
# docker-compose.yml
services:
  # Run migrations as init container
  migrate:
    build:
      context: ./backend
      dockerfile: Dockerfile
    command: alembic upgrade head
    environment:
      - DATABASE_URL=${DATABASE_URL}
    depends_on:
      - db
    restart: on-failure

  # Application starts after migrations
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    depends_on:
      migrate:
        condition: service_completed_successfully
    environment:
      - DATABASE_URL=${DATABASE_URL}
```

**Kubernetes Job:**

```yaml
# k8s/migration-job.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: migration-{{ .Values.deploymentId }}
spec:
  template:
    spec:
      containers:
      - name: migrate
        image: lsc-backend:{{ .Values.version }}
        command: ["bash", "-c"]
        args:
          - |
            cd /opt/lsc/scripts/migrations
            ./migrate.sh
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: database-credentials
              key: url
      restartPolicy: OnFailure
  backoffLimit: 3
```

### Handling Migration Failures in Docker

```bash
# docker-compose.yml with health checks
services:
  backend:
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s
    deploy:
      update_config:
        failure_action: rollback
        monitor: 60s
```

---

## Monitoring & Observability

### Log Migration Events

Migrations automatically log to:

- **File:** `/opt/lsc/logs/migrations/migration_YYYYMMDD_HHMMSS.log`
- **Stdout:** Real-time console output
- **Sentry:** Error tracking (if configured)

### Key Metrics to Track

```python
# app/monitoring/migration_metrics.py
from prometheus_client import Counter, Histogram

migration_counter = Counter(
    'migration_executions_total',
    'Total number of migration executions',
    ['status', 'revision']
)

migration_duration = Histogram(
    'migration_duration_seconds',
    'Time spent running migrations',
    ['revision']
)

migration_errors = Counter(
    'migration_errors_total',
    'Total number of migration errors',
    ['error_type']
)
```

### Grafana Dashboard

```json
{
  "dashboard": {
    "title": "Database Migrations",
    "panels": [
      {
        "title": "Migration Success Rate",
        "targets": [{
          "expr": "rate(migration_executions_total{status=\"success\"}[5m])"
        }]
      },
      {
        "title": "Migration Duration",
        "targets": [{
          "expr": "migration_duration_seconds"
        }]
      },
      {
        "title": "Pending Migrations",
        "targets": [{
          "expr": "migration_pending_count"
        }]
      }
    ]
  }
}
```

### Alerting Rules

```yaml
# prometheus/alerts.yml
groups:
  - name: migrations
    rules:
      - alert: MigrationFailed
        expr: increase(migration_errors_total[5m]) > 0
        labels:
          severity: critical
        annotations:
          summary: "Database migration failed"
          description: "Migration error detected. Check logs immediately."

      - alert: MigrationTooSlow
        expr: migration_duration_seconds > 300
        labels:
          severity: warning
        annotations:
          summary: "Migration taking too long"
          description: "Migration exceeded 5 minutes. Investigate performance."

      - alert: PendingMigrations
        expr: migration_pending_count > 0
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: "Pending migrations detected"
          description: "{{ $value }} migrations pending for over 1 hour."
```

---

## Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed troubleshooting guide.

### Quick Fixes

#### Migration fails with "relation already exists"

```bash
# Check current state
cd /opt/lsc/backend
alembic current

# Mark migration as applied without running
alembic stamp head
```

#### Database connection timeout

```bash
# Increase timeout in alembic.ini
# Add to [alembic] section:
connect_timeout = 60

# Or set in environment
export DATABASE_URL="postgresql://...?connect_timeout=60"
```

#### Out of disk space during migration

```bash
# Check disk usage
df -h

# Clean old backups
rm /opt/lsc/backups/migrations/migration_202*.sql.gz

# Clean old logs
find /opt/lsc/logs/migrations -mtime +30 -delete
```

---

## Emergency Procedures

### Emergency Rollback

If a migration causes production issues:

```bash
# IMMEDIATE: Rollback last migration
cd /opt/lsc/scripts/migrations
./rollback.sh --force

# Verify database state
./verify-migrations.sh

# Restart application
docker-compose restart backend

# Check application health
curl http://localhost:8000/health
```

### Database Restore from Backup

If rollback doesn't work:

```bash
# 1. Stop application
docker-compose stop backend

# 2. Find latest backup
ls -lh /opt/lsc/backups/migrations/

# 3. Restore database
gunzip -c /opt/lsc/backups/migrations/migration_20260213_143000.sql.gz | \
  psql -h localhost -U lsc -d lsc_library

# 4. Verify restoration
psql -h localhost -U lsc -d lsc_library -c "SELECT version_num FROM alembic_version;"

# 5. Restart application
docker-compose start backend
```

### Emergency Contacts

```
Database Team Lead:    [email/phone]
DevOps On-Call:       [pagerduty/phone]
Infrastructure Team:   [slack: #infrastructure]
```

---

## Estimated Deployment Times

| Environment | Migration Count | Estimated Time | Risk Level |
|-------------|----------------|----------------|------------|
| Development | 1-5            | 30 seconds     | Low        |
| Staging     | 1-5            | 1-2 minutes    | Low        |
| Production  | 1-2            | 2-5 minutes    | Medium     |
| Production  | 3-5            | 5-10 minutes   | Medium     |
| Production  | 5+             | 10-20 minutes  | High       |

**Factors affecting time:**
- Database size
- Number of indexes to rebuild
- Table locking requirements
- Network latency
- Backup creation time

---

## Best Practices

1. **Always test in staging first** - Never run untested migrations in production
2. **Review generated migrations** - Auto-generated migrations may not capture all intent
3. **Avoid data loss operations** - Backup before any DROP operations
4. **Keep migrations small** - Multiple small migrations are safer than one large one
5. **Document complex migrations** - Add comments explaining business logic
6. **Monitor during deployment** - Watch logs and metrics in real-time
7. **Have a rollback plan** - Know exactly how to revert if needed
8. **Communicate deployments** - Notify team before production migrations

---

## Next Steps

- Review [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues
- Set up [monitoring and alerts](#monitoring--observability)
- Configure [CI/CD integration](#cicd-integration)
- Train team on [emergency procedures](#emergency-procedures)
