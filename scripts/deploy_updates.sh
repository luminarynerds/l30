#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

################################################################################
# Automated Deployment Script for Production-Ready Implementations
#
# Purpose: Safely deploy all new implementations with automatic rollback
# Usage: ./deploy_updates.sh [--dry-run] [--skip-backup] [--skip-tests]
# Exit codes: 0=success, 1=failure, 2=partial failure
################################################################################

set -o errexit
set -o pipefail

# Parse command line arguments
DRY_RUN=false
SKIP_BACKUP=false
SKIP_TESTS=false
VERBOSE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --skip-backup)
            SKIP_BACKUP=true
            shift
            ;;
        --skip-tests)
            SKIP_TESTS=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--dry-run] [--skip-backup] [--skip-tests] [--verbose]"
            exit 1
            ;;
    esac
done

# Configuration
BACKEND_DIR="/opt/l30/backend"
BACKUP_DIR="/opt/l30/backups"
SCRIPTS_DIR="/opt/l30/scripts"
LOG_DIR="/opt/l30/logs"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/deployment_backup_${TIMESTAMP}.sql"
DEPLOYMENT_LOG="${LOG_DIR}/deployment_${TIMESTAMP}.log"
ROLLBACK_LOG="${LOG_DIR}/rollback_${TIMESTAMP}.log"

# State tracking
BACKUP_CREATED=false
MIGRATIONS_APPLIED=false
SERVICES_RESTARTED=false
SMOKE_TESTS_PASSED=false
CRITICAL_ERROR=false

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Logging functions
log_header() {
    echo "================================================================================"
    echo "$1"
    echo "================================================================================"
}

log_info() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] [INFO] $1"
    echo -e "${BLUE}$msg${NC}"
    echo "$msg" >> "$DEPLOYMENT_LOG"
}

log_success() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] [SUCCESS] $1"
    echo -e "${GREEN}$msg${NC}"
    echo "$msg" >> "$DEPLOYMENT_LOG"
}

log_error() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] [ERROR] $1"
    echo -e "${RED}$msg${NC}"
    echo "$msg" >> "$DEPLOYMENT_LOG"
}

log_warning() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] [WARNING] $1"
    echo -e "${YELLOW}$msg${NC}"
    echo "$msg" >> "$DEPLOYMENT_LOG"
}

# Trap errors for cleanup
trap 'handle_exit' EXIT
trap 'handle_interrupt' INT TERM

handle_exit() {
    local exit_code=$?
    if [ $exit_code -ne 0 ] && [ "$CRITICAL_ERROR" = true ]; then
        log_error "Deployment encountered critical error, initiating rollback..."
        perform_rollback
    fi
}

handle_interrupt() {
    log_error "Deployment interrupted by user!"
    CRITICAL_ERROR=true
    exit 130
}

################################################################################
# Pre-Deployment Checks
################################################################################
pre_deployment_checks() {
    log_header "PRE-DEPLOYMENT CHECKS"

    log_info "Checking required directories..."
    for dir in "$BACKEND_DIR" "$BACKUP_DIR" "$LOG_DIR"; do
        if [ ! -d "$dir" ]; then
            log_error "Required directory not found: $dir"
            return 1
        fi
        log_success "Directory exists: $dir"
    done

    log_info "Checking required files..."
    if [ ! -f "$BACKEND_DIR/alembic.ini" ]; then
        log_error "Alembic configuration not found"
        return 1
    fi
    log_success "Alembic configuration found"

    log_info "Checking Python environment..."
    if ! command -v python3 &> /dev/null; then
        log_error "Python3 not found in PATH"
        return 1
    fi
    log_success "Python3 available"

    log_info "Checking database connectivity..."
    if ! PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1; then
        log_error "Cannot connect to database at $DB_HOST:$DB_PORT/$DB_NAME"
        return 1
    fi
    log_success "Database is accessible"

    log_info "Checking backend service status..."
    if systemctl is-active --quiet lsc-backend; then
        log_success "Backend service is running"
    else
        log_warning "Backend service is not running (will be started during deployment)"
    fi

    return 0
}

