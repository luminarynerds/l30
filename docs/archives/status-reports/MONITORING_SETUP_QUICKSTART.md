# LSC Library - Monitoring & Backup Setup Quick Start

## Complete Production Monitoring, Logging, and Backup Infrastructure

### Prerequisites

- Docker and Docker Compose installed
- bash shell
- cron access (optional, for automated tasks)
- Root or sudo access (optional, for system-wide configurations)

---

## Quick Setup (5 Minutes)

### 1. Initialize Monitoring System

```bash
# Navigate to project directory
cd /opt/lsc

# Run the complete setup script
bash /opt/lsc/scripts/setup-monitoring-production.sh
```

This script will:
- Create all necessary directories
- Make scripts executable
- Configure cron jobs for automated tasks
- Create log rotation policies
- Initialize monitoring configuration

### 2. Verify Installation

```bash
# Check that all scripts are executable
ls -l /opt/lsc/scripts/monitor*.sh /opt/lsc/scripts/verify-backups.sh

# Verify backup system
/opt/lsc/scripts/backup-restore.sh list

# Test metrics exporter
/opt/lsc/scripts/metrics-exporter.sh | head -20
```

### 3. Create Initial Backup

```bash
# Create your first backup
/opt/lsc/scripts/backup-restore.sh backup-all

# Verify backup was created
/opt/lsc/scripts/backup-restore.sh list

# Verify backup integrity
/opt/lsc/scripts/verify-backups.sh
```

---

## Component Overview

### Automated Backups

**What it does**: Creates daily database and Redis backups automatically

**Schedule**: Daily at 2 AM UTC

**Retention**: 30 days (automatically cleaned up)

**Manual backup**:
```bash
/opt/lsc/scripts/backup-restore.sh backup-all
```

**List backups**:
```bash
/opt/lsc/scripts/backup-restore.sh list
```

**Verify backups**:
```bash
/opt/lsc/scripts/verify-backups.sh
```

**Restore from backup**:
```bash
/opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz
```

### Monitoring Scripts

**System Metrics** (`metrics-exporter.sh`):
- Exports Prometheus-compatible metrics
- CPU, memory, disk usage
- Service status
- Database metrics
- Redis metrics
- API health

**Health Check API** (`health-check-api.sh`):
- REST endpoint for health checks
- Returns JSON status
- Port 8080

**Service Monitoring** (`monitor-services.sh`):
- Continuously monitors service status
- Auto-restarts failed services
- Logs to `/opt/lsc/logs/service-monitor.log`

**Disk Space Monitoring** (`monitor-disk-space.sh`):
- Checks disk usage every hour
- Alerts when > 85% full
- Logs to `/opt/lsc/logs/disk-monitor.log`

**Connection Pool Monitoring** (`monitor-connection-pools.sh`):
- Monitors database connections every 5 minutes
- Monitors Redis connections
- Logs to `/opt/lsc/logs/connection-pool-monitor.log`

**Resource Monitoring** (`monitor-resources.sh`):
- Checks CPU and memory every 10 minutes
- Logs to `/opt/lsc/logs/resource-monitor.log`

**Log Analysis** (`log-analysis.sh`):
- Analyzes logs from last 24 hours
- Identifies error patterns
- Usage: `/opt/lsc/scripts/log-analysis.sh [hours] [log-type]`

### Configuration Files

**Prometheus Configuration** (`/opt/lsc/monitoring/prometheus.yml`):
- Metrics collection and storage
- 15-second scrape interval
- 15-day retention
- Alert routing configuration

**Alert Rules** (`/opt/lsc/monitoring/alerts.yaml`):
- CPU > 80% alert
- Memory > 90% alert
- Disk > 85% alert
- Service down alerts
- Database error alerts
- API error rate alerts
- And more...

**Logging Configuration** (`/opt/lsc/monitoring/logging.yaml`):
- Centralized logging setup
- JSON structured logging
- Log retention policies
- Support for ELK, Splunk, CloudWatch

---

## Common Commands

### Backup Operations

```bash
# Create all backups (database + Redis)
/opt/lsc/scripts/backup-restore.sh backup-all

# Create database backup only
/opt/lsc/scripts/backup-restore.sh backup-db

# Create Redis backup only
/opt/lsc/scripts/backup-restore.sh backup-redis

# Create full system backup
/opt/lsc/scripts/backup-restore.sh backup-full

# List all backups
/opt/lsc/scripts/backup-restore.sh list

# Verify backup integrity
/opt/lsc/scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_20240121_020000.sql.gz

# Restore from backup
/opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_20240121_020000.sql.gz

# Clean up old backups (> 30 days)
/opt/lsc/scripts/backup-restore.sh cleanup
```

### Monitoring Commands

