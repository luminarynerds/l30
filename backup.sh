#!/bin/bash
# LSC Library System - Automated Backup Script
# Backs up database, configs, and rotates old backups

set -euo pipefail

# Configuration
BACKUP_DIR="/opt/l30/backups/database"
RETENTION_DAYS=7
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DATE_ONLY=$(date +%Y%m%d)
LOG_FILE="/var/log/lsc-backup.log"

# Database credentials (from docker-compose)
DB_CONTAINER="lsc-database"
DB_NAME="lsc_library"
DB_USER="lsc"

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Function to send notification (can be extended with email/slack)
notify() {
    log "$1"
}

# Start backup
log "========================================="
log "Starting LSC backup process..."

# Check if database container is running
if ! docker ps | grep -q "$DB_CONTAINER"; then
    log "ERROR: Database container $DB_CONTAINER is not running!"
    exit 1
fi

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Backup PostgreSQL database
log "Backing up PostgreSQL database..."
BACKUP_FILE="${BACKUP_DIR}/lsc_database_${TIMESTAMP}.sql.gz"

if docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"; then
    BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    log "Database backup successful: $BACKUP_FILE (${BACKUP_SIZE})"
else
    log "ERROR: Database backup failed!"
    notify "ALERT: LSC database backup failed on $(hostname)"
    exit 1
fi

# Backup important config files
log "Backing up configuration files..."
CONFIG_BACKUP="${BACKUP_DIR}/config_${TIMESTAMP}.tar.gz"

tar -czf "$CONFIG_BACKUP" \
    -C /opt/l30 \
    --exclude='node_modules' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='.git' \
    docker-compose.prod.yml \
    .env \
    nginx/nginx.conf 2>/dev/null || true

if [ -f "$CONFIG_BACKUP" ]; then
    CONFIG_SIZE=$(du -h "$CONFIG_BACKUP" | cut -f1)
    log "Config backup successful: $CONFIG_BACKUP (${CONFIG_SIZE})"
fi

# Rotate old backups (keep only last RETENTION_DAYS)
log "Rotating old backups (keeping last ${RETENTION_DAYS} days)..."
DELETED_COUNT=0

find "$BACKUP_DIR" -name "lsc_database_*.sql.gz" -type f -mtime +${RETENTION_DAYS} -delete
find "$BACKUP_DIR" -name "config_*.tar.gz" -type f -mtime +${RETENTION_DAYS} -delete

CURRENT_BACKUP_COUNT=$(find "$BACKUP_DIR" -name "lsc_database_*.sql.gz" -type f | wc -l)
log "Current backups retained: ${CURRENT_BACKUP_COUNT}"

# Calculate total backup disk usage
TOTAL_BACKUP_SIZE=$(du -sh "$BACKUP_DIR" | cut -f1)
log "Total backup directory size: ${TOTAL_BACKUP_SIZE}"

# Verify backup integrity
log "Verifying backup integrity..."
if gunzip -t "$BACKUP_FILE" 2>/dev/null; then
    log "Backup integrity check: PASSED"
else
    log "WARNING: Backup integrity check FAILED!"
    notify "ALERT: LSC backup integrity check failed on $(hostname)"
fi

log "Backup process completed successfully!"
log "========================================="

# Exit successfully
exit 0
