#!/bin/bash
# LSC Library System - Automated Database Backup
# Runs via cron to create daily backups with 30-day retention
#
# Usage: Add to crontab:
#   0 2 * * * /opt/lsc/scripts/automated-backup.sh >> /opt/lsc/backups/backup.log 2>&1

set -euo pipefail

BACKUP_DIR="/opt/lsc/backups/daily"
RETENTION_DAYS=30
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/lsc_backup_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting automated backup..."

# Dump database via Docker, compress with gzip
if docker compose -f /opt/lsc/docker-compose.prod.yml exec -T database \
    pg_dump -U lsc --clean --if-exists --no-owner lsc_library 2>/dev/null \
    | gzip > "$BACKUP_FILE"; then

    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "[$(date)] Backup completed: $BACKUP_FILE ($SIZE)"
else
    echo "[$(date)] ERROR: Backup failed!"
    rm -f "$BACKUP_FILE"
    exit 1
fi

# Verify backup is not empty
if [ ! -s "$BACKUP_FILE" ]; then
    echo "[$(date)] ERROR: Backup file is empty!"
    rm -f "$BACKUP_FILE"
    exit 1
fi

# Cleanup old backups (keep last RETENTION_DAYS days)
DELETED=$(find "$BACKUP_DIR" -name "lsc_backup_*.sql.gz" -mtime +${RETENTION_DAYS} -delete -print | wc -l)
if [ "$DELETED" -gt 0 ]; then
    echo "[$(date)] Cleaned up $DELETED backup(s) older than ${RETENTION_DAYS} days"
fi

# Show backup inventory
TOTAL=$(find "$BACKUP_DIR" -name "lsc_backup_*.sql.gz" | wc -l)
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" 2>/dev/null | cut -f1)
echo "[$(date)] Backup inventory: $TOTAL backups, total size: $TOTAL_SIZE"
echo "[$(date)] Backup complete."
