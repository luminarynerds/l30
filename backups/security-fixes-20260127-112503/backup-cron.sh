#!/bin/bash

# LSC Library Automated Backup Cron Job
# Runs daily at 2 AM UTC
# Managed by: crontab -e
# Cron entry: 0 2 * * * /opt/lsc/cron/backup-cron.sh >> /opt/lsc/logs/backup-cron.log 2>&1

set -e

# Configuration
PROJECT_DIR="/opt/lsc"
BACKUP_SCRIPT="$PROJECT_DIR/scripts/backup-restore.sh"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_DIR="$PROJECT_DIR/logs"
LOG_FILE="$LOG_DIR/backup-cron.log"
RETENTION_DAYS=30
ALERT_EMAIL="${ALERT_EMAIL:-admin@lsc.local}"
SLACK_WEBHOOK="${SLACK_WEBHOOK:-}"

# Ensure directories exist
mkdir -p "$BACKUP_DIR" "$LOG_DIR"

# Color output (disabled for cron, but kept for manual runs)
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo "[ERROR] $1" | tee -a "$LOG_FILE"
}

warning() {
  echo "[WARNING] $1" | tee -a "$LOG_FILE"
}

success() {
  echo "[OK] $1" | tee -a "$LOG_FILE"
}

info() {
  echo "[INFO] $1" | tee -a "$LOG_FILE"
}

# Send Slack notification
send_slack_notification() {
  local status=$1
  local message=$2

  if [ -z "$SLACK_WEBHOOK" ]; then
    return
  fi

  local color="good"
  if [ "$status" = "error" ]; then
    color="danger"
  elif [ "$status" = "warning" ]; then
    color="warning"
  fi

  local payload=$(cat <<EOF
{
  "attachments": [
    {
      "color": "$color",
      "title": "LSC Backup Status",
      "text": "$message",
      "footer": "LSC Automated Backup System",
      "ts": $(date +%s)
    }
  ]
}
EOF
)

  curl -X POST -H 'Content-type: application/json' \
    --data "$payload" \
    "$SLACK_WEBHOOK" 2>/dev/null || true
}

# Log header
{
  echo "=========================================="
  echo "Automated Backup Job - $(date)"
  echo "=========================================="
  echo ""
} >> "$LOG_FILE"

info "Starting automated backup process..."

# Create backups
cd "$PROJECT_DIR"

# Database backup
info "Creating database backup..."
if BACKUP_OUTPUT=$("$BACKUP_SCRIPT" backup-db 2>&1); then
  DB_BACKUP=$(echo "$BACKUP_OUTPUT" | tail -1)
  success "Database backup created: $DB_BACKUP"

  # Validate backup file exists and has content
  if [ -f "$DB_BACKUP" ]; then
    SIZE=$(du -h "$DB_BACKUP" | awk '{print $1}')
    SIZE_BYTES=$(du -b "$DB_BACKUP" | awk '{print $1}')

    # Check minimum size (1KB minimum to detect corrupted backups)
    if [ "$SIZE_BYTES" -lt 1024 ]; then
      error "Database backup is corrupted (size: $SIZE, less than 1KB). Removing invalid backup."
      rm -f "$DB_BACKUP"
      send_slack_notification "error" "Database backup failed - file corrupted (size: $SIZE)"
      exit 1
    elif [ "$SIZE_BYTES" -lt 1048576 ]; then  # Less than 1MB
      warning "Database backup size is small: $SIZE (expected > 1MB)"
      send_slack_notification "warning" "Database backup created but size is small: $SIZE"
    else
      info "Database backup size: $SIZE"
    fi

    # Validate gzip integrity
    info "Verifying backup integrity..."
    if gzip -t "$DB_BACKUP" 2>/dev/null; then
      success "Backup file integrity verified"
    else
      error "Database backup is corrupted (gzip verification failed). Removing invalid backup."
      rm -f "$DB_BACKUP"
      send_slack_notification "error" "Database backup failed - gzip integrity check failed"
      exit 1
    fi

    # Check if backup contains SQL data
    if zcat "$DB_BACKUP" 2>/dev/null | head -10 | grep -q "PostgreSQL"; then
      success "Backup contains valid SQL data"
    else
      warning "Backup may not contain valid SQL data (quick check only)"
    fi
  else
    error "Database backup file was not created"
    send_slack_notification "error" "Database backup failed - file not found"
    exit 1
  fi
else
  error "Database backup failed"
  send_slack_notification "error" "Database backup failed. Check logs at $LOG_FILE"
  exit 1
fi

# Redis backup
info "Creating Redis backup..."
if REDIS_OUTPUT=$("$BACKUP_SCRIPT" backup-redis 2>&1); then
  REDIS_BACKUP=$(echo "$REDIS_OUTPUT" | tail -1)
  success "Redis backup created: $REDIS_BACKUP"
else
  warning "Redis backup failed (non-critical, continuing...)"
fi

# Cleanup old backups
info "Cleaning old backups (retention: $RETENTION_DAYS days)..."
if "$BACKUP_SCRIPT" cleanup; then
  success "Backup cleanup completed"
else
  warning "Backup cleanup had issues"
fi

# Log footer
{
  echo ""
  echo "Backup job completed at $(date)"
  echo "Total backup size: $(du -sh "$BACKUP_DIR" | awk '{print $1}')"
  echo "=========================================="
  echo ""
} >> "$LOG_FILE"

success "Automated backup job completed successfully"
send_slack_notification "good" "Daily backup completed successfully. Backups: $(ls -1 $BACKUP_DIR | wc -l) files, $(du -sh $BACKUP_DIR | awk '{print $1}')"

exit 0