################################################################################
# Database Backup
################################################################################
create_database_backup() {
    log_header "DATABASE BACKUP"

    if [ "$SKIP_BACKUP" = true ]; then
        log_warning "Skipping database backup (--skip-backup flag set)"
        return 0
    fi

    log_info "Creating database backup to $BACKUP_FILE..."

    if PGPASSWORD="$DB_PASSWORD" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" > "$BACKUP_FILE" 2>&1; then
        BACKUP_CREATED=true
        local size=$(du -h "$BACKUP_FILE" | cut -f1)
        log_success "Database backup created successfully (size: $size)"
        return 0
    else
        log_error "Failed to create database backup"
        return 1
    fi
}

################################################################################
# Code Verification
################################################################################
verify_code_changes() {
    log_header "CODE VERIFICATION"

    log_info "Verifying scheduler service..."
    if cd "$BACKEND_DIR" && python3 -c "from app.services.scheduler_service import init_scheduler; print('OK')" > /dev/null 2>&1; then
        log_success "Scheduler service is valid"
    else
        log_error "Scheduler service import failed"
        return 1
    fi

    log_info "Verifying fine policy service..."
    if python3 -c "from app.services.fine_policy_service import apply_fine_policy; print('OK')" > /dev/null 2>&1; then
        log_success "Fine policy service is valid"
    else
        log_error "Fine policy service import failed"
        return 1
    fi

    log_info "Verifying response schemas..."
    if python3 -c "from app.schemas.fine import FineResponse; from app.schemas.circulation import CheckoutResponse; print('OK')" > /dev/null 2>&1; then
        log_success "Response schemas are valid"
    else
        log_error "Response schema import failed"
        return 1
    fi

    log_info "Verifying unified circulation service..."
    if python3 -c "from app.services.unified_circulation_service import checkout_item; print('OK')" > /dev/null 2>&1; then
        log_success "Unified circulation service is valid"
    else
        log_error "Unified circulation service import failed"
        return 1
    fi

    return 0
}

################################################################################
# Database Migrations
################################################################################
apply_database_migrations() {
    log_header "DATABASE MIGRATIONS"

    log_info "Checking current migration status..."
    cd "$BACKEND_DIR"
    local current_revision=$(alembic current 2>&1 || echo "unknown")
    log_info "Current revision: $current_revision"

    log_info "Showing pending migrations..."
    if [ "$VERBOSE" = true ]; then
        alembic upgrade --sql head >> "$DEPLOYMENT_LOG" 2>&1 || true
    fi

    if [ "$DRY_RUN" = true ]; then
        log_warning "DRY RUN MODE: Migrations would be applied but are skipped"
        log_info "SQL that would be executed:"
        alembic upgrade --sql head 2>&1 | head -50 >> "$DEPLOYMENT_LOG"
        return 0
    fi

    log_info "Applying database migrations..."
    if alembic upgrade head >> "$DEPLOYMENT_LOG" 2>&1; then
        MIGRATIONS_APPLIED=true
        local new_revision=$(alembic current 2>&1 || echo "unknown")
        log_success "Migrations applied successfully (new revision: $new_revision)"
        return 0
    else
        log_error "Database migration failed"
        CRITICAL_ERROR=true
        return 1
    fi
}

################################################################################
# Service Restart
################################################################################
stop_services() {
    log_header "STOPPING SERVICES"

    log_info "Stopping backend service..."
    if systemctl is-active --quiet lsc-backend; then
        if systemctl stop lsc-backend; then
            log_success "Backend service stopped"
        else
            log_error "Failed to stop backend service"
            return 1
        fi
    else
        log_warning "Backend service is not running"
    fi

    log_info "Stopping scheduler service..."
    if systemctl is-active --quiet lsc-scheduler; then
        if systemctl stop lsc-scheduler; then
            log_success "Scheduler service stopped"
        else
            log_warning "Failed to stop scheduler service (may not exist)"
        fi
    fi

    # Wait for graceful shutdown
    sleep 2

    return 0
}

