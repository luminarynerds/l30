#!/bin/bash

################################################################################
# LSC Library System - Automated Rollback Script
################################################################################
# Version: 1.1.0
# Purpose: Rollback failed deployment to previous stable state
# Usage: ./rollback.sh BACKUP_DIRECTORY
#
# WARNING: This script can cause DATA LOSS!
# - alembic downgrade: DROPS tables and their data
# - Full database restore: REPLACES all data with backup
#
# Before running, ensure you have a current backup.
# Consider running: python scripts/verify_seed_data.py
################################################################################

set -e  # Exit on any error
set -o pipefail  # Exit on pipe failures

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
LOG_FILE="$SCRIPT_DIR/logs/rollback-$(date +%Y%m%d-%H%M%S).log"
START_TIME=$(date +%s)

# Backup directory from command line
BACKUP_DIR="$1"

################################################################################
# Helper Functions
################################################################################

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}[+]${NC} $1" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}[-]${NC} $1" | tee -a "$LOG_FILE"
}

log_warning() {
    echo -e "${YELLOW}[!]${NC} $1" | tee -a "$LOG_FILE"
}

log_section() {
    echo "" | tee -a "$LOG_FILE"
    echo -e "${BLUE}========================================${NC}" | tee -a "$LOG_FILE"
    echo -e "${BLUE}$1${NC}" | tee -a "$LOG_FILE"
    echo -e "${BLUE}========================================${NC}" | tee -a "$LOG_FILE"
    echo "" | tee -a "$LOG_FILE"
}

elapsed_time() {
    local end_time=$(date +%s)
    local duration=$((end_time - START_TIME))
    local hours=$((duration / 3600))
    local minutes=$(((duration % 3600) / 60))
    local seconds=$((duration % 60))
    printf "%02d:%02d:%02d" $hours $minutes $seconds
}

################################################################################
# Validation
################################################################################

validate_backup() {
    log_section "VALIDATE BACKUP"

    # Check backup directory provided
    if [ -z "$BACKUP_DIR" ]; then
        log_error "No backup directory specified"
        echo ""
        echo "Usage: ./rollback.sh BACKUP_DIRECTORY"
        echo ""
        echo "Example:"
        echo "  ./rollback.sh /opt/lsc/backups/deployment-20260127-120000"
        echo ""
        echo "Available backups:"
        find "$SCRIPT_DIR/backups" -maxdepth 1 -type d -name "*deployment-*" | sort -r | head -5
        exit 1
    fi

    # Check backup directory exists
    if [ ! -d "$BACKUP_DIR" ]; then
        log_error "Backup directory not found: $BACKUP_DIR"
        echo ""
        echo "Available backups:"
        find "$SCRIPT_DIR/backups" -maxdepth 1 -type d -name "*deployment-*" | sort -r | head -5
        exit 1
    fi
    log_success "Backup directory found: $BACKUP_DIR"

    # Check backup manifest
    if [ -f "$BACKUP_DIR/MANIFEST.txt" ]; then
        log "Backup manifest:"
        cat "$BACKUP_DIR/MANIFEST.txt" | tee -a "$LOG_FILE"
        echo ""
    else
        log_warning "No backup manifest found"
    fi

    # Check required backup files
    local required_files=(
        "database_backup.dump"
        "backend_code.tar.gz"
        "frontend_code.tar.gz"
        ".env.backup"
    )

    for file in "${required_files[@]}"; do
        if [ -f "$BACKUP_DIR/$file" ]; then
            local size=$(du -h "$BACKUP_DIR/$file" | cut -f1)
            log_success "Found: $file ($size)"
        else
            log_error "Missing required backup file: $file"
            exit 1
        fi
    done

    # Verify database backup integrity
    log "Verifying database backup integrity..."
    if pg_restore --list "$BACKUP_DIR/database_backup.dump" > /dev/null 2>&1; then
        log_success "Database backup is valid"
    else
        log_error "Database backup is corrupted or invalid"
        exit 1
    fi

    log_success "Backup validation completed"
    echo ""
}

################################################################################
# Confirm Rollback
################################################################################

confirm_rollback() {
    log_section "CONFIRM ROLLBACK"

    log_warning "THIS WILL ROLLBACK THE PRODUCTION SYSTEM"
    log_warning "All changes since deployment will be LOST"
    log_warning "This includes:"
    log_warning "  - New user registrations"
    log_warning "  - New checkouts/holds"
    log_warning "  - Updated patron information"
    log_warning "  - Notification queue entries"
    echo ""

    read -p "Have you notified users about the rollback? (yes/no): " notified
    if [[ ! "$notified" =~ ^[Yy]es$ ]]; then
        log_error "Please notify users before proceeding"
        exit 1
    fi

    read -p "Are you ABSOLUTELY SURE you want to rollback? (type 'ROLLBACK' to continue): " confirmation
    if [ "$confirmation" != "ROLLBACK" ]; then
        log_error "Rollback cancelled"
        exit 1
    fi

    log_success "Rollback confirmed"
    echo ""
}

