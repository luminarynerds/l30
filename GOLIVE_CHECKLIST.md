# Little Schitt Library - Go-Live Checklist

A comprehensive pre-launch checklist organized by priority and category.

---

## Critical (Must Complete Before Launch)

### Security & Credentials

- [ ] **Rotate all secrets** - Generate new values for:
  - `SECRET_KEY` (48+ characters)
  - `JWT_SECRET` (48+ characters)
  - `POSTGRES_PASSWORD`
  - `REDIS_PASSWORD`
  - `PII_ENCRYPTION_KEY` (Fernet key)
- [ ] **Enable PII encryption** - Set `PII_ENCRYPTION_ENABLED=true`
- [ ] **Clean git history** - Run `scripts/clean_secrets_from_history.sh` if any secrets were committed
- [ ] **Verify no hardcoded secrets** in code or config files
- [ ] **Set DEBUG=false** in production environment

### SSL/TLS & Domain

- [ ] **SSL certificate** installed and configured in nginx
- [ ] **Domain DNS** pointing to production server
- [ ] **CORS_ORIGINS** configured for your domain(s)
- [ ] **FRONTEND_URL** set to production URL

### Database

- [ ] **PostgreSQL 16** instance provisioned with pgvector extension
- [ ] **Run migrations**: `alembic upgrade head` (58 migrations)
- [ ] **Verify migration success** - all tables created
- [ ] **Database backup** tested and working
- [ ] **Backup automation** configured (daily via backup.sh)

### Core Services

- [ ] **Redis** instance running with password authentication
- [ ] **All services healthy** - run `docker-compose ps` to verify
- [ ] **Health endpoints** responding:
  - Backend: `GET /health`
  - Frontend: serving index.html
  - Nginx: proxying correctly

---

## High Priority (Complete Before Launch)

### Email (SendGrid)

- [ ] **SendGrid API key** configured
- [ ] **FROM_EMAIL** address set
- [ ] **SPF/DKIM records** configured for email deliverability
- [ ] **Test emails** working:
  - Registration confirmation
  - Password reset
  - Overdue notices

### Authentication Testing

- [ ] **Admin account** created and tested
- [ ] **Login flow** working (JWT tokens)
- [ ] **Password reset** flow working
- [ ] **Account lockout** triggers after 5 failed attempts
- [ ] **Email verification** flow working

### Error Tracking

- [ ] **Sentry DSN** configured
- [ ] **Test error** appears in Sentry dashboard
- [ ] **Alert notifications** configured (email/Slack)

### Environment Configuration

| Variable | Status | Notes |
|----------|--------|-------|
| `DATABASE_URL` | [ ] | PostgreSQL async connection string |
| `REDIS_URL` | [ ] | Redis connection with password |
| `SECRET_KEY` | [ ] | 48+ random characters |
| `JWT_SECRET` | [ ] | 48+ random characters |
| `ENVIRONMENT` | [ ] | Set to `production` |
| `DEBUG` | [ ] | Set to `false` |
| `SENDGRID_API_KEY` | [ ] | Email delivery |
| `SENTRY_DSN` | [ ] | Error tracking |
| `CORS_ORIGINS` | [ ] | Production domain(s) |
| `FRONTEND_URL` | [ ] | Public URL |
| `PII_ENCRYPTION_ENABLED` | [ ] | Set to `true` |
| `PII_ENCRYPTION_KEY` | [ ] | Fernet encryption key |

---

## Medium Priority (Complete Within First Week)

### Content & Data Setup

- [ ] **Library info** configured (name, hours, contact)
- [ ] **Initial catalog** loaded (books/items)
- [ ] **Staff accounts** created with appropriate roles
- [ ] **Role permissions** configured
- [ ] **Reading programs** set up (if using)
- [ ] **Learning courses** configured (if using)

### Optional Integrations

- [ ] **Twilio SMS** (if using SMS notifications)
  - `TWILIO_ACCOUNT_SID`
  - `TWILIO_AUTH_TOKEN`
  - `TWILIO_PHONE_NUMBER`