start_services() {
    log_header "STARTING SERVICES"

    log_info "Starting backend service..."
    if [ "$DRY_RUN" = true ]; then
        log_warning "DRY RUN MODE: Services would be started but are skipped"
        return 0
    fi

    if systemctl start lsc-backend; then
        log_success "Backend service started"
        SERVICES_RESTARTED=true
        sleep 5
    else
        log_error "Failed to start backend service"
        CRITICAL_ERROR=true
        return 1
    fi

    # Verify backend is responding
    log_info "Verifying backend service is responding..."
    local max_retries=10
    local retry=0
    while [ $retry -lt $max_retries ]; do
        if curl -s -f -m 5 "http://localhost:8000/health" > /dev/null 2>&1; then
            log_success "Backend service is responding"
            return 0
        fi
        retry=$((retry + 1))
        log_warning "Backend not responding yet, retrying... ($retry/$max_retries)"
        sleep 2
    done

    log_error "Backend service failed to respond after multiple retries"
    CRITICAL_ERROR=true
    return 1
}

################################################################################
# Smoke Tests
################################################################################
run_smoke_tests() {
    log_header "SMOKE TESTS"

    if [ "$SKIP_TESTS" = true ]; then
        log_warning "Skipping smoke tests (--skip-tests flag set)"
        return 0
    fi

    if [ ! -f "$SCRIPTS_DIR/smoke_test.sh" ]; then
        log_warning "Smoke test script not found at $SCRIPTS_DIR/smoke_test.sh"
        return 0
    fi

    log_info "Running smoke test suite..."
    if bash "$SCRIPTS_DIR/smoke_test.sh" >> "$DEPLOYMENT_LOG" 2>&1; then
        SMOKE_TESTS_PASSED=true
        log_success "All smoke tests passed"
        return 0
    else
        local exit_code=$?
        if [ $exit_code -eq 2 ]; then
            log_warning "Smoke tests passed with warnings (exit code: 2)"
            return 0
        else
            log_error "Smoke tests failed (exit code: $exit_code)"
            CRITICAL_ERROR=true
            return 1
        fi
    fi
}


################################################################################
# Post-Deploy Gate Checks
################################################################################
run_post_deploy_checks() {
    log_header "POST-DEPLOY GATE CHECKS"

    local checker="$SCRIPTS_DIR/post-deploy-check.sh"
    if [ ! -f "$checker" ]; then
        log_warning "Post-deploy check script not found at $checker"
        return 0
    fi

    log_info "Running post-deploy gate checks..."
    if bash "$checker" >> "$DEPLOYMENT_LOG" 2>&1; then
        log_success "Post-deploy gate checks passed"
        return 0
    else
        log_error "Post-deploy gate checks failed"
        CRITICAL_ERROR=true
        return 1
    fi
}

################################################################################
# Rollback Procedure
################################################################################
perform_rollback() {
    log_header "ROLLBACK PROCEDURE" | tee -a "$ROLLBACK_LOG"

    log_info "Initiating rollback..." | tee -a "$ROLLBACK_LOG"

    # Rollback services
    if [ "$SERVICES_RESTARTED" = true ]; then
        log_info "Stopping services for rollback..." | tee -a "$ROLLBACK_LOG"
        systemctl stop lsc-backend lsc-scheduler 2>/dev/null || true
        sleep 2
    fi

    # NOTE: Rollback via 'alembic downgrade' is disabled - it drops tables and loses data
    # Instead, we rely on database restore from backup (below) which is much safer
    if [ "$MIGRATIONS_APPLIED" = true ]; then
        log_info "Skipping 'alembic downgrade' (unsafe) - will restore from backup instead" | tee -a "$ROLLBACK_LOG"
        # Database restore happens in next section
    fi

    # Restore from backup
    if [ "$BACKUP_CREATED" = true ] && [ -f "$BACKUP_FILE" ]; then
        log_info "Restoring database from backup..." | tee -a "$ROLLBACK_LOG"
        if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" < "$BACKUP_FILE" >> "$ROLLBACK_LOG" 2>&1; then
            log_success "Database restored from backup" | tee -a "$ROLLBACK_LOG"
        else
            log_error "Failed to restore from backup" | tee -a "$ROLLBACK_LOG"
        fi
    fi

    # Restart services
    log_info "Restarting services..." | tee -a "$ROLLBACK_LOG"
    if systemctl start lsc-backend; then
        log_success "Services restarted" | tee -a "$ROLLBACK_LOG"
    else
        log_error "Failed to restart services" | tee -a "$ROLLBACK_LOG"
    fi

    log_info "Rollback completed. Review $ROLLBACK_LOG for details." | tee -a "$ROLLBACK_LOG"
}