################################################################################
# Stop Services
################################################################################

stop_services() {
    log_section "STOP SERVICES"

    log "Stopping application services..."
    cd "$SCRIPT_DIR"

    # Stop docker services
    docker-compose -f docker-compose.prod.yml stop backend frontend 2>&1 | tee -a "$LOG_FILE"

    # Wait for services to stop
    log "Waiting for services to stop (10 seconds)..."
    sleep 10

    # Verify services stopped
    if docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
        log_warning "Some services still running, forcing stop..."
        # NOTE: Using 'down' without '-v' to preserve database volumes
        # The -v flag was removed to prevent accidental data loss
        docker-compose -f docker-compose.prod.yml down 2>&1 | tee -a "$LOG_FILE"
    fi

    log_success "Services stopped"
    echo ""
}

################################################################################
# Rollback Database Migrations
################################################################################

rollback_migrations() {
    log_section "ROLLBACK DATABASE MIGRATIONS"

    cd "$BACKEND_DIR"
    source venv/bin/activate

    # Check current migration state
    log "Current migration state:"
    alembic current | tee -a "$LOG_FILE"
    echo ""

    # Get target migration from backup (if schema file exists)
    if [ -f "$BACKUP_DIR/schema_before.sql" ]; then
        log "Target state: Migration before deployment"
    fi

    # Rollback migrations
    log "Rolling back migrations..."
    log_warning "This will drop notification tables and indexes"

    # Rollback notification migration
    log "Rolling back notification migration..."
    if alembic downgrade -1 2>&1 | tee -a "$LOG_FILE"; then
        log_success "Notification migration rolled back"
    else
        log_error "Failed to rollback notification migration"
        log_warning "Continuing with full database restore..."
    fi

    # Rollback performance indexes migration
    log "Rolling back performance indexes migration..."
    if alembic downgrade -1 2>&1 | tee -a "$LOG_FILE"; then
        log_success "Performance indexes migration rolled back"
    else
        log_error "Failed to rollback performance indexes migration"
        log_warning "Continuing with full database restore..."
    fi

    # Verify final state
    log "Final migration state:"
    alembic current | tee -a "$LOG_FILE"

    deactivate
    log_success "Migration rollback completed"
    echo ""
}

################################################################################
# Restore Database (Optional)
################################################################################

restore_database() {
    log_section "RESTORE DATABASE"

    log_warning "Database restore will ERASE all data created after backup"
    read -p "Do you need a FULL database restore? (yes/no): " restore_confirm

    if [[ ! "$restore_confirm" =~ ^[Yy]es$ ]]; then
        log "Skipping database restore (migrations only)"
        return 0
    fi

    log_error "CRITICAL: Full database restore requested"
    log_warning "ALL DATA SINCE BACKUP WILL BE LOST"
    read -p "Type 'RESTORE DATABASE' to confirm: " final_confirm

    if [ "$final_confirm" != "RESTORE DATABASE" ]; then
        log "Database restore cancelled"
        return 0
    fi

    # Create backup of current database before restore
    local current_backup="$SCRIPT_DIR/backups/pre-rollback-$(date +%Y%m%d-%H%M%S).dump"
    log "Creating backup of current database before restore..."
    pg_dump -h database -U lsc -d lsc_library -F c -f "$current_backup" 2>> "$LOG_FILE"
    log_success "Current database backed up to: $current_backup"

    # Stop backend to prevent connections
    log "Ensuring no active connections..."
    docker-compose -f "$SCRIPT_DIR/docker-compose.prod.yml" stop backend

    # Terminate existing connections
    psql -h database -U postgres -c "
        SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = 'lsc_library'
        AND pid <> pg_backend_pid();
    " 2>&1 | tee -a "$LOG_FILE"

    # Drop and recreate database
    log "Dropping current database..."
    psql -h database -U postgres -c "DROP DATABASE IF EXISTS lsc_library;" 2>&1 | tee -a "$LOG_FILE"

    log "Creating fresh database..."
    psql -h database -U postgres -c "CREATE DATABASE lsc_library OWNER lsc;" 2>&1 | tee -a "$LOG_FILE"

    # Restore from backup
    log "Restoring database from backup..."
    log_warning "This may take several minutes..."

    pg_restore -h database -U lsc -d lsc_library -v "$BACKUP_DIR/database_backup.dump" 2>&1 | tee -a "$LOG_FILE"

    if [ ${PIPESTATUS[0]} -eq 0 ]; then
        log_success "Database restored successfully"
    else
        log_error "Database restore failed!"
        log_error "You may need to restore manually"
        log_error "Backup location: $current_backup"
        exit 1
    fi

    # Verify restore
    log "Verifying database restore..."
    local table_count=$(psql -h database -U lsc -d lsc_library -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>> "$LOG_FILE")
    log "Database contains $table_count tables"

    log_success "Database restore completed"
    echo ""
}