- [ ] **Kanopy** streaming integration
- [ ] **Hoopla** digital content integration
- [ ] **Project Gutenberg** open books

### Monitoring Stack (Optional but Recommended)

- [ ] **Prometheus** for metrics collection
- [ ] **Grafana** for dashboards
- [ ] **Loki** for log aggregation
- [ ] **Alert rules** configured for critical metrics

---

## Launch Day Checklist

### Pre-Launch (Morning)

- [ ] Full system health check
- [ ] Test patron registration flow
- [ ] Test catalog search
- [ ] Test hold placement
- [ ] Test checkout flow
- [ ] Verify all API endpoints responding
- [ ] Database backup completed
- [ ] Rollback plan documented and ready

### Go-Live

- [ ] DNS switch (if not already done)
- [ ] Enable public access
- [ ] Monitor error logs actively
- [ ] Monitor Sentry for new issues
- [ ] Support team briefed on procedures

### Post-Launch (Same Day)

- [ ] Verify user registrations working
- [ ] Check email delivery success
- [ ] Monitor API response times
- [ ] Review any error reports
- [ ] Document any issues encountered

---

## First Week Monitoring

### Daily Tasks

- [ ] Check database backup completed
- [ ] Review error logs / Sentry
- [ ] Monitor API performance
- [ ] Check scheduled job execution:
  - Fine calculation (2:00 AM UTC)
  - Hold expiration (hourly)
  - Overdue notifications (6:00 AM UTC)
  - Data cleanup (3:00 AM UTC)

### Weekly Tasks

- [ ] Review database size and growth
- [ ] Check Redis memory usage
- [ ] Review slow query logs
- [ ] Analyze user feedback
- [ ] Plan any hotfix deployments

---

## Background Jobs Verification

All times are **UTC**. Adjust for your timezone when monitoring.

| Job | Schedule (UTC) | Your Local Time | Verify Working |
|-----|----------------|-----------------|----------------|
| Fine Calculation | 2:00 AM | _____________ | [ ] |
| Data Retention Cleanup | 3:00 AM | _____________ | [ ] |
| Overdue Notifications | 6:00 AM | _____________ | [ ] |
| Room Reminders | 7:00 AM | _____________ | [ ] |
| Hold Expiration | Every hour (:00) | - | [ ] |
| Room No-Shows | Every 5 min | - | [ ] |
| Room Completion | Every 15 min | - | [ ] |

**Timezone Configuration:**
- Default: `SCHEDULER_TIMEZONE=UTC`
- Change in `.env` if needed (e.g., `America/New_York`)

---

## Fine Policy Decision

Before launch, decide on your fine policy:

### Option A: Traditional Fines (Default)
```env
OVERDUE_FINE_PER_DAY=0.25
```
- Fines accrue at $0.25/day per item
- Maximum caps available via fine policies

### Option B: Fine-Free Library
```env
OVERDUE_FINE_PER_DAY=0.00
```
- No late fees charged
- Lost/damaged item fees still apply
- Accountability via hold restrictions at 14+ days overdue

### Option C: Role-Based Fines
- Configure in Admin > Role Settings
- Set `fine_exempt=true` for specific roles
- Use "reading minutes" for children instead of fines

**Decision:** [ ] Traditional Fines / [ ] Fine-Free / [ ] Role-Based

---

## Soft Launch Strategy (Recommended)

### Phase 1: Internal Testing (1-2 days)
- [ ] Staff accounts only
- [ ] Test all patron-facing features as staff
- [ ] Verify emails arrive correctly
- [ ] Test edge cases (overdue, holds, fines)

### Phase 2: Friends & Family (3-5 days)
- [ ] Invite 10-20 trusted users
- [ ] Collect feedback via simple form/email
- [ ] Monitor for errors closely
- [ ] Fix critical issues before public launch

### Phase 3: Public Launch
- [ ] Announce via usual channels
- [ ] Consider gradual rollout if high traffic expected
- [ ] Keep close eye on logs for first 48 hours

---

## Rollback & Recovery Plan

