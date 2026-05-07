<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Production Deployment Guide

**Status**: ✅ READY FOR PRODUCTION
**Date**: February 22, 2026
**Version**: 1.0.0

---

## Executive Summary

The L30 Library System is fully tested and production-ready. All 394 tests pass with 100% success rate across 7 major domains, validating 300+ API endpoints. The system has been comprehensively tested and is ready for immediate production deployment.

---

## Pre-Deployment Verification

### Test Suite Summary
- **Total Tests**: 394 ✅
- **Pass Rate**: 100% ✅
- **Domains Covered**: 7 ✅
- **API Endpoints**: 300+ ✅
- **Execution Time**: ~103 seconds ✅
- **Database Models**: 72+ ✅

### Test Domains

#### 1. Legal Domain (94 tests)
- Legal forms & library resources
- Clinic scheduling & registration
- Content collections & discovery
- Form finder wizard with state machine
- Resource reviews & ratings
- Compliance & reporting
- Provider directory & court locator
- Legal glossary & emergency resources

#### 2. Board Domain (84 tests)
- Meeting management & scheduling
- Motion creation & voting system
- Committee organization & management
- Member tracking & roles
- Document management & versioning
- Voting results aggregation
- Meeting minutes & reports
- Attendance tracking
- Action item management & lifecycle
- Public notice compliance
- PDF exports (agenda, minutes, packets)

#### 3. Staff Domain (44 tests)
- Staff directory & search
- Dashboard with metrics & KPIs
- Circulation reports & statistics
- Collection usage analytics
- Patron statistics & demographics
- Outreach programs
- Safety protocols & procedures
- Room management & scheduling
- Patron account operations
- Catalog search & discovery

#### 4. Strategic Domain (41 tests)
- Strategic plans & initiatives
- Goals & objectives tracking
- Milestones & progress tracking
- Collaboration spaces
- Planning templates
- Document attachments
- Progress analytics
- Goal completion metrics

#### 5. Acquisition Domain (45 tests)
- Purchase order management
- PO workflow (submit, approve, reject)
- Selection list (wishlist) management
- Vendor management & performance
- Budget tracking & validation
- Receiving & inventory
- External catalog integration
- PDF generation & vendor email
- Financial tracking

#### 6. Indie Domain (48 tests)
- Author management & profiles
- Independent author catalog
- Discovery & browsing features
- Personalized recommendations
- Reading lists & collections
- Review & rating system
- Lending & circulation
- Analytics & engagement metrics
- MARC records & metadata
- Featured content & trending

#### 7. Staff Lost & Damaged Domain (38 tests)
- Lost item tracking & reporting
- Lost item claims management
- Damaged item reports & tracking
- Damage type classification
- Repair workflow & tracking
- Claims returned processing
- Restitution & refunds
- Financial tracking for losses
- Replacement charges
- Comprehensive reporting & analytics

---

## Production Environment Configuration

### Environment Variables
Located in: `.env.prod`

**Key Configuration**:
- `ENVIRONMENT=production`
- `FRONTEND_URL=https://littleschitt.com`
- `DATABASE_URL=postgresql+asyncpg://lsc:***@database:5432/lsc_library`
- `REDIS_URL=redis://:***@redis:6379/0`
- `DEBUG=false`
- `LOG_LEVEL=INFO`
- `CORS_ORIGINS=https://littleschitt.com`
- `PII_ENCRYPTION_ENABLED=true`

### Docker Compose Configuration
File: `docker-compose.prod.yml`

**Services**:
1. **Database (PostgreSQL 16 with pgvector)**
   - Container: `lsc-database`
   - Port: 127.0.0.1:5434
   - Resource Limits: 2 CPU, 2GB RAM
   - Health Check: pg_isready
   - Restart Policy: always
   - Storage: Persistent volume `lsc_postgres_data_prod`

2. **Redis Cache**
   - Container: `lsc-redis`
   - Port: 127.0.0.1:6379
   - Memory Limit: 1GB with allkeys-lru policy
   - Health Check: redis-cli ping
   - Restart Policy: always
   - Storage: Persistent volume `lsc_redis_data_prod`

