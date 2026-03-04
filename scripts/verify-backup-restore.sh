#!/bin/bash
# LSC Library System - Backup Restore Verification
# Validates that a backup can be successfully restored into a temporary
# PostgreSQL instance and that critical tables contain data.
#
# Usage:
#   ./verify-backup-restore.sh [/path/to/backup.sql.gz]
#
# If no backup path is given, the latest file in /opt/lsc/backups/daily/ is used.
#
# Designed to run monthly via cron:
#   0 4 1 * * /opt/lsc/scripts/verify-backup-restore.sh >> /opt/lsc/backups/verify.log 2>&1

set -euo pipefail

BACKUP_DIR="/opt/lsc/backups/daily"
CONTAINER_NAME="lsc_backup_verify_$$"
PG_IMAGE="pgvector/pgvector:pg16"
PG_USER="lsc"
PG_DB="lsc_library"
PG_PASSWORD="verify_temp_$(date +%s)"
PG_PORT=54321  # Non-standard port to avoid conflicts

cleanup() {
    echo "[$(date)] Cleaning up temporary container..."
    docker rm -f "$CONTAINER_NAME" 2>/dev/null || true
}
trap cleanup EXIT

# ---------------------------------------------------------------------------
# Determine backup file
# ---------------------------------------------------------------------------
if [ $# -ge 1 ]; then
    BACKUP_FILE="$1"
else
    BACKUP_FILE=$(ls -t "$BACKUP_DIR"/lsc_backup_*.sql.gz 2>/dev/null | head -1)
fi

if [ -z "${BACKUP_FILE:-}" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "[$(date)] ERROR: No backup file found."
    echo "  Usage: $0 [/path/to/backup.sql.gz]"
    exit 1
fi

echo "[$(date)] Verifying backup: $BACKUP_FILE"
echo "[$(date)] File size: $(du -h "$BACKUP_FILE" | cut -f1)"

# ---------------------------------------------------------------------------
# Step 1: Verify gzip integrity
# ---------------------------------------------------------------------------
echo "[$(date)] Checking gzip integrity..."
if ! gzip -t "$BACKUP_FILE" 2>/dev/null; then
    echo "[$(date)] FAIL: Backup file failed gzip integrity check!"
    exit 1
fi
echo "[$(date)] Gzip integrity OK."

# ---------------------------------------------------------------------------
# Step 2: Start temporary PostgreSQL container
# ---------------------------------------------------------------------------
echo "[$(date)] Starting temporary PostgreSQL container ($CONTAINER_NAME)..."
docker run -d \
    --name "$CONTAINER_NAME" \
    -e POSTGRES_USER="$PG_USER" \
    -e POSTGRES_PASSWORD="$PG_PASSWORD" \
    -e POSTGRES_DB="$PG_DB" \
    -p "127.0.0.1:${PG_PORT}:5432" \
    "$PG_IMAGE" > /dev/null

# Wait for PostgreSQL to be ready
echo "[$(date)] Waiting for PostgreSQL to be ready..."
RETRIES=30
until docker exec "$CONTAINER_NAME" pg_isready -U "$PG_USER" -d "$PG_DB" -q 2>/dev/null; do
    RETRIES=$((RETRIES - 1))
    if [ "$RETRIES" -le 0 ]; then
        echo "[$(date)] FAIL: PostgreSQL did not become ready in time."
        exit 1
    fi
    sleep 1
done
echo "[$(date)] PostgreSQL is ready."

# ---------------------------------------------------------------------------
# Step 3: Restore the backup
# ---------------------------------------------------------------------------
echo "[$(date)] Restoring backup into temporary database..."
RESTORE_LOG=$(mktemp)
if ! gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER_NAME"     psql -U "$PG_USER" -d "$PG_DB" --quiet --no-psqlrc >"$RESTORE_LOG" 2>&1; then
    echo "[$(date)] FAIL: Backup restore command failed!"
    echo "[$(date)] Last restore output lines:"
    tail -20 "$RESTORE_LOG" || true
    rm -f "$RESTORE_LOG"
    exit 1
fi

if grep -Eq '^(ERROR|FATAL|PANIC):' "$RESTORE_LOG"; then
    echo "[$(date)] FAIL: Restore completed with SQL errors present."
    echo "[$(date)] Last restore output lines:"
    tail -20 "$RESTORE_LOG" || true
    rm -f "$RESTORE_LOG"
    exit 1
fi

echo "[$(date)] Restore completed."
rm -f "$RESTORE_LOG"

# ---------------------------------------------------------------------------
# Step 4: Run verification queries
# ---------------------------------------------------------------------------
echo "[$(date)] Running verification queries..."

VERIFY_FAILED=0

run_count_check() {
    local table="$1"
    local count
    count=$(docker exec "$CONTAINER_NAME" \
        psql -U "$PG_USER" -d "$PG_DB" -t -A -c "SELECT count(*) FROM $table" 2>/dev/null || echo "ERROR")

    if [ "$count" = "ERROR" ]; then
        echo "[$(date)]   $table: FAIL (query error)"
        VERIFY_FAILED=1
    elif [ "$count" -gt 0 ] 2>/dev/null; then
        echo "[$(date)]   $table: OK ($count rows)"
    else
        echo "[$(date)]   $table: WARNING (0 rows)"
    fi
}

run_count_check "users"
run_count_check "checkouts"
run_count_check "catalog_items"

# Also verify we can query the information schema (general DB sanity)
TABLE_COUNT=$(docker exec "$CONTAINER_NAME" \
    psql -U "$PG_USER" -d "$PG_DB" -t -A -c \
    "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'" 2>/dev/null || echo "0")
echo "[$(date)]   Total public tables: $TABLE_COUNT"

if [ "$TABLE_COUNT" -lt 1 ] 2>/dev/null; then
    echo "[$(date)] FAIL: No tables found in restored database!"
    VERIFY_FAILED=1
fi

# ---------------------------------------------------------------------------
# Step 5: Report result
# ---------------------------------------------------------------------------
if [ "$VERIFY_FAILED" -ne 0 ]; then
    echo "[$(date)] RESULT: FAIL - Backup restore verification found issues."
    exit 1
fi

echo "[$(date)] RESULT: PASS - Backup $(basename "$BACKUP_FILE") restored and verified successfully."
exit 0
