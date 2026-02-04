# LSC Performance Testing Guide

Comprehensive performance testing suite for the LibrarySystem Collective (LSC) library management system. Tests include load testing with concurrent users, database query performance, Redis cache efficiency, and system resource monitoring.

## Quick Start

### Prerequisites

```bash
# Install dependencies
pip install locust pytest pytest-asyncio psutil

# Optional: for database monitoring
pip install sqlalchemy redis
```

### Running Performance Tests

#### 1. Run All Tests (Quick)

```bash
bash backend/scripts/run_performance_tests.sh
# Optional: specify users, spawn rate, and duration
bash backend/scripts/run_performance_tests.sh 100 10 "10m"
```

#### 2. Run Individual Test Suites

**Load Performance Tests (Pytest):**
```bash
cd backend
pytest tests/test_performance_load.py -v -s
```

**Database Performance Tests:**
```bash
cd backend
pytest tests/test_performance_database.py -v -s
```

**Concurrent User Load Test (Locust):**
```bash
cd backend
locust -f tests/locustfile.py -u 50 -r 5 --run-time 5m http://localhost:8000

# Or with web UI:
locust -f tests/locustfile.py http://localhost:8000
# Then open http://localhost:8089
```

#### 3. Monitor System Performance

```bash
cd backend
python scripts/performance_monitor.py \
  --duration 300 \
  --interval 2 \
  --output system_metrics.json
```

## Test Suites

### 1. Load Performance Tests (`test_performance_load.py`)

Tests API response times and concurrent user behavior.

**Tests:**
- **Small Dataset Search**: 50 searches on < 10k items
- **Large Dataset Search**: 50 searches on 100k+ items with caching
- **50 Concurrent Users**: Simulates typical library hours
- **100 Concurrent Users**: Stress test scenario
- **Health Endpoint**: Very fast response time baseline
- **Catalog Endpoint**: Typical search performance

**Performance Targets:**
- Small dataset search: < 500ms average
- Large dataset search: < 1000ms average
- 50 concurrent users: < 800ms average response
- 100 concurrent users (stress): < 5000ms p95
- Health endpoint: < 50ms average
- Success rate: > 80%

**Metrics Collected:**
- Min/Max/Average/Median/P95/P99 response times
- Success/failure rates
- Cache hit rates
- Database query performance
- Memory usage

### 2. Database Performance Tests (`test_performance_database.py`)

Tests query performance on heavy tables and indexes.

**Test Categories:**

#### Catalog Index Performance
- Title search (should use index)
- ISBN lookup (should be < 50ms)
- Author filtering

#### Circulation Query Performance
- Patron checkout history (typical 100 items)
- Active checkouts query (all checked-out items)
- Overdue items detection (daily job)
- Hold queue queries

#### Aggregation Queries
- Checkout statistics (by item type)
- Patron activity reports (last 30 days)
- Fine revenue calculations

#### Join Performance
- Items with copies and checkout history
- Patron with checkouts, holds, and fines

#### Index Effectiveness
- EXPLAIN plans for critical queries
- Identifies missing indexes

#### Bulk Operations
- Bulk fine generation (simulates daily job)
- Batch updates performance

**Performance Targets:**
- Title search: < 200ms average
- ISBN lookup: < 50ms average
- Checkout history: < 150ms average
- Overdue detection: < 300ms average
- Aggregation queries: < 500ms average
- Bulk operations: < 300ms average

### 3. Locust Load Test (`locustfile.py`)

Realistic user behavior simulation with 50+ concurrent users.

**User Behaviors (weighted):**
- 20% - Catalog search (most common)
- 15% - Advanced search
- 10% - Unified cross-source search
- 8% - View checkouts
- 5% - View holds
- 4% - View favorites
- 3% - Add to favorites
- 2% - View new releases
- 1% - View staff picks

**Performance Metrics:**
- Per-endpoint response times (min/max/avg)
- Slow request tracking (> 1000ms)
- Error tracking by endpoint
- Success/failure rates

**Running Locust:**

```bash
# Headless mode (production-like)
locust -f tests/locustfile.py -u 50 -r 5 --run-time 5m --headless \
  --csv=results http://localhost:8000

# Web UI mode (real-time monitoring)
locust -f tests/locustfile.py http://localhost:8000
# Open http://localhost:8089 in browser
```

### 4. Performance Monitoring (`performance_monitor.py`)

Real-time system, Redis, and database monitoring during load tests.

**Monitored Metrics:**

**System:**
- CPU usage (process and system)
- Memory usage (RSS, VMS, peak)
- Thread count
- Open file descriptors
- Disk usage