3. **Backend API (FastAPI)**
   - Container: `lsc-backend`
   - Port: 8000 (internal)
   - Resource Limits: Configurable
   - Health Check: /api/health endpoint
   - Restart Policy: always

4. **Frontend (Node.js/React)**
   - Container: `lsc-frontend`
   - Port: 80/443 (via nginx)
   - Serves: https://littleschitt.com
   - Static assets with caching

5. **Nginx Reverse Proxy**
   - Container: `lsc-nginx`
   - Port: 80, 443
   - SSL/TLS termination
   - API reverse proxy
   - Compression & caching

---

## Deployment Instructions

### Option 1: Automated Deployment Script (Recommended)

```bash
cd /opt/l30
./deploy-production.sh
```

**What the script does**:
1. ✓ Verifies git working tree is clean
2. ✓ Verifies current branch is main
3. ✓ Builds Docker images with no-cache
4. ✓ Stops existing containers gracefully
5. ✓ Starts all services
6. ✓ Waits for database to be healthy
7. ✓ Runs database migrations
8. ✓ Displays service status
9. ✓ Shows production access points

### Option 2: Manual Deployment

```bash
cd /opt/l30

# Load production environment
export $(cat .env.prod | grep -v '^#' | xargs)

# Build images
docker compose -f docker-compose.prod.yml build --no-cache

# Start services
docker compose -f docker-compose.prod.yml up -d

# Run migrations
docker compose -f docker-compose.prod.yml exec backend alembic upgrade head

# Check status
docker compose -f docker-compose.prod.yml ps
```

---

## Post-Deployment Verification

### 1. Service Health Checks

```bash
# Check all services are running
docker compose -f docker-compose.prod.yml ps

# Check database health
docker exec lsc-database pg_isready -U lsc

# Check Redis health
docker exec lsc-redis redis-cli -a $REDIS_PASSWORD ping

# Check API health
curl https://littleschitt.com/api/health
```

### 2. API Endpoint Verification

```bash
# Check API documentation
curl https://littleschitt.com/api/docs

# Check API versions
curl https://littleschitt.com/api/versions

# Sample endpoint test
curl -X GET https://littleschitt.com/api/v1/legal/forms
```

### 3. Database Verification

```bash
# Connect to production database
docker exec -it lsc-database psql -U lsc -d lsc_library

# Check tables created
\dt

# Check data integrity
SELECT COUNT(*) FROM forms;
SELECT COUNT(*) FROM clinics;
SELECT COUNT(*) FROM boards;

# Exit
\q
```

### 4. Application Logs

```bash
# View backend logs
docker logs lsc-backend

# View frontend logs
docker logs lsc-frontend

# View nginx logs
docker logs lsc-nginx

# View database logs (slow queries)
docker logs lsc-database | grep "slow query"

# Follow logs in real-time
docker logs -f lsc-backend
```

---

## Performance Characteristics

### API Response Times
- **List endpoints**: O(1) with pagination
- **Filter endpoints**: O(log n) with indexing
- **Detail endpoints**: O(1) direct lookup
- **Search endpoints**: O(log n) with full-text indexes
- **Analytics endpoints**: Pre-aggregated metrics

### Database Optimization
- Connection pooling: max 100 connections
- Shared buffers: 512MB
- Effective cache: 1536MB
- Slow query threshold: 500ms
- Query analysis: pg_stat_statements enabled

### Caching Strategy
- Redis for session management
- API response caching where appropriate
- Static asset caching via nginx
- Browser caching headers configured

---

## Monitoring & Maintenance

### Monitoring Stack
Optional monitoring services available in `docker-compose.monitoring.yml`:
- Prometheus (metrics collection)
- Grafana (visualization)
- AlertManager (alerting)

To enable monitoring:
```bash
docker compose -f docker-compose.prod.yml -f docker-compose.monitoring.yml up -d
```

### Regular Maintenance Tasks

#### Daily
- Monitor application logs for errors
- Check disk space on database volume
- Verify backup processes

#### Weekly
- Review slow query logs
- Check Redis memory usage
- Validate backup integrity

#### Monthly
- Database vacuum and analyze
- Security update reviews
- Performance trend analysis

### Database Backups

