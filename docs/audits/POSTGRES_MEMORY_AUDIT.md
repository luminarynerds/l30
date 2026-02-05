# PostgreSQL Memory Settings Audit

**Date:** 2026-02-03
**Auditor:** Claude (Automated Audit)
**Scope:** work_mem and shared_buffers sizing relative to server RAM

---

## Executive Summary

The current PostgreSQL memory settings have **one significant issue** and **one optimization opportunity**:

| Setting | Current | Recommended | Status |
|---------|---------|-------------|--------|
| shared_buffers | 256MB | 512MB | **Undersized** |
| work_mem | 16MB | 4MB | **Oversized (Risk)** |
| effective_cache_size | 1GB | 1.5GB | Acceptable |
| maintenance_work_mem | 64MB (default) | 256MB | Not configured |

**Risk Level:** Medium - The `work_mem` setting poses a memory exhaustion risk under high concurrency.

---

## Current Configuration

### Container Resources (docker-compose.prod.yml)

```yaml
deploy:
  resources:
    limits:
      memory: 2G      # Hard limit
    reservations:
      memory: 1G      # Guaranteed minimum
```

### PostgreSQL Settings

| Setting | Value | Purpose |
|---------|-------|---------|
| max_connections | 100 | Maximum concurrent connections |
| shared_buffers | 256MB | Buffer pool for data caching |
| effective_cache_size | 1GB | Query planner cache estimate |
| work_mem | 16MB | Memory per sort/hash operation |
| maintenance_work_mem | 64MB (default) | Memory for VACUUM, CREATE INDEX |

### Application Connection Pool

```yaml
DB_POOL_SIZE: 10        # Base connections per instance
DB_MAX_OVERFLOW: 15     # Burst connections per instance
# Total per instance: 25 connections
```

---

## Detailed Analysis

### 1. shared_buffers: 256MB (UNDERSIZED)

**Current:** 256MB = 12.5% of 2GB container memory

**PostgreSQL Guidelines:**
- Dedicated servers: 25% of total RAM
- Shared systems: 15-25% of available RAM
- Containerized: Consider container limit, not host RAM

**Analysis:**
```
Container limit:     2GB
Recommended (25%):   512MB
Current setting:     256MB (50% of recommended)
```

**Impact:**
- More frequent disk I/O for data not in buffer cache
- Higher latency for repeated queries on same data
- Increased pressure on OS page cache

**Recommendation:** Increase to **512MB** (25% of container limit)

---

### 2. work_mem: 16MB (OVERSIZED - HIGH RISK)

**Current:** 16MB per operation

**PostgreSQL Guidelines:**
- This is allocated **per operation**, not per connection
- A single query can use multiple work_mem allocations (sorts, hashes, etc.)
- Complex queries can allocate 2-4x work_mem or more

**Worst-Case Memory Calculation:**
```
Scenario: High concurrency with complex queries

max_connections:           100
work_mem per operation:    16MB
Operations per query:      2-4 (typical for JOINs with sorts)

Conservative estimate:     100 × 16MB × 2 = 3.2GB
Aggressive estimate:       100 × 16MB × 4 = 6.4GB

Container limit:           2GB
```

**Risk:** Memory exhaustion causing OOM kills or query failures.

**Mitigating Factors:**
- Application uses connection pooling (25 connections per instance)
- Not all connections are active simultaneously
- Not all queries use full work_mem allocation

**Realistic Calculation with Connection Pool:**
```
Active connections (realistic):  25-50
work_mem per operation:          16MB
Operations per query:            2

Realistic peak:    50 × 16MB × 2 = 1.6GB (work_mem alone)
+ shared_buffers:  256MB
+ OS/PostgreSQL:   ~300MB
Total:             ~2.1GB (exceeds 2GB limit!)
```

**Recommendation:** Decrease to **4MB** (standard recommendation)

This provides:
- Safe memory envelope even at max concurrency
- Adequate memory for moderate sorts (handles ~100K rows efficiently)
- log_temp_files=0 already configured to alert when operations spill to disk

---

### 3. effective_cache_size: 1GB (ACCEPTABLE)

**Current:** 1GB = 50% of container memory

**PostgreSQL Guidelines:**
- This is a **hint to the query planner**, not actual allocation
- Should estimate total cache available (shared_buffers + OS cache)
- Typical: 50-75% of total RAM

**Analysis:**
```
Container limit:          2GB
Current setting:          1GB (50%)
Optimal range:            1GB - 1.5GB (50-75%)
```