**Redis:**
- Memory usage (current, peak)
- Operations per second
- Connected clients
- Key counts
- Expiration stats

**Database:**
- Active connections
- Connection pool usage
- Cache hit ratio
- Slow query detection (> 100ms)

**Usage:**

```bash
# Monitor all systems
python scripts/performance_monitor.py --duration 300 --output metrics.json

# Monitor Redis only
python scripts/performance_monitor.py --redis-only

# Monitor database only
python scripts/performance_monitor.py --db-only --database-url postgresql://user:pass@localhost/lsc
```

## Expected Performance Baselines

### API Response Times

| Endpoint | Expected | Target | Stress Test |
|----------|----------|--------|-------------|
| Health Check | < 50ms | < 100ms | < 200ms |
| Catalog Search | < 500ms | < 1000ms | < 2000ms |
| Unified Search | < 800ms | < 1500ms | < 3000ms |
| Checkout List | < 300ms | < 500ms | < 1500ms |
| Advanced Search | < 600ms | < 1200ms | < 2500ms |

### Database Performance

| Query Type | Expected | Target | Max |
|-----------|----------|--------|-----|
| Title Search | < 100ms | < 200ms | < 500ms |
| ISBN Lookup | < 30ms | < 50ms | < 100ms |
| Author Filter | < 150ms | < 300ms | < 500ms |
| Checkout History | < 100ms | < 150ms | < 300ms |
| Overdue Detection | < 200ms | < 300ms | < 500ms |

### System Resources

| Resource | Target | Warning | Critical |
|----------|--------|---------|----------|
| Memory (50 users) | < 300MB | > 400MB | > 500MB |
| Memory (100 users) | < 400MB | > 500MB | > 600MB |
| CPU Usage | < 60% | > 75% | > 90% |
| Cache Hit Rate | > 70% | < 60% | < 40% |

## Analyzing Results

### Key Metrics to Review

1. **Response Time Distribution**
   - Average: Overall performance
   - P95/P99: Tail latency (affects user experience)
   - Max: Identifies worst cases

2. **Success Rate**
   - Should be > 90% under normal load
   - Should be > 70% under stress (100+ concurrent)
   - Lower rates indicate capacity issues

3. **Cache Hit Rate**
   - > 70%: Healthy
   - 50-70%: Could improve
   - < 50%: Investigate cache strategy

4. **Database Metrics**
   - Slow queries (> 500ms) indicate index opportunities
   - High active connections suggest pool exhaustion
   - Low cache hit ratio indicates missing indexes

5. **Error Analysis**
   - 429 (Rate Limited): Adjust limits
   - 500 (Server Error): Check logs
   - 503 (Unavailable): Connection pool or database issues

### Identifying Bottlenecks

1. **If p95 latency > 1000ms**
   - Check slow query logs
   - Review database indexes
   - Consider caching strategy
   - Profile database connections

2. **If cache hit rate < 70%**
   - Review cache TTL settings
   - Check cache key strategy
   - Monitor Redis memory
   - Consider cache warming

3. **If memory usage > 500MB**
   - Profile for memory leaks
   - Check connection pool settings
   - Review large query result sets
   - Monitor background jobs

4. **If success rate < 90%**
   - Check rate limiting configuration
   - Review error logs
   - Increase connection pool size
   - Consider horizontal scaling

## Configuration Tuning

### Database Connection Pool

Adjust in `backend/app/core/config.py`:

```python
DB_POOL_SIZE = 20  # Default connections
DB_MAX_OVERFLOW = 30  # Additional temporary connections
DB_POOL_TIMEOUT = 30  # Connection timeout (seconds)
DB_POOL_RECYCLE = 3600  # Recycle connections (seconds)
```

**Tuning Guide:**
- Increase `DB_POOL_SIZE` if seeing connection pool exhaustion
- Increase `DB_MAX_OVERFLOW` to handle traffic spikes
- Monitor with: `SELECT * FROM pg_stat_activity`

### Redis Configuration

Adjust in `.env`:

```
REDIS_URL=redis://redis:6379/0
REDIS_MAX_CONNECTIONS=50
CACHE_TTL=3600  # Cache time-to-live (seconds)
```

**Tuning Guide:**
- Monitor memory with `redis-cli INFO memory`
- Set eviction policy for out-of-memory scenarios
- Increase TTL for stable data

### API Rate Limiting

Adjust in `backend/app/core/config.py`:

```python
RATE_LIMIT_LOGIN = "5/minute"
RATE_LIMIT_REGISTER = "10/minute"
RATE_LIMIT_SEARCH = "100/minute"  # Per user
```