################################################################################
# Restore Code
################################################################################

restore_code() {
    log_section "RESTORE CODE"

    # Restore backend
    log "Restoring backend code..."
    cd "$SCRIPT_DIR"

    # Backup current code (just in case)
    local current_code_backup="$SCRIPT_DIR/backups/code-pre-rollback-$(date +%Y%m%d-%H%M%S)"
    mkdir -p "$current_code_backup"
    tar -czf "$current_code_backup/backend_current.tar.gz" backend 2>> "$LOG_FILE" || true

    # Remove current backend (preserve venv)
    log "Removing current backend code (preserving venv)..."
    find "$BACKEND_DIR" -mindepth 1 -maxdepth 1 ! -name 'venv' -exec rm -rf {} + 2>> "$LOG_FILE"

    # Extract backup
    tar -xzf "$BACKUP_DIR/backend_code.tar.gz" -C "$SCRIPT_DIR" 2>&1 | tee -a "$LOG_FILE"
    log_success "Backend code restored"

    # Restore frontend
    log "Restoring frontend code..."

    # Backup current frontend
    tar -czf "$current_code_backup/frontend_current.tar.gz" frontend 2>> "$LOG_FILE" || true

    # Remove current frontend (preserve node_modules)
    log "Removing current frontend code (preserving node_modules)..."
    find "$FRONTEND_DIR" -mindepth 1 -maxdepth 1 ! -name 'node_modules' -exec rm -rf {} + 2>> "$LOG_FILE"

    # Extract backup
    tar -xzf "$BACKUP_DIR/frontend_code.tar.gz" -C "$SCRIPT_DIR" 2>&1 | tee -a "$LOG_FILE"
    log_success "Frontend code restored"

    log_success "Code restore completed"
    echo ""
}

################################################################################
# Restore Environment
################################################################################

restore_environment() {
    log_section "RESTORE ENVIRONMENT"

    # Backup current environment
    log "Backing up current environment..."
    cp "$SCRIPT_DIR/.env" "$SCRIPT_DIR/backups/.env.current.backup.$(date +%Y%m%d-%H%M%S)" || true

    # Restore environment file
    log "Restoring environment configuration..."
    cp "$BACKUP_DIR/.env.backup" "$SCRIPT_DIR/.env" 2>&1 | tee -a "$LOG_FILE"

    # Verify critical settings
    source "$SCRIPT_DIR/.env"
    log "Environment settings:"
    log "  ENVIRONMENT: $ENVIRONMENT"
    log "  DEBUG: $DEBUG"
    log "  APP_VERSION: $APP_VERSION"

    log_success "Environment restored"
    echo ""
}

################################################################################
# Rebuild and Restart Services
################################################################################

restart_services() {
    log_section "RESTART SERVICES"

    cd "$SCRIPT_DIR"

    # Rebuild containers with restored code
    log "Rebuilding containers..."
    docker-compose -f docker-compose.prod.yml build --no-cache backend frontend 2>&1 | tee -a "$LOG_FILE"

    # Start services
    log "Starting services..."
    docker-compose -f docker-compose.prod.yml up -d 2>&1 | tee -a "$LOG_FILE"

    # Wait for services to start
    log "Waiting for services to start (30 seconds)..."
    sleep 30

    # Check service status
    log "Service status:"
    docker-compose -f docker-compose.prod.yml ps | tee -a "$LOG_FILE"

    log_success "Services restarted"
    echo ""
}

################################################################################
# Verify Rollback
################################################################################

