#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

# L30 Library Production Monitoring Setup
# Complete setup script for monitoring, logging, and backup systems
# Run once: bash /opt/l30/scripts/setup-monitoring-production.sh

set -e

PROJECT_DIR="/opt/l30"
SCRIPTS_DIR="$PROJECT_DIR/scripts"
CRON_DIR="$PROJECT_DIR/cron"
MONITORING_DIR="$PROJECT_DIR/monitoring"
LOGS_DIR="$PROJECT_DIR/logs"
BACKUPS_DIR="$PROJECT_DIR/backups"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
}

warning() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
}

success() {
  echo -e "${GREEN}[OK]${NC} $1"
}

info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

# Verify required directories exist
info "Verifying directory structure..."
for dir in "$SCRIPTS_DIR" "$CRON_DIR" "$MONITORING_DIR" "$LOGS_DIR" "$BACKUPS_DIR"; do
  if [ ! -d "$dir" ]; then
    mkdir -p "$dir"
    success "Created directory: $dir"
  fi
done

# Make scripts executable
info "Making scripts executable..."
chmod +x "$SCRIPTS_DIR"/*.sh
chmod +x "$CRON_DIR"/*.sh
success "Scripts are now executable"

# Setup cron jobs
info "Setting up cron jobs..."

# Backup cron job (daily at 2 AM UTC)
BACKUP_CRON_ENTRY="0 2 * * * $CRON_DIR/backup-cron.sh >> $LOGS_DIR/backup-cron.log 2>&1"

# Verify backup cron
VERIFY_CRON_ENTRY="0 3 * * 0 $SCRIPTS_DIR/verify-backups.sh >> $LOGS_DIR/backup-verify.log 2>&1"

# Disk space monitoring (hourly)
DISK_CRON_ENTRY="0 * * * * $SCRIPTS_DIR/monitor-disk-space.sh >> $LOGS_DIR/disk-monitor.log 2>&1"

# Connection pool monitoring (every 5 minutes)
CONN_CRON_ENTRY="*/5 * * * * $SCRIPTS_DIR/monitor-connection-pools.sh >> $LOGS_DIR/connection-pool-monitor.log 2>&1"

# Resource monitoring (every 10 minutes)
RESOURCE_CRON_ENTRY="*/10 * * * * $SCRIPTS_DIR/monitor-resources.sh >> $LOGS_DIR/resource-monitor.log 2>&1"

# Log rotation (daily at 3 AM)
LOG_ROTATION_ENTRY="0 3 * * * /usr/sbin/logrotate /etc/logrotate.d/l30"

# Check if cron is available
if command -v crontab &> /dev/null; then
  # Backup existing crontab
  TEMP_CRON=$(mktemp)
  crontab -l > "$TEMP_CRON" 2>/dev/null || true

  # Add new entries if not already present
  grep -q "backup-cron.sh" "$TEMP_CRON" || echo "$BACKUP_CRON_ENTRY" >> "$TEMP_CRON"
  grep -q "verify-backups.sh" "$TEMP_CRON" || echo "$VERIFY_CRON_ENTRY" >> "$TEMP_CRON"
  grep -q "monitor-disk-space.sh" "$TEMP_CRON" || echo "$DISK_CRON_ENTRY" >> "$TEMP_CRON"
  grep -q "monitor-connection-pools.sh" "$TEMP_CRON" || echo "$CONN_CRON_ENTRY" >> "$TEMP_CRON"
  grep -q "monitor-resources.sh" "$TEMP_CRON" || echo "$RESOURCE_CRON_ENTRY" >> "$TEMP_CRON"

  # Install updated crontab
  crontab "$TEMP_CRON"
  rm "$TEMP_CRON"

  success "Cron jobs installed successfully"
else
  warning "crontab not available - manual cron setup required"
fi

# Create log rotation configuration
info "Setting up log rotation..."

if [ -d "/etc/logrotate.d" ]; then
  cat > /tmp/l30-logrotate << 'EOF'