### Application Settings

Key environment variables in `.env`:

```
REQUEST_LOGGING_ENABLED=true  # Enable request logging
ENABLE_MEMORY_PROFILING=false  # Enable memory profiling (performance hit)
MEMORY_PROFILE_SAMPLE_RATE=0.01  # 1% of requests
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR
```

## Load Testing Scenarios

### Scenario 1: Normal Library Hours (50 users)

```bash
locust -f tests/locustfile.py -u 50 -r 10 --run-time 30m http://localhost:8000
```

Expected:
- Average response: 200-400ms
- P95 response: 500-800ms
- Success rate: > 95%
- Cache hit rate: > 80%

### Scenario 2: Peak Hours (100 users)

```bash
locust -f tests/locustfile.py -u 100 -r 20 --run-time 15m http://localhost:8000
```

Expected:
- Average response: 400-700ms
- P95 response: 1000-1500ms
- Success rate: > 90%
- Cache hit rate: > 75%

### Scenario 3: Stress Test (200+ users)

```bash
locust -f tests/locustfile.py -u 200 -r 50 --run-time 5m http://localhost:8000
```

Expected:
- Average response: 700-1500ms
- P95 response: 2000-3000ms
- Success rate: > 70%
- Cache hit rate: > 60%
- Some 429 (rate limit) responses acceptable

### Scenario 4: Database Intensive (small concurrent, many queries)

```bash
pytest tests/test_performance_database.py -v -s
```

Expected:
- Bulk queries: < 500ms
- Individual queries: < 200ms
- No index scans on critical tables

## Continuous Performance Monitoring

### Grafana Dashboards

Pre-configured dashboards available at:
- **API Performance**: Shows response times, error rates
- **Database Performance**: Query times, index efficiency
- **Infrastructure**: CPU, memory, disk, network

### Prometheus Metrics

Key metrics to alert on:

```yaml
# High latency alert
- alert: HighAPILatency
  expr: histogram_quantile(0.95, api_request_duration_ms) > 1000

# High error rate
- alert: HighErrorRate
  expr: rate(api_errors_total[5m]) > 0.05

# Database connection exhaustion
- alert: DBConnectionPoolExhausted
  expr: db_connection_pool_used / db_connection_pool_size > 0.9

# Redis memory warning
- alert: RedisMemoryHigh
  expr: redis_memory_used_bytes / redis_memory_max_bytes > 0.85
```

## CI/CD Integration

### GitHub Actions

Example workflow in `.github/workflows/performance-test.yml`:

```yaml
name: Performance Tests
on: [push, pull_request]

jobs:
  performance:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
      redis:
        image: redis:7
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
      - run: pip install -r requirements.txt
      - run: pytest tests/test_performance_*.py -v
      - uses: actions/upload-artifact@v3
        with:
          name: performance-results
          path: performance_reports/
```

## Troubleshooting

### Locust Issues

**"Connection refused"**: Ensure LSC server is running
```bash
curl http://localhost:8000/api/v1/health
```

**"No module named locust"**: Install with pip
```bash
pip install locust
```

**Web UI not accessible**: Check firewall, default is http://localhost:8089

### Database Performance Issues

**Slow queries**: Check PostgreSQL logs
```sql
-- Find slow queries
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY mean_exec_time DESC
LIMIT 10;
```

**Index not being used**: Run EXPLAIN ANALYZE
```sql
EXPLAIN ANALYZE
SELECT * FROM catalog_items WHERE title ILIKE '%test%' LIMIT 50;
```

### Memory Issues

**High memory usage**: Check for memory leaks
```bash
python scripts/performance_monitor.py --duration 600 --output metrics.json
# Review memory_samples in output
```

**Redis out of memory**: Check cache effectiveness
```bash
redis-cli INFO memory
redis-cli INFO stats
redis-cli DBSIZE
```

## References

- [FastAPI Performance](https://fastapi.tiangolo.com/deployment/concepts/#performance)
- [SQLAlchemy Performance](https://docs.sqlalchemy.org/en/20/faq/performance.html)
- [PostgreSQL Query Optimization](https://www.postgresql.org/docs/current/using-explain.html)
- [Redis Performance](https://redis.io/docs/management/optimization/)
- [Locust Documentation](https://locust.io/)

## Next Steps

1. **Baseline**: Run full test suite to establish current performance
2. **Identify**: Review results to find top 3 bottlenecks
3. **Optimize**: Apply targeted optimizations
4. **Validate**: Re-run tests to confirm improvements
5. **Monitor**: Set up continuous monitoring in production
