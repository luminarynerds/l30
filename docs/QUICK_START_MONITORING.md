# Quick Start: Monitoring & CI/CD

## 5-Minute Setup

### 1. Start Monitoring Stack

```bash
cd /opt/lsc

# Start production services with monitoring
docker-compose -f docker-compose.prod.yml -f docker-compose.monitoring.yml up -d

# Wait for services to be healthy (60 seconds)
sleep 60

# Check all services are running
docker-compose -f docker-compose.monitoring.yml ps
```

### 2. Access Dashboards

Open in your browser:

- **Grafana**: http://localhost:3000
  - Username: `admin`
  - Password: Check `.env` file or default `changeme`

- **Prometheus**: http://localhost:9090

- **Loki**: http://localhost:3100/ready (health check)

### 3. Test Health Endpoints

```bash
# Basic health check
curl http://localhost:8000/api/v1/health/live

# Readiness check (includes DB and Redis)
curl http://localhost:8000/api/v1/health/ready

# Detailed health information
curl http://localhost:8000/api/v1/health/detailed
```

### 4. View Metrics

```bash
# Backend application metrics
curl http://localhost:8000/api/v1/metrics

# Database metrics
curl http://localhost:9187/metrics | grep pg_stat

# Redis metrics
curl http://localhost:9121/metrics | grep redis_memory
```

### 5. Query Logs in Grafana

1. Go to http://localhost:3000
2. Click **Explore** (compass icon)
3. Select **Loki** datasource
4. Enter query: `{service="backend"}`
5. Click **Run query**

### 6. Set Up CI/CD

#### Configure GitHub Secrets

```bash
# Required for deployment workflow
gh secret set DEPLOY_HOST --body "your-server.com"
gh secret set DEPLOY_USER --body "deploy-user"
gh secret set DEPLOY_SSH_KEY < ~/.ssh/deploy_key
```

#### Test Security Scanning

```bash
# Trigger security scan manually
gh workflow run security-scan.yml

# View results
gh run list --workflow=security-scan.yml
```

#### Build Docker Images

```bash
# Push to main branch to trigger build
git push origin main

# Or trigger manually
gh workflow run build-images.yml

# Check build status
gh run list --workflow=build-images.yml
```

## Common Tasks

### View Logs

```bash
# All monitoring services
docker-compose -f docker-compose.monitoring.yml logs -f

# Specific service
docker logs lsc-grafana-prod -f
docker logs lsc-prometheus-prod -f
docker logs lsc-loki-prod -f
```

### Restart Services

```bash
# Restart all monitoring
docker-compose -f docker-compose.monitoring.yml restart

# Restart specific service
docker-compose -f docker-compose.monitoring.yml restart grafana
```

### Check Resource Usage

```bash
# Container stats
docker stats lsc-grafana-prod lsc-prometheus-prod lsc-loki-prod

# Disk usage
du -sh /var/lib/docker/volumes/lsc_*
```

### Deploy to Production

```bash
# Deploy latest version
gh workflow run deploy-production.yml \
  --field environment=production \
  --field docker_tag=latest \
  --field skip_backup=false
```

## Troubleshooting

### Services Won't Start

```bash
# Check for errors
docker-compose -f docker-compose.monitoring.yml logs

# Check port conflicts
netstat -tulpn | grep -E '3000|3100|9090'

# Restart everything
docker-compose -f docker-compose.monitoring.yml down
docker-compose -f docker-compose.monitoring.yml up -d
```

### Can't Access Grafana

```bash
# Check Grafana is running
docker ps | grep grafana

# Check Grafana logs
docker logs lsc-grafana-prod

# Verify port binding
netstat -tulpn | grep 3000

# Test locally
curl http://localhost:3000/api/health
```

### No Metrics Appearing

```bash
# Check Prometheus targets
curl http://localhost:9090/api/v1/targets | jq '.data.activeTargets[] | {job, health}'

# Test backend metrics endpoint
curl http://localhost:8000/api/v1/metrics

# Restart Prometheus
docker-compose -f docker-compose.monitoring.yml restart prometheus
```

## Next Steps

1. **Change default passwords** in `.env`
2. **Import Grafana dashboards** from https://grafana.com/grafana/dashboards/
3. **Set up alerts** in Prometheus
4. **Configure backup storage** for metrics/logs
5. **Review security scan results** regularly

## Full Documentation

See `/opt/lsc/docs/MONITORING_SETUP.md` for comprehensive documentation.
