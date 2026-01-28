# LSC Library - Operational Runbooks

Quick reference for common operational tasks.

---

## Top 5 Most Common Tasks

1. **Quick Health Check** (30 sec) — `docker-compose ps && curl http://localhost:8000/health`
2. **Service Down** (5 min) — `docker-compose logs && docker-compose restart SERVICE_NAME`
3. **Backup Database** (3 min) — `docker exec database pg_dump -U lsc lsc_library > backup.sql`
4. **High Memory** (5 min) — `docker stats --no-stream && docker exec redis redis-cli FLUSHDB`
5. **View Errors** (2 min) — `docker-compose logs --since=1h | grep ERROR`

---

## Health Checks

### Quick Check (30 seconds)

```bash
docker-compose ps                    # All services up?
curl http://localhost:8000/health    # Backend healthy?
curl http://localhost:80             # Frontend up?
docker exec backend python -c "from app.core.database import engine; print('DB OK')"
```

---

### Detailed Check (5 minutes)

```bash
docker-compose logs --tail=50 backend | grep -i error
docker stats --no-stream
docker exec database psql -U lsc -d lsc_library -c "SELECT pg_database.datname, pg_size_pretty(pg_database_size(pg_database.datname)) FROM pg_database WHERE datname = 'lsc_library';"
```

---

## Critical Issues

### 🔴 Service Is Down

```bash
# Check status
docker-compose ps

# Check logs  
docker-compose logs service-name

# Restart
docker-compose restart service-name

# Verify
curl http://localhost:8000/health
```

---

### 🔴 Database Connection Error

```bash
# Check database running
docker-compose ps database

# Check logs
docker-compose logs database | tail -50

# Test connection
docker exec database psql -U lsc -d lsc_library -c "SELECT 1;"
```

---

### 🟡 High Memory Usage

```bash
# Identify hog
docker stats --no-stream | sort -k 4 -h -r

# Clear cache
docker exec redis redis-cli FLUSHDB

# Run maintenance
docker exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"

# Restart if needed
docker-compose restart backend
```

---

## Database Operations

### Backup

```bash
mkdir -p backups
docker exec database pg_dump -U lsc lsc_library > backups/lsc_$(date +%Y%m%d_%H%M%S).sql
ls -lh backups/
```

---

### Restore

```bash
docker-compose stop backend
docker exec -T database psql -U lsc lsc_library < backups/lsc_backup.sql
docker-compose start backend
```

---

### Maintenance

```bash
docker exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"
```

---

## Log Analysis

```bash
# Last 50 lines
docker-compose logs --tail=50

# Recent errors
docker-compose logs --since=1h | grep -i error

# All errors in backend
docker-compose logs backend | grep ERROR | wc -l

# Slow queries
docker-compose logs database | grep "duration:" | sort -rn | head -10
```

---

## Common Errors

**401 Unauthorized:** Check `SECRET_KEY` is set
```bash
docker-compose config | grep SECRET_KEY
```

**Database connection refused:** Verify credentials
```bash
grep DATABASE_URL .env
docker exec database psql -U lsc -c "SELECT 1;"
```

**Too many connections:** Kill idle connections
```bash
docker exec database psql -U lsc -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle';"
```

**Out of memory:** Restart service
```bash
docker-compose restart backend
docker exec redis redis-cli FLUSHDB
```

**Frontend blank page:** Check backend health
```bash
curl http://localhost:8000/health
docker-compose logs frontend
```

---

## Quick Commands

```bash
docker-compose ps                              # Status
docker-compose logs -f                         # Live logs
docker-compose restart SERVICE_NAME            # Restart
docker exec backend bash                       # Backend shell
docker exec database psql -U lsc -d lsc_library  # DB shell
```

---

**Last Updated:** January 28, 2026