################################################################################
# Deployment Report
################################################################################
generate_deployment_report() {
    log_header "DEPLOYMENT REPORT"

    echo ""
    echo "Deployment Summary:"
    echo "  Timestamp: $TIMESTAMP"
    echo "  Backup Created: $BACKUP_CREATED ($BACKUP_FILE)"
    echo "  Migrations Applied: $MIGRATIONS_APPLIED"
    echo "  Services Restarted: $SERVICES_RESTARTED"
    echo "  Smoke Tests Passed: $SMOKE_TESTS_PASSED"
    echo ""
    echo "Log files:"
    echo "  Deployment: $DEPLOYMENT_LOG"
    [ "$CRITICAL_ERROR" = true ] && echo "  Rollback: $ROLLBACK_LOG"
    echo ""
    echo "Components Deployed:"
    echo "  - Hold expiration background job"
    echo "  - Overdue fine generation system"
    echo "  - Database performance indexes (24 new indexes)"
    echo "  - API response schema standardization"
    echo "  - Unified circulation service"
    echo ""
}

################################################################################
# Main Deployment Flow
################################################################################
main() {
    log_header "PRODUCTION DEPLOYMENT - $(date)"
    echo "Deployment ID: $TIMESTAMP"
    echo "Dry Run: $DRY_RUN"
    echo "Skip Backup: $SKIP_BACKUP"
    echo "Skip Tests: $SKIP_TESTS"
    echo ""

    # Create log file
    mkdir -p "$LOG_DIR"
    touch "$DEPLOYMENT_LOG"
    log_info "Deployment started"

    # Pre-deployment checks
    if ! pre_deployment_checks; then
        log_error "Pre-deployment checks failed"
        return 1
    fi

    # Database backup
    if ! create_database_backup; then
        log_error "Database backup failed"
        return 1
    fi

    # Code verification
    if ! verify_code_changes; then
        log_error "Code verification failed"
        return 1
    fi

    # Stop services
    if ! stop_services; then
        log_error "Failed to stop services"
        CRITICAL_ERROR=true
        return 1
    fi

    # Apply migrations
    if ! apply_database_migrations; then
        log_error "Database migration failed"
        CRITICAL_ERROR=true
        return 1
    fi

    # Start services
    if ! start_services; then
        log_error "Failed to start services"
        CRITICAL_ERROR=true
        return 1
    fi

    # Run smoke tests
    if ! run_smoke_tests; then
        log_error "Smoke tests failed"
        CRITICAL_ERROR=true
        return 1
    fi

    # Run post-deploy gate checks
    if ! run_post_deploy_checks; then
        log_error "Post-deploy checks failed"
        CRITICAL_ERROR=true
        return 1
    fi

    # Generate report
    generate_deployment_report

    if [ "$CRITICAL_ERROR" = false ]; then
        log_success "Deployment completed successfully!"
        log_info "All systems operational. Monitor logs for next 24 hours."
        return 0
    else
        log_error "Deployment encountered errors. Rollback may have been initiated."
        return 1
    fi
}

# Run main function
main
exit $?