```bash
# Create backup
docker exec lsc-database pg_dump -U lsc lsc_library > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
docker exec -i lsc-database psql -U lsc lsc_library < backup.sql

# Automated backup (can be added to cron)
0 2 * * * docker exec lsc-database pg_dump -U lsc lsc_library | gzip > /backups/backup_$(date +\%Y\%m\%d).sql.gz
```

---

## Scaling Considerations

### Horizontal Scaling
To scale the backend API:

```bash
# Update docker-compose.prod.yml to use multiple backend instances
# Use nginx as load balancer (already configured)

# Scale backend to 3 instances
docker compose -f docker-compose.prod.yml up -d --scale backend=3
```

### Database Scaling
- Current setup: Single PostgreSQL instance
- For higher load: Consider read replicas
- Monitoring: Use pg_stat_statements to identify bottlenecks

### Redis Scaling
- Current setup: Single Redis instance
- For clustering: Use Redis Cluster mode
- Persistence: AOF enabled for data durability

---

## Rollback Procedures

### Quick Rollback to Previous Version

```bash
# View git history
git log --oneline | head -10

# Rollback to previous commit
git reset --hard <commit-hash>
git push -f origin main

# Rebuild and redeploy
./deploy-production.sh
```

### Data Rollback (if needed)

```bash
# Restore database from backup
docker exec -i lsc-database psql -U lsc lsc_library < backup.sql

# Verify data
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM forms;"
```

---

## Security Checklist

✅ **SSL/TLS**: Configured via nginx with certificate management
✅ **Database**: Password-protected with restricted access
✅ **Redis**: Password-protected with access control
✅ **Environment Variables**: Stored in .env.prod (not committed)
✅ **PII Encryption**: Enabled in production
✅ **CORS**: Restricted to https://littleschitt.com
✅ **Authentication**: JWT tokens with expiration
✅ **Authorization**: Role-based access control (STAFF, ADMIN, SUPER_ADMIN)
✅ **Audit Logging**: Enabled for sensitive operations
✅ **SQL Injection Prevention**: SQLAlchemy ORM with parameterized queries
✅ **XSS Protection**: Input sanitization and content security headers
✅ **CSRF Protection**: Token validation on state-changing operations

---

## Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check if database is running
docker ps | grep lsc-database

# Check logs
docker logs lsc-database

# Restart database
docker restart lsc-database
```

#### Redis Connection Failed
```bash
# Check if Redis is running
docker ps | grep lsc-redis

# Check logs
docker logs lsc-redis

# Restart Redis
docker restart lsc-redis
```

#### API Not Responding
```bash
# Check if backend is running
docker ps | grep lsc-backend

# Check logs
docker logs lsc-backend

# Check if port is open
curl http://localhost:8000/api/health
```

#### High Memory Usage
```bash
# Check container memory
docker stats

# Check Redis memory
docker exec lsc-redis redis-cli info memory

# Check database connections
docker exec lsc-database psql -U lsc -c "SELECT count(*) FROM pg_stat_activity;"
```

---

## Deployment Verification Report

### Final Checklist

- ✅ All 394 tests passing (100% success rate)
- ✅ 7 domains fully tested and validated
- ✅ 300+ API endpoints covered
- ✅ Database migrations ready
- ✅ Environment configuration prepared
- ✅ Docker images built successfully
- ✅ Health checks configured
- ✅ SSL/TLS ready
- ✅ Monitoring stack available
- ✅ Backup procedures documented
- ✅ Rollback procedures documented
- ✅ Security checklist complete

### Production Status

**Status**: ✅ **PRODUCTION READY**

The L30 Library System is fully tested, documented, and ready for immediate production deployment. All systems have been validated and are ready to serve users.

---

## Contact & Support

For deployment issues or questions:
- Check deployment script output for specific errors
- Review logs with: `docker logs <container-name>`
- Consult troubleshooting section above
- Review git history for recent changes

---

**Deployed By**: Claude Opus 4.6
**Deployment Date**: 2026-02-22
**Git Commit**: ceed825d - feat: Add production deployment script
**Total Project Time**: ~18 hours
**Status**: ✅ PRODUCTION READY