```bash
# Export Prometheus metrics
/opt/lsc/scripts/metrics-exporter.sh

# Check service health
curl http://localhost/api/health

# Analyze all logs (last 24 hours)
/opt/lsc/scripts/log-analysis.sh 24 all

# Analyze backend logs only
/opt/lsc/scripts/log-analysis.sh 24 backend

# Analyze database logs
/opt/lsc/scripts/log-analysis.sh 24 database

# Analyze Nginx logs
/opt/lsc/scripts/log-analysis.sh 24 nginx

# Analyze error logs
/opt/lsc/scripts/log-analysis.sh 24 error

# Check disk usage
/opt/lsc/scripts/monitor-disk-space.sh

# Check connection pools
/opt/lsc/scripts/monitor-connection-pools.sh

# Check resource usage
/opt/lsc/scripts/monitor-resources.sh

# Verify backups
/opt/lsc/scripts/verify-backups.sh
```

### Log Access

```bash
# View backend logs
tail -f /opt/lsc/logs/backend.log

# View database logs
tail -f /opt/lsc/logs/database.log

# View Nginx logs
tail -f /opt/lsc/logs/nginx-access.log

# View error logs
tail -f /opt/lsc/logs/error.log

# View backup logs
tail -f /opt/lsc/logs/backup-cron.log

# View monitoring logs
tail -f /opt/lsc/logs/service-monitor.log
```

---

## Cron Jobs Configured

After running the setup script, the following cron jobs are automatically scheduled:

```bash
# Daily backup at 2 AM UTC
0 2 * * * /opt/lsc/cron/backup-cron.sh >> /opt/lsc/logs/backup-cron.log 2>&1

# Weekly backup verification on Sunday at 3 AM UTC
0 3 * * 0 /opt/lsc/scripts/verify-backups.sh >> /opt/lsc/logs/backup-verify.log 2>&1

# Hourly disk space monitoring
0 * * * * /opt/lsc/scripts/monitor-disk-space.sh >> /opt/lsc/logs/disk-monitor.log 2>&1

# Connection pool monitoring every 5 minutes
*/5 * * * * /opt/lsc/scripts/monitor-connection-pools.sh >> /opt/lsc/logs/connection-pool-monitor.log 2>&1

# Resource monitoring every 10 minutes
*/10 * * * * /opt/lsc/scripts/monitor-resources.sh >> /opt/lsc/logs/resource-monitor.log 2>&1
```

To view or edit cron jobs:
```bash
crontab -l      # List all cron jobs
crontab -e      # Edit cron jobs
```

---

## Dashboard Access

### Prometheus Metrics
- **URL**: http://localhost:9090
- **Purpose**: Metrics database and query interface
- **Access**: Direct HTTP (no authentication by default)

### Grafana Dashboards
- **URL**: http://localhost:3000
- **Default credentials**: admin/admin
- **Purpose**: Visualization and dashboards

### Alertmanager
- **URL**: http://localhost:9093
- **Purpose**: Alert routing and management

### Kibana (if using ELK)
- **URL**: http://localhost:5601
- **Purpose**: Log visualization and analysis

---

## Off-Site Backup Setup

For cloud-based backups, see `/opt/lsc/BACKUP_OFFSITE_SETUP.md`:

### AWS S3
```bash
export ENABLE_S3=true
export S3_BUCKET="lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh
```

### Google Cloud Storage
```bash
export ENABLE_GCS=true
export GCS_BUCKET="gs://lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh
```

### Backblaze B2
```bash
export ENABLE_B2=true
export B2_BUCKET="lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh
```

---

## Alert Configuration

### Enable Slack Notifications

1. Create Slack webhook:
   - Go to https://api.slack.com/apps
   - Create new app → "From scratch"
   - Enable Incoming Webhooks
   - Create new webhook to your channel

2. Configure webhook URL:
   ```bash
   export SLACK_WEBHOOK_URL="https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
   ```

3. Critical alerts webhook (optional):
   ```bash
   export SLACK_WEBHOOK_CRITICAL="https://hooks.slack.com/services/YOUR/CRITICAL/WEBHOOK"
   ```

### Enable Email Notifications

1. Configure SMTP settings in `/opt/lsc/monitoring/.env.monitoring`:
   ```
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT="587"
   SMTP_USERNAME="your-email@gmail.com"
   SMTP_PASSWORD="your-app-password"
   ALERT_EMAIL="admin@lsc.local"
   ```

2. For Gmail, generate app-specific password:
   - Enable 2-factor authentication
   - Create app-specific password in account settings

---

## Troubleshooting

### Backup Not Running

```bash
# Check if cron is running
service cron status

# View cron logs
grep CRON /var/log/syslog | tail -20

# Check if backup script exists and is executable
ls -l /opt/lsc/cron/backup-cron.sh
ls -l /opt/lsc/scripts/backup-restore.sh

# Test backup manually
/opt/lsc/cron/backup-cron.sh
```

### Monitoring Metrics Not Appearing

```bash
# Check if metrics exporter is working
/opt/lsc/scripts/metrics-exporter.sh | head -30

# Check Prometheus connectivity
curl http://localhost:9090/api/v1/status/ready

# View Prometheus logs
docker-compose -f /opt/lsc/docker-compose.prod.yml logs prometheus | tail -50
```