### Quick Rollback (Code Issues)
```bash
# 1. Stop services
docker-compose -f docker-compose.prod.yml down

# 2. Checkout previous version
git checkout <previous-commit-hash>

# 3. Rebuild and restart
docker-compose -f docker-compose.prod.yml up -d --build
```

### Database Restore (Data Issues)
```bash
# List available backups
./scripts/backup-restore.sh list

# Verify backup integrity before restoring
./scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_YYYYMMDD_HHMMSS.sql.gz

# Restore (DESTRUCTIVE - will prompt for confirmation)
./scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_YYYYMMDD_HHMMSS.sql.gz
```

### Maintenance Mode
```bash
# Create maintenance page (nginx will serve this)
echo "<h1>Maintenance in Progress</h1>" > /opt/lsc/frontend/dist/maintenance.html

# Update nginx to serve maintenance page (edit nginx.conf)
# Then reload: docker-compose exec lsc-nginx nginx -s reload
```

---

## Key Commands Reference

```bash
# Deploy
./scripts/deploy.sh

# Health check
docker-compose -f docker-compose.prod.yml ps
curl http://localhost:8000/api/health

# View logs
docker-compose -f docker-compose.prod.yml logs -f lsc-backend
docker-compose -f docker-compose.prod.yml logs -f lsc-nginx

# Database operations
./scripts/backup-restore.sh backup-db      # Create backup
./scripts/backup-restore.sh backup-all     # Backup DB + Redis
./scripts/backup-restore.sh list           # List backups
./scripts/backup-restore.sh cleanup        # Remove old backups (30+ days)

# Run migrations
docker-compose -f docker-compose.prod.yml exec lsc-backend alembic upgrade head

# Check scheduler status
docker-compose -f docker-compose.prod.yml logs lsc-backend | grep -i scheduler

# Run tests (in Docker)
docker-compose exec lsc-backend pytest tests/ -v
docker-compose exec lsc-frontend npm run test
```

---

## Emergency Contacts

| Role | Contact | Notes |
|------|---------|-------|
| Primary On-Call | ___________ | |
| Database Admin | ___________ | |
| DevOps | ___________ | |
| SendGrid Support | support@sendgrid.com | Email issues |
| Sentry Support | support@sentry.io | Error tracking |

---

## Sign-Off

| Checklist Section | Verified By | Date |
|-------------------|-------------|------|
| Security & Credentials | | |
| SSL/TLS & Domain | | |
| Database | | |
| Core Services | | |
| Email | | |
| Authentication | | |
| Error Tracking | | |
| Content & Data | | |

**Final Go-Live Approval:**

- [ ] All critical items complete
- [ ] All high priority items complete
- [ ] Rollback plan tested
- [ ] Support team ready

Approved by: ___________________ Date: ___________

---

---

## Load Testing (Recommended)

Before launch, verify the system handles expected load:

```bash
# Simple load test with Apache Bench (if installed)
ab -n 1000 -c 50 http://localhost/api/health

# Or use hey (Go-based load testing tool)
hey -n 1000 -c 50 http://localhost/api/health
```

**Expected capacity:**
- 4 FastAPI workers configured
- Should handle 50-100 concurrent users comfortably
- Monitor `docker stats` during test

**Key metrics to watch:**
- Response time < 500ms for most endpoints
- Error rate < 1%
- CPU/Memory not hitting limits

---

## Pending Optimizations (Post-Launch)

From `DEPLOYMENT_STATUS.md`:

- [ ] Integrate `POFacadeService` into acquisition router
- [ ] Integrate `CheckoutFacadeService` into circulation router
- [ ] Integrate `DiscoveryFacadeService` into discovery router
- [ ] Deploy performance indexes (50-75x speedup on critical queries)

These are performance improvements, not blockers for launch.

---

## Quick Reference Links

| Document | Purpose |
|----------|---------|
| `DEPLOYMENT_STATUS.md` | Current deployment state |
| `SECURITY_AUDIT.md` | Vulnerability assessment (all clear) |
| `LSC_FEATURE_AUDIT.md` | Complete feature list |
| `docs/operations/` | Operational guides |
| `docs/security/` | Security documentation |

---

*Last updated: January 2026*
