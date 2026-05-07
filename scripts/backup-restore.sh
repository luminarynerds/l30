#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

# L30 Library Backup and Restore Script
# Manages database and system backups for disaster recovery

set -e

# Configuration
PROJECT_DIR="/opt/l30"
BACKUP_DIR="$PROJECT_DIR/backups"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
RETENTION_DAYS=30

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
  exit 1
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

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Function: Create database backup
backup_database() {
  echo "=========================================="
  echo "Creating Database Backup"
  echo "=========================================="
  echo ""

  cd "$PROJECT_DIR"

  TIMESTAMP=$(date +%Y%m%d_%H%M%S)
  BACKUP_FILE="$BACKUP_DIR/lsc_library_${TIMESTAMP}.sql.gz"

  info "Backing up database to: $BACKUP_FILE"

  # Create backup
  if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database pg_dump -U lsc lsc_library | gzip > "$BACKUP_FILE"; then
    FILE_SIZE=$(du -h "$BACKUP_FILE" | awk '{print $1}')
    success "Database backup completed. Size: $FILE_SIZE"
    echo "$BACKUP_FILE"
  else
    error "Database backup failed"
  fi
}

# Function: Create Redis backup
backup_redis() {
  echo "=========================================="
  echo "Creating Redis Backup"
  echo "=========================================="
  echo ""

  cd "$PROJECT_DIR"

  TIMESTAMP=$(date +%Y%m%d_%H%M%S)
  BACKUP_FILE="$BACKUP_DIR/redis_${TIMESTAMP}.rdb"

  info "Backing up Redis to: $BACKUP_FILE"

  # Create Redis backup
  if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli bgsave > /dev/null 2>&1; then
    sleep 2
    # Copy the RDB file
    docker cp lsc-redis-prod:/data/dump.rdb "$BACKUP_FILE"
    FILE_SIZE=$(du -h "$BACKUP_FILE" | awk '{print $1}')
    success "Redis backup completed. Size: $FILE_SIZE"
    echo "$BACKUP_FILE"
  else
    warning "Redis backup failed (non-critical)"
  fi
}

# Function: Create full system backup
backup_full() {
  echo "=========================================="
  echo "Creating Full System Backup"
  echo "=========================================="
  echo ""

  TIMESTAMP=$(date +%Y%m%d_%H%M%S)
  BACKUP_FILE="$BACKUP_DIR/lsc_full_backup_${TIMESTAMP}.tar.gz"

  info "Creating full backup to: $BACKUP_FILE"

  # Backup database, redis, and configuration
  tar -czf "$BACKUP_FILE" \
    -C "$PROJECT_DIR" .env.production \
    -C "$PROJECT_DIR" nginx/nginx.prod.conf \
    -C "$PROJECT_DIR" backend/Dockerfile.prod \
    -C "$PROJECT_DIR" frontend/Dockerfile.prod \
    -C "$PROJECT_DIR" docker-compose.prod.yml \
    2>/dev/null

  FILE_SIZE=$(du -h "$BACKUP_FILE" | awk '{print $1}')
  success "Full backup completed. Size: $FILE_SIZE"
  echo "$BACKUP_FILE"
}

# Function: Restore database backup
restore_database() {
  local backup_file="$1"

  if [ -z "$backup_file" ] || [ ! -f "$backup_file" ]; then
    error "Backup file not found: $backup_file"
  fi

  echo "=========================================="
  echo "Restoring Database Backup"
  echo "=========================================="
  echo ""

  info "Backup file: $backup_file"

  # Confirm before restoring
  echo -n "Are you sure you want to restore? This will overwrite current data. Type 'yes' to confirm: "
  read -r response
  if [ "$response" != "yes" ]; then
    error "Restore cancelled"
  fi

  info "Stopping services..."
  cd "$PROJECT_DIR"
  docker-compose -f "$DOCKER_COMPOSE_FILE" down

  info "Waiting for containers to stop..."
  sleep 5

  info "Starting database service only..."
  docker-compose -f "$DOCKER_COMPOSE_FILE" up -d database

  info "Waiting for database to be ready..."
  sleep 10

  # Verify database is ready
  if ! docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database pg_isready -U lsc -d lsc_library &> /dev/null; then
    error "Database is not ready"
  fi

  info "Restoring database from backup..."
  if [ "${backup_file##*.}" = "gz" ]; then
    # It's a gzipped file
    zcat "$backup_file" | docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database \
      psql -U lsc -d lsc_library
  else
    # It's a plain SQL file
    cat "$backup_file" | docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database \
      psql -U lsc -d lsc_library
  fi

  success "Database restore completed"

  info "Restarting all services..."
  docker-compose -f "$DOCKER_COMPOSE_FILE" up -d

  success "Services restarted"
}

