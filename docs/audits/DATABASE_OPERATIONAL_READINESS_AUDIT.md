# Database Operational Readiness Audit

**Audit Date:** 2026-02-01
**System:** Little Schitt Creek Library (LSC)
**Database:** PostgreSQL 16 (pgvector/pgvector:pg16-alpine)
**Environment:** Docker Compose Production

---

## Executive Summary

This audit evaluates the PostgreSQL operational readiness for the LSC Library system. While the system has robust application-level monitoring and connection pool management, critical database-level maintenance operations (VACUUM, ANALYZE) are not explicitly scheduled, and dead tuple/bloat monitoring is missing.

| Category | Status | Risk Level |
|----------|--------|------------|
| Connection Pool Monitoring | Complete | Low |
| Slow Query Logging | Partial | Medium |
| Database Size Monitoring | Partial | Medium |
| VACUUM/ANALYZE Scheduling | Missing | High |
| Dead Tuple/Bloat Monitoring | Missing | High |
| Replication Lag Monitoring | N/A | High (no HA) |

---

## 1. VACUUM and ANALYZE Scheduling

### Current Status: NOT CONFIGURED (Relying on PostgreSQL Defaults)

**Location:** `docker-compose.prod.yml:14`

The PostgreSQL container only configures basic connection and memory parameters:
```yaml
POSTGRES_INITDB_ARGS: "-c max_connections=100 -c shared_buffers=256MB -c effective_cache_size=1GB -c work_mem=16MB"
```

**What's Missing:**
- No explicit autovacuum tuning parameters
- No scheduled VACUUM ANALYZE jobs
- No REINDEX scheduling for fragmented indices

**Risk:**
- PostgreSQL autovacuum uses defaults, which may not be optimal for the library's workload
- No visibility into autovacuum effectiveness
- Potential for transaction ID wraparound (alert exists at 1 billion but no prevention)

**PostgreSQL Autovacuum Defaults (not tuned):**
- `autovacuum_vacuum_threshold`: 50 rows
- `autovacuum_analyze_threshold`: 50 rows
- `autovacuum_vacuum_scale_factor`: 0.2 (20%)
- `autovacuum_analyze_scale_factor`: 0.1 (10%)

### Recommendation

Add autovacuum tuning and maintenance scheduling:

```yaml
# docker-compose.prod.yml - Add to POSTGRES_INITDB_ARGS or command
command:
  - "postgres"
  - "-c"
  - "autovacuum_vacuum_scale_factor=0.05"
  - "-c"
  - "autovacuum_analyze_scale_factor=0.02"
  - "-c"
  - "autovacuum_vacuum_cost_limit=1000"
  - "-c"
  - "autovacuum_max_workers=4"
  - "-c"
  - "log_autovacuum_min_duration=1000"
```

---

## 2. Table Bloat and Dead Tuple Monitoring

### Current Status: NOT IMPLEMENTED

**What's Missing:**
- No monitoring for `pg_stat_user_tables.n_dead_tup`
- No bloat estimation queries or metrics
- No alerts for dead tuple accumulation
- No table-specific maintenance tracking

**Risk:**
- Table bloat can significantly degrade query performance
- No early warning system for tables requiring maintenance
- Potential disk space issues from bloated tables/indices

### Recommendation

Add to `monitoring/alerts.yaml`:

```yaml
# Dead Tuple Accumulation Alert
- alert: HighDeadTupleCount
  expr: pg_stat_user_tables_n_dead_tup > 100000
  for: 1h
  labels:
    severity: warning
    component: database
  annotations:
    summary: "High dead tuple count in table {{ $labels.relname }}"
    description: "Table {{ $labels.relname }} has {{ $value }} dead tuples. Consider manual VACUUM."

# Table Bloat Ratio Alert
- alert: HighTableBloatRatio
  expr: (pg_stat_user_tables_n_dead_tup / (pg_stat_user_tables_n_live_tup + 1)) > 0.2
  for: 2h
  labels:
    severity: warning
    component: database
  annotations:
    summary: "High table bloat ratio detected"
    description: "Table {{ $labels.relname }} has {{ $value | humanizePercentage }} dead tuple ratio."
```

---

## 3. Connection Pool Monitoring

### Current Status: COMPLETE

**Location:** `backend/app/core/database.py:15-29`