### High Disk Usage

```bash
# Check disk usage
df -h /opt/lsc

# Find large files
du -sh /opt/lsc/* | sort -rh

# Check backup directory size
du -sh /opt/lsc/backups

# Clean up old backups
/opt/lsc/scripts/backup-restore.sh cleanup

# Check log sizes
du -sh /opt/lsc/logs/*

# Manually rotate logs if needed
logrotate -f /etc/logrotate.d/lsc
```

### Database Backup Fails

```bash
# Check database connectivity
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database pg_isready

# Check database size
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library -c "SELECT pg_size_pretty(pg_database_size('lsc_library'));"

# View backup script logs
tail -100 /opt/lsc/logs/backup-cron.log

# Test backup manually
/opt/lsc/scripts/backup-restore.sh backup-db
```

---

## File Locations

### Scripts
- `/opt/lsc/scripts/backup-restore.sh` - Backup/restore operations
- `/opt/lsc/scripts/verify-backups.sh` - Backup verification
- `/opt/lsc/scripts/monitoring-setup.sh` - Monitoring components setup
- `/opt/lsc/scripts/setup-monitoring-production.sh` - Complete setup orchestration
- `/opt/lsc/scripts/metrics-exporter.sh` - Prometheus metrics exporter
- `/opt/lsc/scripts/health-check-api.sh` - Health check API
- `/opt/lsc/scripts/monitor-services.sh` - Service monitoring
- `/opt/lsc/scripts/monitor-disk-space.sh` - Disk monitoring
- `/opt/lsc/scripts/monitor-connection-pools.sh` - Connection pool monitoring
- `/opt/lsc/scripts/monitor-resources.sh` - Resource monitoring
- `/opt/lsc/scripts/log-analysis.sh` - Log analysis

### Configurations
- `/opt/lsc/monitoring/prometheus.yml` - Prometheus config
- `/opt/lsc/monitoring/alerts.yaml` - Alerting rules
- `/opt/lsc/monitoring/logging.yaml` - Logging configuration
- `/opt/lsc/monitoring/.env.monitoring` - Environment variables

### Documentation
- `/opt/lsc/MONITORING_DASHBOARD.md` - Monitoring dashboard guide
- `/opt/lsc/BACKUP_OFFSITE_SETUP.md` - Off-site backup strategies
- `/opt/lsc/MONITORING_SETUP_QUICKSTART.md` - This file

### Logs
- `/opt/lsc/logs/backend.log` - Backend application logs
- `/opt/lsc/logs/database.log` - Database logs
- `/opt/lsc/logs/nginx-access.log` - Nginx access logs
- `/opt/lsc/logs/error.log` - Error logs
- `/opt/lsc/logs/backup-cron.log` - Backup job logs
- `/opt/lsc/logs/backup-verify.log` - Backup verification logs
- `/opt/lsc/logs/service-monitor.log` - Service monitoring logs
- `/opt/lsc/logs/disk-monitor.log` - Disk monitoring logs
- `/opt/lsc/logs/resource-monitor.log` - Resource monitoring logs

### Backups
- `/opt/lsc/backups/` - Local backup storage
- `s3://lsc-backups-*/` - AWS S3 backups (if configured)
- `gs://lsc-backups-*/` - GCS backups (if configured)
- Backblaze B2 (if configured)

---

## Next Steps

1. **Verify backup system is working**:
   ```bash
   /opt/lsc/scripts/backup-restore.sh backup-all
   /opt/lsc/scripts/verify-backups.sh
   ```

2. **Configure off-site backups** (recommended for production):
   - Follow instructions in `/opt/lsc/BACKUP_OFFSITE_SETUP.md`
   - Set up AWS S3, GCS, or Backblaze B2

3. **Configure alert notifications**:
   - Set up Slack webhooks
   - Configure email alerts
   - Test alert delivery

4. **Set up monitoring dashboards**:
   - Access Grafana at http://localhost:3000
   - Import monitoring dashboards
   - Customize for your needs

5. **Review monitoring documentation**:
   - Read `/opt/lsc/MONITORING_DASHBOARD.md`
   - Understand alert thresholds
   - Plan escalation procedures

6. **Test disaster recovery**:
   - Monthly: Verify backup integrity
   - Quarterly: Test restore procedure
   - Annually: Full DR exercise

---

## Support

For detailed information, see:
- `/opt/lsc/MONITORING_DASHBOARD.md` - Complete monitoring guide
- `/opt/lsc/BACKUP_OFFSITE_SETUP.md` - Cloud backup strategies
- `/opt/lsc/DEPLOYMENT_GUIDE.md` - Deployment procedures

For issues or questions:
- Check script logs in `/opt/lsc/logs/`
- Review configuration files in `/opt/lsc/monitoring/`
- Test individual components manually