**Impact:** The planner may be slightly conservative with index usage.

**Recommendation:** Consider increasing to **1.5GB** for better index utilization, but current setting is acceptable.

---

### 4. maintenance_work_mem: 64MB (NOT CONFIGURED)

**Current:** PostgreSQL default (64MB)

**PostgreSQL Guidelines:**
- Used for VACUUM, CREATE INDEX, ALTER TABLE ADD FOREIGN KEY
- Can be higher than work_mem (only one maintenance operation per session)
- Typical: 256MB-1GB for dedicated servers

**Analysis:**
```
Container limit:          2GB
Current (default):        64MB
Recommended:              256MB (12.5% of container)
```

**Impact:**
- Slower VACUUM operations
- Slower index creation
- More passes required for large table maintenance

**Recommendation:** Set to **256MB**

---

## Memory Budget Summary

### Current Configuration

| Component | Memory | Notes |
|-----------|--------|-------|
| shared_buffers | 256MB | Fixed allocation |
| work_mem (peak) | 1.6GB | 50 conn × 16MB × 2 ops |
| PostgreSQL overhead | ~200MB | Processes, catalogs |
| OS overhead | ~100MB | Container base |
| **Total (peak)** | **~2.2GB** | **Exceeds 2GB limit** |

### Recommended Configuration

| Component | Memory | Notes |
|-----------|--------|-------|
| shared_buffers | 512MB | Fixed allocation |
| work_mem (peak) | 400MB | 50 conn × 4MB × 2 ops |
| maintenance_work_mem | 256MB | Only during VACUUM |
| PostgreSQL overhead | ~200MB | Processes, catalogs |
| OS overhead | ~100MB | Container base |
| **Total (peak)** | **~1.5GB** | **Safe margin** |

---

## Recommended Changes

### docker-compose.prod.yml

```yaml
command:
  - "postgres"
  - "-c"
  - "max_connections=100"
  - "-c"
  - "shared_buffers=512MB"           # Increased from 256MB (25% of RAM)
  - "-c"
  - "effective_cache_size=1536MB"    # Increased from 1GB (75% of RAM)
  - "-c"
  - "work_mem=4MB"                   # Decreased from 16MB (safety)
  - "-c"
  - "maintenance_work_mem=256MB"     # Added (was default 64MB)
  # ... rest unchanged
```

### Summary of Changes

| Setting | Before | After | Change |
|---------|--------|-------|--------|
| shared_buffers | 256MB | 512MB | +100% |
| effective_cache_size | 1GB | 1536MB | +50% |
| work_mem | 16MB | 4MB | -75% |
| maintenance_work_mem | 64MB | 256MB | +300% |

---

## Additional Recommendations

### 1. Monitor work_mem Effectiveness

The `log_temp_files=0` setting is already enabled. Monitor logs for temp file usage:

```sql
-- Check for queries spilling to disk
SELECT query, temp_blks_read, temp_blks_written
FROM pg_stat_statements
WHERE temp_blks_written > 0
ORDER BY temp_blks_written DESC
LIMIT 10;
```

If many queries spill to disk with 4MB work_mem, consider increasing to 8MB.

### 2. Per-Session work_mem for Complex Queries

For specific complex operations (reports, analytics), increase work_mem temporarily:

```sql
SET work_mem = '64MB';
-- Run complex query
RESET work_mem;
```

### 3. Consider huge_pages

For production with larger shared_buffers:

```yaml
- "-c"
- "huge_pages=try"
```

Requires Linux host configuration.

### 4. Monitor Memory Usage

Add these alerts to monitoring/alerts.yaml:

```yaml
- alert: PostgresHighMemoryUsage
  expr: container_memory_usage_bytes{name="lsc-database"} / container_spec_memory_limit_bytes > 0.85
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: "PostgreSQL container memory usage above 85%"
```

---

## Testing Recommendations

Before applying changes to production:

1. **Load test** with realistic query patterns
2. **Monitor** `pg_stat_activity` for connection counts
3. **Check** temp file usage in logs
4. **Watch** container memory metrics during peak load

---

## Conclusion

The current configuration has a **memory safety issue** with `work_mem=16MB` that could cause OOM conditions under high concurrency. The recommended changes provide:

1. **Better cache utilization** (doubled shared_buffers)
2. **Memory safety** (reduced work_mem to prevent exhaustion)
3. **Faster maintenance** (increased maintenance_work_mem)
4. **Accurate planning** (adjusted effective_cache_size)

Priority: **High** - The work_mem reduction should be applied to prevent potential production incidents.