**Configuration:**
```python
pool_size = 20          # Concurrent connections
max_overflow = 30       # Burst capacity (up to 50 total)
pool_timeout = 30       # 30s wait for connection
pool_pre_ping = True    # Validates connections before use
pool_recycle = 3600     # Recycles connections hourly
command_timeout = 60    # Query timeout
```

**Monitoring Endpoints:**
- `/api/v1/health/db` - Returns pool status (size, checked-in/out, overflow)
- Query latency measurements with 100ms degradation threshold

**Alerts Configured (`monitoring/alerts.yaml:107-126`):**
- `HighDatabaseConnections` - Warning at >80 connections
- `DatabaseConnectionPoolExhausted` - Critical at >95 connections

### Assessment: Adequate

The connection pool is well-configured with appropriate timeouts, health checks, and monitoring. The pool_pre_ping ensures stale connections are detected.

---

## 4. Slow Query Logging Configuration

### Current Status: PARTIAL (Application-Level Only)

**Application-Level Tracking (`backend/app/core/query_profiler.py`):**
- Default threshold: 500ms
- SQLAlchemy event hooks for timing
- Records: duration_ms, rows_affected, table_names
- API endpoint: `/api/v1/monitoring/metrics/slow-queries`

**What's Missing:**
- PostgreSQL `log_min_duration_statement` not configured
- `pg_stat_statements` extension not enabled
- No EXPLAIN ANALYZE for slow queries
- No slow query log files from PostgreSQL

**Risk:**
- Application-level profiling adds slight overhead
- Cannot capture queries outside application context
- No execution plan visibility for optimization

### Recommendation

Add to PostgreSQL configuration:

```yaml
# docker-compose.prod.yml - Add to command
command:
  - "postgres"
  - "-c"
  - "log_min_duration_statement=500"
  - "-c"
  - "log_statement=none"
  - "-c"
  - "log_lock_waits=on"
  - "-c"
  - "log_temp_files=0"
```

Enable pg_stat_statements extension:

```sql
-- Add to initialization script
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

---

## 5. Database Size Monitoring and Alerts

### Current Status: PARTIAL

**What Exists:**
- Health check script queries database size (`scripts/health-check.sh`)
- Prometheus postgres-exporter collects `pg_database_size_bytes`
- Disk usage alerts at 85% (warning) and 95% (critical)

**What's Missing:**
- No per-table size monitoring or alerts
- No index size monitoring
- No growth rate trending
- No predictive capacity alerts

### Recommendation

Add table/index size alerts:

```yaml
# monitoring/alerts.yaml
- alert: LargeTableSize
  expr: pg_stat_user_tables_size_bytes > 1073741824  # 1GB
  for: 30m
  labels:
    severity: info
    component: database
  annotations:
    summary: "Large table detected: {{ $labels.relname }}"
    description: "Table {{ $labels.relname }} is {{ $value | humanize1024 }} bytes."

- alert: HighIndexBloat
  expr: (pg_index_size_bytes / pg_table_size_bytes) > 1.5
  for: 1h
  labels:
    severity: warning
    component: database
  annotations:
    summary: "Index bloat detected for {{ $labels.relname }}"
    description: "Index is {{ $value }}x the size of the table data."
```

---

## 6. Replication Lag Monitoring

### Current Status: NOT APPLICABLE (Single Instance)

**Current Architecture:**
- Single PostgreSQL container
- No read replicas or hot standby configured
- Daily backups to local storage (2 AM UTC)

**Alert Exists (`monitoring/alerts.yaml:139-148`):**
```yaml
- alert: HighDatabaseReplicationLag
  expr: pg_replication_lag_seconds > 10
```
This alert will never fire as no replication is configured.

### Risk Assessment: HIGH

- No high availability (single point of failure)
- RTO depends on backup restoration time
- RPO is limited to last backup (up to 24 hours of data loss)

### Recommendation

For production readiness, consider:

1. **Minimum:** Add streaming replication with hot standby
2. **Recommended:** Use managed PostgreSQL (AWS RDS, Cloud SQL) with automatic failover
3. **If staying Docker:** Configure pg-failover with Patroni or repmgr

---

## 7. Additional Findings

### 7.1 Transaction ID Wraparound Prevention

**Alert Exists (`monitoring/alerts.yaml:151-159`):**
```yaml
- alert: DatabaseTransactionIdWrapAround
  expr: pg_database_age > 1000000000