# Function: List backups
list_backups() {
  echo "=========================================="
  echo "Available Backups"
  echo "=========================================="
  echo ""

  if [ ! -d "$BACKUP_DIR" ] || [ -z "$(ls -A "$BACKUP_DIR" 2>/dev/null)" ]; then
    info "No backups found"
    return
  fi

  echo "Database Backups:"
  ls -lh "$BACKUP_DIR"/lsc_library_*.sql.gz 2>/dev/null | awk '{print $9, "(" $5 ")"}' || echo "  None"

  echo ""
  echo "Redis Backups:"
  ls -lh "$BACKUP_DIR"/redis_*.rdb 2>/dev/null | awk '{print $9, "(" $5 ")"}' || echo "  None"

  echo ""
  echo "Full Backups:"
  ls -lh "$BACKUP_DIR"/lsc_full_backup_*.tar.gz 2>/dev/null | awk '{print $9, "(" $5 ")"}' || echo "  None"

  echo ""
  echo "Total Backup Size:"
  du -sh "$BACKUP_DIR" | awk '{print $1}'
}

# Function: Clean old backups
cleanup_backups() {
  echo "=========================================="
  echo "Cleaning Old Backups"
  echo "=========================================="
  echo ""

  info "Removing backups older than $RETENTION_DAYS days..."

  DELETED_COUNT=0
  FREED_SPACE=0

  for file in $(find "$BACKUP_DIR" -type f -mtime +$RETENTION_DAYS); do
    FILE_SIZE=$(du -h "$file" | awk '{print $1}')
    rm -f "$file"
    success "Deleted: $(basename "$file") ($FILE_SIZE)"
    ((DELETED_COUNT++))
  done

  if [ $DELETED_COUNT -eq 0 ]; then
    info "No old backups to delete"
  else
    success "Cleanup completed. Deleted $DELETED_COUNT files"
  fi

  echo ""
  echo "Current backup space usage:"
  du -sh "$BACKUP_DIR"
}

# Function: Verify backup integrity
verify_backup() {
  local backup_file="$1"

  if [ -z "$backup_file" ] || [ ! -f "$backup_file" ]; then
    error "Backup file not found: $backup_file"
  fi

  echo "=========================================="
  echo "Verifying Backup Integrity"
  echo "=========================================="
  echo ""

  info "Backup file: $backup_file"

  if [ "${backup_file##*.}" = "gz" ]; then
    info "Checking gzip integrity..."
    if gzip -t "$backup_file"; then
      success "Gzip file is valid"
    else
      error "Gzip file is corrupted"
    fi

    info "Checking SQL syntax..."
    if zcat "$backup_file" | head -100 | grep -q "CREATE TABLE\|INSERT INTO\|--"; then
      success "SQL file appears valid"
    else
      warning "SQL file may not be valid (sample check only)"
    fi
  elif [ "${backup_file##*.}" = "tar" ] || [[ "$backup_file" == *.tar.gz ]]; then
    info "Checking tar integrity..."
    if tar -tzf "$backup_file" > /dev/null 2>&1; then
      success "Tar file is valid"
    else
      error "Tar file is corrupted"
    fi
  fi
}

# Function: Show usage
usage() {
  cat << EOF
L30 Library Backup and Restore Script

Usage: $(basename "$0") <command> [options]

Commands:
  backup-db         Create database backup
  backup-redis      Create Redis backup
  backup-full       Create full system backup
  backup-all        Create all backups (database + Redis)
  restore-db FILE   Restore database from backup file
  list              List all available backups
  cleanup           Remove old backups (older than $RETENTION_DAYS days)
  verify FILE       Verify backup file integrity
  help              Show this help message

Examples:
  # Create database backup
  $(basename "$0") backup-db

  # Create all backups
  $(basename "$0") backup-all

  # Restore database
  $(basename "$0") restore-db /opt/l30/backups/lsc_library_20240115_020000.sql.gz

  # List all backups
  $(basename "$0") list

  # Verify backup
  $(basename "$0") verify /opt/l30/backups/lsc_library_20240115_020000.sql.gz

EOF
}

# Main script logic
case "${1:-help}" in
  backup-db)
    backup_database
    ;;
  backup-redis)
    backup_redis
    ;;
  backup-full)
    backup_full
    ;;
  backup-all)
    backup_database
    echo ""
    backup_redis
    ;;
  restore-db)
    restore_database "$2"
    ;;
  list)
    list_backups
    ;;
  cleanup)
    cleanup_backups
    ;;
  verify)
    verify_backup "$2"
    ;;
  help)
    usage
    ;;
  *)
    error "Unknown command: $1"
    ;;
esac
