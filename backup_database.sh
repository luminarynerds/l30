#!/bin/bash
# Pre-deployment database backup script

BACKUP_DIR="/opt/lsc/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/pre_staging_deployment_${TIMESTAMP}.sql"

echo "Starting pre-staging deployment database backup..."
echo "Backup file: $BACKUP_FILE"

# Create backup
docker exec lsc-database pg_dump -U lsc -d lsc_library --format=plain > "$BACKUP_FILE" 2>&1

# Check backup size
if [ -f "$BACKUP_FILE" ]; then
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    LINES=$(wc -l < "$BACKUP_FILE")
    echo "✓ Backup created successfully"
    echo "  File: $BACKUP_FILE"
    echo "  Size: $SIZE"
    echo "  Lines: $LINES"
    
    # Verify backup integrity
    if head -20 "$BACKUP_FILE" | grep -q "PostgreSQL"; then
        echo "✓ Backup integrity verified (PostgreSQL dump header present)"
    else
        echo "⚠ WARNING: Could not verify backup header"
    fi
else
    echo "✗ ERROR: Backup file was not created"
    exit 1
fi

echo ""
echo "Backup timestamp: $TIMESTAMP"
echo "BACKUP_FILE=$BACKUP_FILE"