```

**Status:** Alert-only, no automated prevention. PostgreSQL will force autovacuum freeze at ~200 million transactions before wraparound.

### 7.2 Long Running Query Detection

**Alert Exists (`monitoring/alerts.yaml:129-138`):**
```yaml
- alert: LongRunningQueries
  expr: pg_stat_activity_longest_running_seconds > 300
```

**Status:** Adequate for detecting runaway queries.

### 7.3 Backup Verification

**Exists (`scripts/verify-backups.sh`):**
- Size validation (warns if < 1MB)
- 30-day retention
- Slack notifications

**Missing:**
- Automated backup restoration testing
- Point-in-time recovery capability

---

## Summary of Required Actions

### High Priority - IMPLEMENTED

| Action | Location | Status |
|--------|----------|--------|
| Add autovacuum tuning parameters | docker-compose.prod.yml | **DONE** |
| Enable pg_stat_statements | scripts/init-db.sql | **DONE** |
| Add dead tuple monitoring alerts | monitoring/alerts.yaml | **DONE** |
| Configure log_min_duration_statement | docker-compose.prod.yml | **DONE** |
| Add per-table size monitoring | monitoring/alerts.yaml | **DONE** |
| Implement index bloat detection | monitoring/alerts.yaml | **DONE** |
| Add vacuum effectiveness tracking | monitoring/alerts.yaml | **DONE** |

### Remaining Medium Priority (Plan for Next Quarter)

| Action | Location | Effort |
|--------|----------|--------|
| Create Grafana dashboard for database maintenance | Grafana | Medium |
| Add automated vacuum effectiveness trending | Custom dashboard | Medium |

### Long-term (Architectural Improvements)

| Action | Impact | Effort |
|--------|--------|--------|
| Configure streaming replication | High availability | High |
| Implement automated backup restoration testing | Data integrity | Medium |
| Migrate to managed database service | Reduced operational burden | High |

---

## Changes Implemented

### 1. PostgreSQL Configuration (`docker-compose.prod.yml`)

Added comprehensive PostgreSQL tuning:

```yaml
command:
  - "postgres"
  # Autovacuum tuning
  - "-c" - "autovacuum_vacuum_scale_factor=0.05"
  - "-c" - "autovacuum_analyze_scale_factor=0.02"
  - "-c" - "autovacuum_vacuum_cost_limit=1000"
  - "-c" - "autovacuum_max_workers=4"
  - "-c" - "log_autovacuum_min_duration=1000"
  # Slow query logging
  - "-c" - "log_min_duration_statement=500"
  - "-c" - "log_lock_waits=on"
  - "-c" - "log_temp_files=0"
  # Query analysis
  - "-c" - "shared_preload_libraries=pg_stat_statements"
  - "-c" - "pg_stat_statements.track=all"
```

### 2. New Alert Rules (`monitoring/alerts.yaml`)

Added 8 new database maintenance alerts:
- `HighDeadTupleCount` - Warning at 100k dead tuples
- `CriticalDeadTupleCount` - Critical at 1M dead tuples
- `HighTableBloatRatio` - Warning when dead/live ratio > 20%
- `LargeTableSize` - Info when table > 1GB
- `PotentialIndexBloat` - Warning when index > 2x table size
- `AutovacuumNotRunning` - Warning if no vacuum in 24h
- `AnalyzeNotRunning` - Warning if no analyze in 48h

### 3. Database Initialization (`scripts/init-db.sql`)

Created initialization script with:
- pg_stat_statements extension
- pg_trgm extension for fuzzy search
- `get_table_bloat_estimate()` function
- `v_table_maintenance_status` view for monitoring

---

## Files Reviewed

- `/home/user/lsc/docker-compose.prod.yml` - PostgreSQL configuration
- `/home/user/lsc/backend/app/core/database.py` - Connection pool settings
- `/home/user/lsc/backend/app/core/query_profiler.py` - Slow query tracking
- `/home/user/lsc/backend/app/services/scheduler_service.py` - Scheduled jobs
- `/home/user/lsc/monitoring/alerts.yaml` - Prometheus alert rules
- `/home/user/lsc/scripts/health-check.sh` - Health check script
- `/home/user/lsc/scripts/backup-restore.sh` - Backup system

---

*Audit completed by automated analysis. Review with database administrator before implementing changes.*
