# Monitoring, Logging, and CI/CD Setup Guide

## Overview

The Little Schitt Creek Library now includes comprehensive monitoring, logging, and CI/CD pipelines to ensure reliability, observability, and automated deployments.

## Table of Contents

1. [Monitoring Stack](#monitoring-stack)
2. [Centralized Logging](#centralized-logging)
3. [Health Checks](#health-checks)
4. [Metrics Collection](#metrics-collection)
5. [CI/CD Workflows](#cicd-workflows)
6. [Accessing Dashboards](#accessing-dashboards)
7. [Troubleshooting](#troubleshooting)

---

## Monitoring Stack

### Components

The monitoring stack consists of:

- **Prometheus**: Time-series metrics database
- **Grafana**: Visualization and dashboarding
- **Loki**: Log aggregation system
- **Promtail**: Log collection agent
- **PostgreSQL Exporter**: Database metrics
- **Redis Exporter**: Cache metrics

### Starting the Monitoring Stack

```bash
# Start production services with monitoring
cd /opt/lsc
docker-compose -f docker-compose.prod.yml -f docker-compose.monitoring.yml up -d

# Check monitoring services status
docker-compose -f docker-compose.monitoring.yml ps

# View logs
docker-compose -f docker-compose.monitoring.yml logs -f
```

### Stopping Monitoring Services

```bash
# Stop monitoring services (keeps data)
docker-compose -f docker-compose.monitoring.yml stop

# Stop and remove monitoring services
docker-compose -f docker-compose.monitoring.yml down

# Stop and remove with volumes (destroys data)
docker-compose -f docker-compose.monitoring.yml down -v
```

---

## Centralized Logging

### Loki Configuration

Loki is configured with:
- **Retention**: 30 days
- **Storage**: Local filesystem (can be extended to S3/GCS)
- **Rate Limiting**: 10MB/s ingestion rate

Configuration file: `/opt/lsc/monitoring/loki-config.yaml`

### Promtail Configuration

Promtail collects logs from:
- Docker containers (JSON logs)
- Nginx access logs
- Nginx error logs
- Application logs in `/opt/lsc/logs/`

Configuration file: `/opt/lsc/monitoring/promtail-config.yaml`

### Viewing Logs

#### Via Grafana (Recommended)

1. Access Grafana: http://localhost:3000
2. Navigate to **Explore**
3. Select **Loki** datasource
4. Use LogQL queries:

```logql
# All logs from backend service
{service="backend"}

# Error logs only
{service="backend"} |= "ERROR"

# Logs from last 1 hour
{service="backend"} [1h]

# Parse JSON logs
{service="backend"} | json | level="ERROR"
```

#### Via Loki API

```bash
# Query logs directly from Loki
curl -G -s "http://localhost:3100/loki/api/v1/query_range" \
  --data-urlencode 'query={service="backend"}' \
  --data-urlencode 'limit=100' | jq
```

---

## Health Checks

### Available Endpoints

The backend now provides comprehensive health check endpoints:

#### 1. Basic Liveness Check

```bash
# Quick check if service is alive
curl http://localhost:8000/api/v1/health/live

# Response
{
  "status": "alive",
  "service": "lsc-library",
  "timestamp": "2026-01-27T12:00:00Z"
}
```

#### 2. Readiness Check (Recommended for Load Balancers)

```bash
# Check if service is ready to handle requests
curl http://localhost:8000/api/v1/health/ready

# Response (when healthy)
{
  "status": "ready",
  "service": "lsc-library",
  "timestamp": "2026-01-27T12:00:00Z",
  "checks": {
    "database": {
      "status": "healthy"
    },
    "redis": {
      "status": "healthy"
    }
  }
}

# Response (when unhealthy) - HTTP 503
{
  "status": "unhealthy",
  "checks": {
    "database": {
      "status": "unhealthy",
      "error": "connection refused"
    }
  }
}
```

#### 3. Startup Probe

```bash
# Used during container initialization
curl http://localhost:8000/api/v1/health/startup
```

#### 4. Detailed Health Information

```bash
# Get detailed system information
curl http://localhost:8000/api/v1/health/detailed

# Response includes:
# - Database version and connection info
# - Redis version and memory usage
# - Application version and environment
```

### Docker Health Checks

All services have health checks configured in `docker-compose.prod.yml`:

```bash
# Check health of all services
docker-compose -f docker-compose.prod.yml ps

# View health check logs for a service
docker inspect lsc-backend-prod --format='{{json .State.Health}}' | jq
```

---

## Metrics Collection

### Prometheus Metrics

#### Backend Metrics

The FastAPI backend exposes Prometheus metrics at `/api/v1/metrics`:

```bash
# View all metrics
curl http://localhost:8000/api/v1/metrics

# Common metrics include:
# - http_requests_total: Total HTTP requests
# - http_request_duration_seconds: Request latency
# - http_requests_inprogress: Active requests
# - process_cpu_seconds_total: CPU usage
# - process_resident_memory_bytes: Memory usage
```

#### Database Metrics

PostgreSQL metrics are exposed by postgres-exporter:

```bash
# View database metrics
curl http://localhost:9187/metrics

# Key metrics:
# - pg_stat_database_*: Database statistics
# - pg_stat_activity_*: Connection pool status
# - pg_stat_user_tables_*: Table statistics
```

#### Redis Metrics

Redis metrics are exposed by redis-exporter:

```bash
# View cache metrics
curl http://localhost:9121/metrics

# Key metrics:
# - redis_connected_clients: Active connections
# - redis_memory_used_bytes: Memory usage
# - redis_keyspace_hits_total: Cache hits
# - redis_keyspace_misses_total: Cache misses
```

### Querying Metrics

#### Via Prometheus UI

1. Access Prometheus: http://localhost:9090
2. Go to **Graph** tab
3. Enter PromQL queries:

```promql
# Request rate
rate(http_requests_total[5m])

# 95th percentile latency
histogram_quantile(0.95, http_request_duration_seconds_bucket)

# Error rate
rate(http_requests_total{status=~"5.."}[5m])

# Database connections
pg_stat_database_numbackends

# Redis memory usage
redis_memory_used_bytes
```

#### Via Grafana (Recommended)

1. Access Grafana: http://localhost:3000
2. Create or import dashboards
3. Use Prometheus datasource

---

## CI/CD Workflows

### Security Scanning

**Workflow**: `.github/workflows/security-scan.yml`

Runs on:
- Push to main/develop branches
- Pull requests
- Weekly schedule (Sundays)

**Features**:
- Dependency vulnerability scanning (pip-audit, safety)
- Secret scanning (TruffleHog)
- Python code security analysis (Bandit)
- **Security failures now block builds** (no more `|| true`)
- Pip caching for faster runs

```bash
# Manually trigger security scan
gh workflow run security-scan.yml
```

### Docker Image Building

**Workflow**: `.github/workflows/build-images.yml`

Builds and pushes Docker images to GitHub Container Registry (GHCR).

**Features**:
- Multi-stage builds with layer caching
- Vulnerability scanning with Trivy
- SARIF reports to GitHub Security tab
- Builds for: backend, frontend, nginx
- Critical/High vulnerabilities fail the build

**Triggering**:
```bash
# Automatic on push to main/develop
git push origin main

# Manual trigger
gh workflow run build-images.yml
```

**Image Tags**:
- `latest`: Latest main branch build
- `<branch>`: Branch-specific builds
- `<sha>`: Commit-specific builds
- `v*`: Version tags

**Accessing Images**:
```bash
# Pull images
docker pull ghcr.io/your-org/lsc-library/backend:latest
docker pull ghcr.io/your-org/lsc-library/frontend:latest
docker pull ghcr.io/your-org/lsc-library/nginx:latest
```

### Production Deployment

**Workflow**: `.github/workflows/deploy-production.yml`

**Manual trigger only** for safety:

```bash
# Deploy using GitHub CLI
gh workflow run deploy-production.yml \
  --field environment=production \
  --field docker_tag=latest \
  --field skip_backup=false

# Deploy specific version
gh workflow run deploy-production.yml \
  --field environment=production \
  --field docker_tag=v1.2.3 \
  --field skip_backup=false
```

**Deployment Process**:

1. **Pre-deployment checks**: Verify images and run tests
2. **Database backup**: Automatic backup before deployment
3. **Deploy**: Rolling update with zero downtime
4. **Health verification**: Automated health checks
5. **Smoke tests**: Basic functionality tests
6. **Rollback**: Automatic rollback on failure

**Required Secrets**:
- `DEPLOY_HOST`: Server hostname/IP
- `DEPLOY_USER`: SSH user
- `DEPLOY_SSH_KEY`: Private SSH key
- `GITHUB_TOKEN`: Auto-provided by GitHub

---

## Accessing Dashboards

### Grafana

**URL**: http://localhost:3000 (production) or https://littleschitt.com/grafana

**Default Credentials**:
- Username: `admin`
- Password: Set via `GRAFANA_ADMIN_PASSWORD` environment variable (default: `changeme`)

**Change Password**:
```bash
# Update .env file
echo "GRAFANA_ADMIN_PASSWORD=your-secure-password" >> .env

# Restart Grafana
docker-compose -f docker-compose.monitoring.yml restart grafana
```

**Datasources** (pre-configured):
- Loki: Log aggregation
- Prometheus: Metrics collection

**Recommended Dashboards**:
1. Import dashboard ID `1860` - Node Exporter Full
2. Import dashboard ID `763` - Redis Dashboard
3. Import dashboard ID `9628` - PostgreSQL Database
4. Create custom dashboards for LSC-specific metrics

### Prometheus

**URL**: http://localhost:9090

**Features**:
- Query metrics using PromQL
- View configured targets
- Examine alerting rules
- Browse metrics catalog

**No authentication** by default (localhost only)

### Loki

**URL**: http://localhost:3100

**API Endpoints**:
- `/ready`: Health check
- `/metrics`: Prometheus metrics
- `/loki/api/v1/query`: Query logs
- `/loki/api/v1/query_range`: Range queries

**Use Grafana** for log visualization (preferred over direct API access)

---

## Nginx Configuration for External Access

To expose monitoring dashboards externally (optional):

1. Add to nginx configuration:

```nginx
# Grafana
location /grafana/ {
    proxy_pass http://grafana:3000/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}

# Prometheus (admin only - add authentication)
location /prometheus/ {
    auth_basic "Restricted";
    auth_basic_user_file /etc/nginx/.htpasswd;
    proxy_pass http://prometheus:9090/;
}
```

2. Create htpasswd file for authentication:
```bash
htpasswd -c /etc/nginx/.htpasswd admin
```

3. Restart nginx:
```bash
docker-compose -f docker-compose.prod.yml restart nginx
```

---

## Troubleshooting

### Monitoring Services Won't Start

```bash
# Check logs
docker-compose -f docker-compose.monitoring.yml logs

# Check for port conflicts
netstat -tulpn | grep -E '3000|3100|9090'

# Ensure monitoring directory exists
ls -la /opt/lsc/monitoring/

# Check file permissions
ls -la /opt/lsc/monitoring/*.yaml
```

### No Metrics in Prometheus

```bash
# Check Prometheus targets
curl http://localhost:9090/api/v1/targets | jq

# Test backend metrics endpoint
curl http://localhost:8000/api/v1/metrics

# Check exporters
curl http://localhost:9187/metrics  # PostgreSQL
curl http://localhost:9121/metrics  # Redis
```

### No Logs in Loki

```bash
# Check Promtail is running
docker logs lsc-promtail-prod

# Verify Loki is ready
curl http://localhost:3100/ready

# Check Promtail can reach Loki
docker-compose -f docker-compose.monitoring.yml exec promtail \
  wget -O- http://loki:3100/ready
```

### Health Checks Failing

```bash
# Test health endpoints directly
curl -v http://localhost:8000/api/v1/health/ready

# Check database connectivity
docker-compose -f docker-compose.prod.yml exec backend \
  python -c "from app.core.database import engine; print(engine.url)"

# Check Redis connectivity
docker-compose -f docker-compose.prod.yml exec backend \
  python -c "import redis; r=redis.from_url('redis://redis:6379'); print(r.ping())"
```

### Deployment Workflow Fails

```bash
# Check workflow runs
gh run list --workflow=deploy-production.yml

# View specific run logs
gh run view <run-id> --log

# Verify SSH connectivity
ssh -i ~/.ssh/deploy_key user@host "cd /opt/lsc && docker-compose ps"

# Check server disk space
ssh user@host "df -h /opt/lsc"
```

---

## Performance Impact

The monitoring stack is configured with resource limits:

| Service | CPU Limit | Memory Limit | Impact |
|---------|-----------|--------------|--------|
| Prometheus | 1 core | 1GB | Low |
| Grafana | 1 core | 512MB | Low |
| Loki | 1 core | 512MB | Low |
| Promtail | 0.5 core | 256MB | Minimal |
| Exporters | 0.25 core | 128MB | Minimal |

**Total overhead**: ~2.5GB RAM, ~3 CPU cores

The health check endpoints are designed to be lightweight:
- `/health/live`: <1ms response time
- `/health/ready`: ~10-50ms (includes DB/Redis checks)
- No significant performance impact on application

---

## Data Retention

### Logs (Loki)
- **Retention**: 30 days
- **Location**: `/tmp/loki` (inside container)
- **Volume**: `lsc_loki_data`

### Metrics (Prometheus)
- **Retention**: 30 days or 10GB (whichever comes first)
- **Location**: `/prometheus` (inside container)
- **Volume**: `lsc_prometheus_data`

### Backups
- **Location**: `/opt/lsc/backups/`
- **Pre-deployment backups**: Timestamped directories
- **Manual cleanup**: Required periodically

---

## Security Considerations

1. **Monitoring dashboards** are bound to `127.0.0.1` by default
2. **Change default passwords** immediately in production
3. **Use HTTPS** when exposing dashboards externally
4. **Implement authentication** for Prometheus/Loki
5. **Rotate deployment SSH keys** regularly
6. **Review security scan results** before deployments
7. **Enable audit logging** in Grafana

---

## Next Steps

1. **Configure Alerting**: Set up Alertmanager for notifications
2. **Create Dashboards**: Build custom Grafana dashboards
3. **Set up Remote Storage**: Configure S3/GCS for long-term storage
4. **Add More Exporters**: Node exporter, cAdvisor for container metrics
5. **Configure Notifications**: Slack/Email for deployment events
6. **Implement SLOs**: Define and monitor Service Level Objectives

---

## Support

For issues or questions:
- Check logs: `docker-compose -f docker-compose.monitoring.yml logs`
- Review this documentation
- Check application logs in `/opt/lsc/logs/`
- Consult upstream documentation:
  - [Prometheus](https://prometheus.io/docs/)
  - [Grafana](https://grafana.com/docs/)
  - [Loki](https://grafana.com/docs/loki/)