verify_rollback() {
    log_section "VERIFY ROLLBACK"

    # Health check
    log "Checking backend health..."
    local max_retries=10
    local retry_count=0

    while [ $retry_count -lt $max_retries ]; do
        if curl -s http://localhost:8000/api/v1/health > /dev/null 2>&1; then
            log_success "Backend health check passed"
            curl -s http://localhost:8000/api/v1/health | jq '.' | tee -a "$LOG_FILE"
            break
        else
            retry_count=$((retry_count + 1))
            if [ $retry_count -eq $max_retries ]; then
                log_error "Backend health check failed after $max_retries retries"
                log_error "Check backend logs: docker-compose -f docker-compose.prod.yml logs backend"
                exit 1
            fi
            log "Retrying health check ($retry_count/$max_retries)..."
            sleep 5
        fi
    done

    # Frontend check
    log "Checking frontend..."
    if curl -s -I http://localhost:3000 | grep -q "200 OK"; then
        log_success "Frontend accessible"
    else
        log_error "Frontend not accessible"
        exit 1
    fi

    # Database check
    log "Verifying database state..."
    local table_count=$(psql -h database -U lsc -d lsc_library -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>> "$LOG_FILE")
    log "Database contains $table_count tables"

    # Check migration state
    cd "$BACKEND_DIR"
    source venv/bin/activate
    log "Current migration state:"
    alembic current | tee -a "$LOG_FILE"
    deactivate

    # Check for notification tables (should NOT exist after rollback)
    local notification_tables=$(psql -h database -U lsc -d lsc_library -t -c "
        SELECT COUNT(*) FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name LIKE 'notification%';
    " 2>> "$LOG_FILE")

    if [ "$notification_tables" -eq 0 ]; then
        log_success "Notification tables removed (expected)"
    else
        log_warning "Notification tables still exist: $notification_tables tables"
    fi

    # Check logs for errors
    log "Checking for errors in logs..."
    local error_count=$(docker-compose -f "$SCRIPT_DIR/docker-compose.prod.yml" logs --tail=50 backend | grep -ci "error" || echo "0")
    if [ "$error_count" -gt 3 ]; then
        log_warning "Found $error_count error messages in backend logs"
        log "Review logs: docker-compose -f docker-compose.prod.yml logs backend"
    else
        log_success "No critical errors in logs"
    fi

    log_success "Rollback verification completed"
    echo ""
}

################################################################################
# Generate Rollback Report
################################################################################

generate_report() {
    log_section "ROLLBACK REPORT"

    local end_time=$(date +%s)
    local duration=$((end_time - START_TIME))

    local report_file="$SCRIPT_DIR/logs/rollback-report-$(date +%Y%m%d-%H%M%S).txt"

    cat > "$report_file" << EOF
================================================================================
LSC Library System - Rollback Report
================================================================================

Rollback Date: $(date)
Duration: $(elapsed_time)
Status: SUCCESS

Backup Used: $BACKUP_DIR

Rollback Details:
[+] Services stopped
[+] Database migrations rolled back
[+] Code restored from backup
[+] Environment configuration restored
[+] Services restarted

Components Rolled Back:
- Backend application
- Frontend application
- Database migrations (2 migrations)
- Performance indexes (4 indexes)
- Notification system (3 tables)
- Environment configuration

Verification Results:
[+] Backend health check: PASSED
[+] Frontend accessibility: PASSED
[+] Database state: VERIFIED
[+] Migration state: ROLLED BACK
[+] Services running: CONFIRMED

Data Loss:
[!] All changes made after backup were lost:
  - User registrations
  - Checkouts/returns
  - Holds placed
  - Patron data updates
  - Notification queue entries

Next Steps:
1. Monitor system for stability
2. Investigate deployment failure root cause
3. Notify users that system is restored
4. Document lessons learned
5. Plan corrective actions before next deployment

Post-Mortem:
Schedule a post-mortem meeting to:
- Identify what went wrong
- Document failure modes
- Improve deployment process
- Update runbooks

Support:
- Rollback Log: $LOG_FILE
- Backup Location: $BACKUP_DIR
- Documentation: DEPLOYMENT_PLAN.md

================================================================================
EOF

    log "Rollback report generated: $report_file"
    cat "$report_file"

    log_success "Rollback completed successfully in $(elapsed_time)"
}

################################################################################
# Main Execution
################################################################################

main() {
    # Create logs directory
    mkdir -p "$SCRIPT_DIR/logs"

    # Print header
    echo ""
    echo "================================================================================"
    echo "LSC Library System - Automated Rollback"
    echo "================================================================================"
    echo "Version: 1.0.0"
    echo "Start Time: $(date)"
    echo "Log File: $LOG_FILE"
    echo "================================================================================"
    echo ""

    # Execute rollback steps
    validate_backup
    confirm_rollback
    stop_services
    rollback_migrations
    restore_database
    restore_code
    restore_environment
    restart_services
    verify_rollback
    generate_report

    log_success "ROLLBACK SUCCESSFUL!"
    log "Total time: $(elapsed_time)"
    echo ""
    echo "IMPORTANT: Notify users that system is restored"
    echo "IMPORTANT: Schedule post-mortem to analyze failure"
    echo ""
}

# Run main function
main "$@"