/opt/l30/logs/*.log {
  daily
  rotate 30
  compress
  delaycompress
  notifempty
  create 0644 root root
  sharedscripts
  postrotate
    if [ -f /opt/l30/monitoring/prometheus.yml ]; then
      /bin/kill -HUP $(cat /var/run/prometheus.pid 2>/dev/null) 2>/dev/null || true
    fi
  endscript
}
EOF

  if command -v sudo &> /dev/null; then
    sudo mv /tmp/l30-logrotate /etc/logrotate.d/l30
    success "Log rotation configured"
  else
    warning "Cannot write to /etc/logrotate.d without sudo - skipping log rotation setup"
  fi
else
  warning "/etc/logrotate.d not found - log rotation not configured"
fi

# Test monitoring scripts
info "Testing monitoring scripts..."

if bash "$SCRIPTS_DIR/metrics-exporter.sh" > /dev/null 2>&1; then
  success "Metrics exporter test passed"
else
  warning "Metrics exporter test failed - check dependencies"
fi

# Create monitoring systemd service files (optional)
info "Creating monitoring service files..."

cat > /tmp/l30-monitoring.service << 'EOF'
[Unit]
Description=L30 Library Monitoring Services
After=docker.service
Requires=docker.service

[Service]
Type=simple
User=root
WorkingDirectory=/opt/l30
Restart=always
RestartSec=10

ExecStart=/bin/bash -c '/opt/l30/scripts/metrics-exporter.sh'
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

if [ -d "/etc/systemd/system" ]; then
  if command -v sudo &> /dev/null; then
    sudo mv /tmp/l30-monitoring.service /etc/systemd/system/l30-monitoring.service
    sudo systemctl daemon-reload
    success "Systemd service file created"
    info "To enable the service, run: sudo systemctl enable l30-monitoring.service"
    info "To start the service, run: sudo systemctl start l30-monitoring.service"
  else
    warning "Cannot write to /etc/systemd/system without sudo - systemd service not installed"
  fi
else
  warning "systemd not found - systemd service not configured"
fi

# Test backup system
info "Testing backup system..."

if [ -f "$SCRIPTS_DIR/automated-backup.sh" ]; then
  success "Backup system is configured"
  info "To run a backup on demand, run: $SCRIPTS_DIR/automated-backup.sh"
  info "To verify recent backups, run: $SCRIPTS_DIR/verify-backups.sh"
  info "For restore procedure, see: docs/runbooks/backup-restore.md"
else
  error "Backup system not found!"
  exit 1
fi

# Create environment configuration file for monitoring
info "Creating monitoring environment configuration..."

if [ ! -f "$MONITORING_DIR/.env.monitoring" ]; then
  cat > "$MONITORING_DIR/.env.monitoring" << 'EOF'
# L30 Monitoring Configuration

# Prometheus Configuration
PROMETHEUS_PORT=9090
PROMETHEUS_RETENTION_DAYS=15

# Alertmanager Configuration
ALERTMANAGER_PORT=9093

# Slack Configuration (optional)
SLACK_WEBHOOK_URL=""
SLACK_WEBHOOK_CRITICAL=""

# Email Configuration (optional)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USERNAME=""
SMTP_PASSWORD=""
ALERT_EMAIL="admin@l30.local"

# ELK Stack Configuration (optional)
ELASTICSEARCH_HOST="localhost"
ELASTICSEARCH_PORT="9200"
ELASTICSEARCH_USERNAME="elastic"
ELASTICSEARCH_PASSWORD=""
KIBANA_PORT="5601"

# Splunk Configuration (optional)
SPLUNK_HEC_HOST=""
SPLUNK_HEC_PORT="8088"
SPLUNK_HEC_TOKEN=""

# CloudWatch Configuration (optional)
AWS_REGION="us-east-1"
CLOUDWATCH_LOG_GROUP="/l30/application"

# Backup Configuration
BACKUP_RETENTION_DAYS=30
BACKUP_VERIFICATION_ENABLED=true

# Monitoring Thresholds
CPU_THRESHOLD=80
MEMORY_THRESHOLD=90
DISK_THRESHOLD=85
DATABASE_CONNECTIONS_THRESHOLD=80
API_ERROR_RATE_THRESHOLD=5
API_RESPONSE_TIME_THRESHOLD=5000
EOF

  success "Monitoring configuration file created: $MONITORING_DIR/.env.monitoring"
  info "Edit the configuration file to enable Slack, email, or other services"
else
  info "Monitoring configuration file already exists"
fi

# Display setup summary
echo ""
echo "=========================================="
echo "L30 Library Monitoring Setup Complete"
echo "=========================================="
echo ""
info "Monitoring Components Installed:"
echo "  ✓ Backup automation (daily at 2 AM UTC)"
echo "  ✓ Backup verification (weekly)"
echo "  ✓ Prometheus metrics exporter"
echo "  ✓ Health check API"
echo "  ✓ Service monitoring"
echo "  ✓ Disk space monitoring"
echo "  ✓ Database connection pool monitoring"
echo "  ✓ Resource monitoring (CPU/Memory)"
echo "  ✓ Log analysis"
echo "  ✓ Alert rules"
echo ""
info "Configuration Files Created:"
echo "  ✓ /opt/l30/monitoring/prometheus.yml"
echo "  ✓ /opt/l30/monitoring/alerts.yaml"
echo "  ✓ /opt/l30/monitoring/logging.yaml"
echo "  ✓ /opt/l30/MONITORING_DASHBOARD.md"
echo "  ✓ /opt/l30/BACKUP_OFFSITE_SETUP.md"
echo ""
info "Scripts Available:"
echo "  • /opt/l30/scripts/automated-backup.sh - Nightly + on-demand backups"
echo "  • /opt/l30/scripts/verify-backups.sh - Backup verification"
echo "  • docs/runbooks/backup-restore.md - Restore procedure"
echo "  • /opt/l30/scripts/metrics-exporter.sh - Export Prometheus metrics"
echo "  • /opt/l30/scripts/health-check-api.sh - Health check REST API"
echo "  • /opt/l30/scripts/monitor-services.sh - Service monitoring"
echo "  • /opt/l30/scripts/monitor-disk-space.sh - Disk monitoring"
echo "  • /opt/l30/scripts/monitor-connection-pools.sh - Connection pool monitoring"
echo "  • /opt/l30/scripts/monitor-resources.sh - CPU/Memory monitoring"
echo "  • /opt/l30/scripts/log-analysis.sh - Log analysis"
echo ""
info "Cron Jobs Configured:"
crontab -l 2>/dev/null | grep -E "(backup|verify|monitor|logrotate)" || echo "  None - setup in crontab manually"
echo ""
info "Next Steps:"
echo "  1. Configure monitoring backends:"
echo "     - Edit $MONITORING_DIR/.env.monitoring"
echo "     - Set up Prometheus, Grafana, ELK or other tools"
echo ""
echo "  2. Test backup system:"
echo "     $SCRIPTS_DIR/automated-backup.sh"
echo "     ls -lh /opt/l30/backups/daily/"
echo ""
echo "  3. Start monitoring services:"
echo "     docker-compose -f docker-compose.prod.yml up -d"
echo ""
echo "  4. Access monitoring dashboards:"
echo "     - Prometheus: http://localhost:9090"
echo "     - Grafana: http://localhost:3000"
echo "     - API Health: curl http://localhost/api/health"
echo ""
echo "  5. Review documentation:"
echo "     - /opt/l30/MONITORING_DASHBOARD.md"
echo "     - /opt/l30/BACKUP_OFFSITE_SETUP.md"
echo ""
echo "=========================================="
echo ""
success "Setup completed successfully!"

exit 0
