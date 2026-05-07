#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# L30 Library System - Automated Database Backup
# Runs via cron to create daily backups with 30-day retention
#
# Usage: Add to crontab:
#   0 2 * * * /opt/l30/scripts/automated-backup.sh >> /opt/l30/backups/backup.log 2>&1
#
# Optional environment variables:
#   BACKUP_S3_BUCKET    - S3 bucket name for off-site replication
#   BACKUP_WEBHOOK_URL  - Webhook URL for success/failure notifications

set -euo pipefail
umask 077

# Source environment variables from .env.prod if available
if [ -f /opt/l30/.env.prod ]; then
    set -a
    source /opt/l30/.env.prod
    set +a
fi

BACKUP_DIR="/opt/l30/backups/daily"
RETENTION_DAYS=30
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/l30_backup_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

# ---------------------------------------------------------------------------
# Notification helper (optional, gated by BACKUP_WEBHOOK_URL)
# ---------------------------------------------------------------------------
send_notification() {
    local status="$1"
    local message="$2"
    if [ -n "${BACKUP_WEBHOOK_URL:-}" ]; then
        curl -sf -X POST "$BACKUP_WEBHOOK_URL" \
            -H "Content-Type: application/json" \
            -d "{\"status\": \"$status\", \"message\": \"$message\", \"timestamp\": \"$(date -Iseconds)\"}" \
            || echo "[$(date)] WARNING: Failed to send notification"
    fi
}

echo "[$(date)] Starting automated backup..."

# ---------------------------------------------------------------------------
# Disk space pre-check
# ---------------------------------------------------------------------------
REQUIRED_SPACE_KB=5242880  # 5GB minimum
AVAILABLE_KB=$(df --output=avail "$BACKUP_DIR" | tail -1)
if [ "$AVAILABLE_KB" -lt "$REQUIRED_SPACE_KB" ]; then
    echo "[$(date)] CRITICAL: Insufficient disk space (${AVAILABLE_KB}KB available, need ${REQUIRED_SPACE_KB}KB)"
    send_notification "failure" "Insufficient disk space (${AVAILABLE_KB}KB available, need ${REQUIRED_SPACE_KB}KB)"
    exit 1
fi

# ---------------------------------------------------------------------------
# Dump database via Docker, compress with gzip
# ---------------------------------------------------------------------------
if docker compose -f /opt/l30/docker-compose.prod.yml exec -T database \
    pg_dump -U l30 --clean --if-exists --no-owner l30_library 2>/dev/null \
    | gzip > "$BACKUP_FILE"; then

    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "[$(date)] Backup completed: $BACKUP_FILE ($SIZE)"
else
    echo "[$(date)] ERROR: Backup failed!"
    send_notification "failure" "Database dump failed"
    rm -f "$BACKUP_FILE"
    exit 1
fi

# Verify backup is not empty
if [ ! -s "$BACKUP_FILE" ]; then
    echo "[$(date)] ERROR: Backup file is empty!"
    send_notification "failure" "Backup file is empty"
    rm -f "$BACKUP_FILE"
    exit 1
fi

# ---------------------------------------------------------------------------
# Backup integrity verification
# ---------------------------------------------------------------------------
if ! gzip -t "$BACKUP_FILE" 2>/dev/null; then
    echo "[$(date)] ERROR: Backup file failed integrity check!"
    send_notification "failure" "Backup file failed gzip integrity check"
    rm -f "$BACKUP_FILE"
    exit 1
fi
echo "[$(date)] Backup integrity verified (gzip check passed)"

# ---------------------------------------------------------------------------
# Optional S3 off-site replication (gated by BACKUP_S3_BUCKET)
# ---------------------------------------------------------------------------
if [ -n "${BACKUP_S3_BUCKET:-}" ]; then
    if aws s3 cp "$BACKUP_FILE" "s3://${BACKUP_S3_BUCKET}/daily/$(basename $BACKUP_FILE)" --quiet; then
        echo "[$(date)] Off-site backup uploaded to s3://${BACKUP_S3_BUCKET}"
    else
        echo "[$(date)] WARNING: Off-site backup upload failed!"
        send_notification "warning" "Off-site S3 upload failed (local backup succeeded)"
    fi
fi

# ---------------------------------------------------------------------------
# Cleanup old backups (keep last RETENTION_DAYS days)
# ---------------------------------------------------------------------------
DELETED=$(find "$BACKUP_DIR" -name "l30_backup_*.sql.gz" -mtime +${RETENTION_DAYS} -delete -print | wc -l)
if [ "$DELETED" -gt 0 ]; then
    echo "[$(date)] Cleaned up $DELETED backup(s) older than ${RETENTION_DAYS} days"
fi

# Show backup inventory
TOTAL=$(find "$BACKUP_DIR" -name "l30_backup_*.sql.gz" | wc -l)
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" 2>/dev/null | cut -f1)
echo "[$(date)] Backup inventory: $TOTAL backups, total size: $TOTAL_SIZE"
echo "[$(date)] Backup complete."

send_notification "success" "Backup completed successfully: $(basename $BACKUP_FILE) ($SIZE)"
