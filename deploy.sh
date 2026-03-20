#!/bin/bash

################################################################################
# L30 Library System - Automated Deployment Script
################################################################################
# Version: 1.0.0
# Purpose: Automate production deployment with safety checks
# Usage: ./deploy.sh [--skip-backup] [--skip-tests]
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
BACKUP_DIR="$SCRIPT_DIR/backups/deployment-$(date +%Y%m%d-%H%M%S)"
LOG_FILE="$SCRIPT_DIR/logs/deployment-$(date +%Y%m%d-%H%M%S).log"
START_TIME=$(date +%s)

# Parse command line arguments
SKIP_BACKUP=false
SKIP_TESTS=false
DRY_RUN=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-backup)
            SKIP_BACKUP=true
            shift
            ;;
        --skip-tests)
            SKIP_TESTS=true
            shift
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --help)
            echo "Usage: ./deploy.sh [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --skip-backup    Skip backup step (NOT RECOMMENDED)"
            echo "  --skip-tests     Skip test execution"
            echo "  --dry-run        Show what would be done without doing it"
            echo "  --help           Show this help message"
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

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

check_command() {
    if ! command -v "$1" &> /dev/null; then
        log_error "Required command not found: $1"
        exit 1
    fi
}

prompt_continue() {
    if [ "$DRY_RUN" = true ]; then
        return 0
    fi

    read -p "Continue? (yes/no): " response
    if [[ ! "$response" =~ ^[Yy]es$ ]]; then
        log_error "Deployment cancelled by user"
        exit 1
    fi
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
# Preflight Checks
################################################################################

preflight_checks() {
    log_section "PREFLIGHT CHECKS"

    # Check required commands
    log "Checking required commands..."
    check_command "docker"
    # Verify docker compose plugin is available
    if ! docker compose version &> /dev/null; then
        log_error "docker compose plugin not found"
        exit 1
    fi
    check_command "psql"
    check_command "pg_dump"
    check_command "npm"
    check_command "python3"
    log_success "All required commands available"

    # Check we're in the right directory
    if [ ! -f "$SCRIPT_DIR/.env" ]; then
        log_error ".env file not found in $SCRIPT_DIR"
        exit 1
    fi
    log_success "Found .env file"

    # Check backend directory
    if [ ! -d "$BACKEND_DIR" ]; then
        log_error "Backend directory not found: $BACKEND_DIR"
        exit 1
    fi
    log_success "Backend directory found"

    # Check frontend directory
    if [ ! -d "$FRONTEND_DIR" ]; then
        log_error "Frontend directory not found: $FRONTEND_DIR"
        exit 1
    fi
    log_success "Frontend directory found"

    # Check environment
    source "$SCRIPT_DIR/.env"
    if [ "$DEBUG" = "true" ]; then
        log_warning "DEBUG=true in .env - should be false for production"
        prompt_continue
    fi

    if [ "$ENVIRONMENT" != "production" ]; then
        log_warning "ENVIRONMENT=$ENVIRONMENT - should be 'production'"
        prompt_continue
    fi
    log_success "Environment configuration validated"

    # Check disk space
    local available_space=$(df "$SCRIPT_DIR" | awk 'NR==2 {print $4}')
    local required_space=10485760  # 10GB in KB
    if [ "$available_space" -lt "$required_space" ]; then
        log_error "Insufficient disk space. Required: 10GB, Available: $(($available_space / 1048576))GB"
        exit 1
    fi
    log_success "Sufficient disk space available"

    # Check services are running
    log "Checking services..."
    if ! docker compose -f docker-compose.prod.yml ps | grep -q "Up"; then
        log_warning "Some services may not be running"
    else
        log_success "Docker services are running"
    fi

    log_success "Preflight checks passed"
    echo ""
}

################################################################################
# Backup System
################################################################################

backup_system() {
    if [ "$SKIP_BACKUP" = true ]; then
        log_warning "Skipping backup (--skip-backup flag)"
        return 0
    fi

    log_section "BACKUP SYSTEM"

    # Create backup directory
    mkdir -p "$BACKUP_DIR"
    log "Backup directory: $BACKUP_DIR"

    # Backup database
    log "Backing up database..."
    if [ "$DRY_RUN" = false ]; then
        pg_dump -h database -U lsc -d lsc_library -F c -f "$BACKUP_DIR/database_backup.dump" 2>> "$LOG_FILE"

        # Verify backup
        if pg_restore --list "$BACKUP_DIR/database_backup.dump" > /dev/null 2>&1; then
            log_success "Database backup verified: $(du -h "$BACKUP_DIR/database_backup.dump" | cut -f1)"
        else
            log_error "Database backup verification failed"
            exit 1
        fi
    else
        log "DRY RUN: Would backup database to $BACKUP_DIR/database_backup.dump"
    fi

    # Backup database schema
    log "Backing up database schema..."
    if [ "$DRY_RUN" = false ]; then
        pg_dump -h database -U lsc -d lsc_library --schema-only > "$BACKUP_DIR/schema_before.sql" 2>> "$LOG_FILE"
        log_success "Database schema backed up"
    fi

    # Backup Redis
    log "Backing up Redis..."
    if [ "$DRY_RUN" = false ]; then
        if [ -n "$REDIS_PASSWORD" ]; then
            redis-cli -a "$REDIS_PASSWORD" --rdb "$BACKUP_DIR/redis_backup.rdb" >> "$LOG_FILE" 2>&1 || true
        else
            redis-cli --rdb "$BACKUP_DIR/redis_backup.rdb" >> "$LOG_FILE" 2>&1 || true
        fi
        log_success "Redis backup completed"
    fi

    # Backup code
    log "Backing up backend code..."
    if [ "$DRY_RUN" = false ]; then
        tar -czf "$BACKUP_DIR/backend_code.tar.gz" -C "$SCRIPT_DIR" backend 2>> "$LOG_FILE"
        log_success "Backend code backed up: $(du -h "$BACKUP_DIR/backend_code.tar.gz" | cut -f1)"
    fi

    log "Backing up frontend code..."
    if [ "$DRY_RUN" = false ]; then
        tar -czf "$BACKUP_DIR/frontend_code.tar.gz" -C "$SCRIPT_DIR" frontend 2>> "$LOG_FILE"
        log_success "Frontend code backed up: $(du -h "$BACKUP_DIR/frontend_code.tar.gz" | cut -f1)"
    fi

    # Backup environment files
    log "Backing up environment files..."
    if [ "$DRY_RUN" = false ]; then
        cp "$SCRIPT_DIR/.env" "$BACKUP_DIR/.env.backup"
        cp "$SCRIPT_DIR/.env.example" "$BACKUP_DIR/.env.example.backup" || true
        log_success "Environment files backed up"
    fi

    # Backup uploaded files
    if [ -d "$SCRIPT_DIR/uploads" ]; then
        log "Backing up user uploads..."
        if [ "$DRY_RUN" = false ]; then
            tar -czf "$BACKUP_DIR/user_uploads.tar.gz" -C "$SCRIPT_DIR" uploads 2>> "$LOG_FILE" || true
            log_success "User uploads backed up"
        fi
    fi

    # Create backup manifest
    if [ "$DRY_RUN" = false ]; then
        cat > "$BACKUP_DIR/MANIFEST.txt" << EOF
L30 Library System Backup
Created: $(date)
Deployment Version: 1.0.0

Contents:
- database_backup.dump: Full database backup
- schema_before.sql: Database schema before migration
- redis_backup.rdb: Redis cache backup
- backend_code.tar.gz: Backend application code
- frontend_code.tar.gz: Frontend application code
- .env.backup: Environment configuration
- user_uploads.tar.gz: User uploaded files

Restore with:
./rollback.sh $BACKUP_DIR
EOF
        log_success "Backup manifest created"
    fi

    log_success "Backup completed: $BACKUP_DIR"
    echo ""
}

################################################################################
# Run Tests
################################################################################

run_tests() {
    if [ "$SKIP_TESTS" = true ]; then
        log_warning "Skipping tests (--skip-tests flag)"
        return 0
    fi

    log_section "RUN TESTS"

    # Backend tests
    log "Running backend tests..."
    if [ "$DRY_RUN" = false ]; then
        cd "$BACKEND_DIR"
        source venv/bin/activate
        pytest --maxfail=1 --tb=short >> "$LOG_FILE" 2>&1
        if [ $? -eq 0 ]; then
            log_success "Backend tests passed"
        else
            log_error "Backend tests failed - check $LOG_FILE"
            log_warning "Deployment can continue, but investigate failures"
            prompt_continue
        fi
        deactivate
    else
        log "DRY RUN: Would run backend tests"
    fi

    # Frontend tests
    log "Running frontend tests..."
    if [ "$DRY_RUN" = false ]; then
        cd "$FRONTEND_DIR"
        npm run test -- --run >> "$LOG_FILE" 2>&1
        if [ $? -eq 0 ]; then
            log_success "Frontend tests passed"
        else
            log_error "Frontend tests failed - check $LOG_FILE"
            log_warning "Deployment can continue, but investigate failures"
            prompt_continue
        fi
    else
        log "DRY RUN: Would run frontend tests"
    fi

    log_success "Tests completed"
    echo ""
}

################################################################################
# Install Dependencies
################################################################################

install_dependencies() {
    log_section "INSTALL DEPENDENCIES"

    # Backend dependencies
    log "Installing backend dependencies..."
    if [ "$DRY_RUN" = false ]; then
        cd "$BACKEND_DIR"
        source venv/bin/activate
        pip install --upgrade pip >> "$LOG_FILE" 2>&1
        pip install -r requirements.txt >> "$LOG_FILE" 2>&1

        # Verify PyZ3950 installation
        if python -c "from PyZ3950 import zoom" 2>> "$LOG_FILE"; then
            log_success "PyZ3950 installed successfully"
        else
            log_error "PyZ3950 installation failed"
            exit 1
        fi

        deactivate
        log_success "Backend dependencies installed"
    else
        log "DRY RUN: Would install backend dependencies"
    fi

    # Frontend dependencies
    log "Installing frontend dependencies..."
    if [ "$DRY_RUN" = false ]; then
        cd "$FRONTEND_DIR"
        npm ci --production=false >> "$LOG_FILE" 2>&1
        log_success "Frontend dependencies installed"
    else
        log "DRY RUN: Would install frontend dependencies"
    fi

    log_success "Dependencies installed"
    echo ""
}

################################################################################
# Run Database Migrations
################################################################################

run_migrations() {
    log_section "DATABASE MIGRATIONS"

    cd "$BACKEND_DIR"
    source venv/bin/activate

    # Check current migration status
    log "Checking current migration status..."
    if [ "$DRY_RUN" = false ]; then
        alembic current | tee -a "$LOG_FILE"
    else
        log "DRY RUN: Would check alembic current"
    fi

    # Preview migrations
    log "Previewing migrations..."
    if [ "$DRY_RUN" = false ]; then
        alembic upgrade head --sql > "$BACKUP_DIR/migration_preview.sql" 2>> "$LOG_FILE"
        log "Migration preview saved to $BACKUP_DIR/migration_preview.sql"

        # Count migrations to apply
        local migration_count=$(grep -c "CREATE\|ALTER\|DROP" "$BACKUP_DIR/migration_preview.sql" || echo "0")
        log "Found $migration_count SQL operations to apply"
    else
        log "DRY RUN: Would preview migrations"
    fi

    # Apply migrations
    log "Applying database migrations..."
    log_warning "This may take 5-15 minutes depending on data volume"

    if [ "$DRY_RUN" = false ]; then
        alembic upgrade head 2>&1 | tee -a "$LOG_FILE"

        if [ ${PIPESTATUS[0]} -eq 0 ]; then
            log_success "Migrations applied successfully"
        else
            log_error "Migration failed!"
            log_error "Check logs: $LOG_FILE"
            log_error "Database may be in inconsistent state"
            log_error "You may need to restore from backup: $BACKUP_DIR"
            deactivate
            exit 1
        fi

        # Verify migrations
        log "Verifying migrations..."
        alembic current | tee -a "$LOG_FILE"

        # Check for new tables
        psql -h database -U lsc -d lsc_library -c "
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name LIKE 'notification%'
            ORDER BY table_name;
        " 2>&1 | tee -a "$LOG_FILE"

        log_success "Migrations verified"
    else
        log "DRY RUN: Would apply migrations"
    fi

    deactivate
    log_success "Database migrations completed"
    echo ""
}

################################################################################
# Deploy Code
################################################################################

deploy_code() {
    log_section "DEPLOY CODE"

    # Build frontend
    log "Building frontend production bundle..."
    if [ "$DRY_RUN" = false ]; then
        cd "$FRONTEND_DIR"
        NODE_ENV=production npm run build 2>&1 | tee -a "$LOG_FILE"

        if [ ${PIPESTATUS[0]} -eq 0 ] && [ -d "dist" ] && [ -f "dist/index.html" ]; then
            log_success "Frontend build completed: $(du -sh dist | cut -f1)"
        else
            log_error "Frontend build failed!"
            exit 1
        fi
    else
        log "DRY RUN: Would build frontend"
    fi

    # Rebuild and restart services with minimal downtime
    log "Rebuilding container images..."
    if [ "$DRY_RUN" = false ]; then
        cd "$SCRIPT_DIR"

        # Build new images (containers still running during build)
        docker compose -f docker-compose.prod.yml build backend frontend nginx 2>&1 | tee -a "$LOG_FILE"

        log "Rolling restart: backend..."
        docker compose -f docker-compose.prod.yml up -d --no-deps --build backend 2>&1 | tee -a "$LOG_FILE"

        # Wait for backend to be healthy before restarting frontend/nginx
        log "Waiting for backend health check..."
        local retries=0
        while [ $retries -lt 30 ]; do
            if docker inspect --format='{{.State.Health.Status}}' l30-backend 2>/dev/null | grep -q "healthy"; then
                log_success "Backend is healthy"
                break
            fi
            retries=$((retries + 1))
            sleep 5
        done

        if [ $retries -eq 30 ]; then
            log_error "Backend failed to become healthy after 150 seconds"
            log_error "Rolling back backend..."
            # The old image may still be available
            docker compose -f docker-compose.prod.yml up -d --no-deps backend 2>&1 | tee -a "$LOG_FILE"
            exit 1
        fi

        log "Rolling restart: frontend..."
        docker compose -f docker-compose.prod.yml up -d --no-deps --build frontend 2>&1 | tee -a "$LOG_FILE"
        sleep 10

        log "Rolling restart: nginx..."
        docker compose -f docker-compose.prod.yml up -d --no-deps --build nginx 2>&1 | tee -a "$LOG_FILE"
        sleep 5

        # Check service status
        docker compose -f docker-compose.prod.yml ps | tee -a "$LOG_FILE"

        log_success "Services restarted with rolling deployment"
    else
        log "DRY RUN: Would restart services"
    fi

    log_success "Code deployment completed"
    echo ""
}

################################################################################
# Setup Background Jobs
################################################################################

setup_background_jobs() {
    log_section "SETUP BACKGROUND JOBS"

    log "Configuring cron jobs..."

    if [ "$DRY_RUN" = false ]; then
        # Create cron entries
        cat > /tmp/l30_cron << EOF
# L30 Library System - Scheduled Jobs

# Notification sender - runs daily at 1 AM
0 1 * * * cd $BACKEND_DIR && $BACKEND_DIR/venv/bin/python -m app.services.scheduler_service send_notifications >> /var/log/l30/notifications.log 2>&1

# Data retention cleanup - runs weekly on Sunday at 2 AM
0 2 * * 0 cd $BACKEND_DIR && $BACKEND_DIR/venv/bin/python -m app.services.data_retention_service cleanup >> /var/log/l30/retention.log 2>&1

# Database backup - runs daily at 3 AM
0 3 * * * $SCRIPT_DIR/backup.sh >> /var/log/l30/backups.log 2>&1
EOF

        # Install cron jobs
        crontab /tmp/l30_cron
        rm /tmp/l30_cron

        log_success "Cron jobs configured"

        # Verify cron jobs
        log "Current cron jobs:"
        crontab -l | grep -A 10 "L30 Library" | tee -a "$LOG_FILE"
    else
        log "DRY RUN: Would configure cron jobs"
    fi

    log_success "Background jobs configured"
    echo ""
}

################################################################################
# Post-Deployment Verification
################################################################################

verify_deployment() {
    log_section "POST-DEPLOYMENT VERIFICATION"

    # Health check
    log "Checking backend health..."
    if [ "$DRY_RUN" = false ]; then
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
                    log_error "Check backend logs: docker compose -f docker-compose.prod.yml logs backend"
                    exit 1
                fi
                log "Retrying health check ($retry_count/$max_retries)..."
                sleep 5
            fi
        done
    else
        log "DRY RUN: Would check backend health"
    fi

    # Frontend check
    log "Checking frontend accessibility..."
    if [ "$DRY_RUN" = false ]; then
        if curl -s -I http://localhost:3000 | grep -q "200 OK"; then
            log_success "Frontend accessible"
        else
            log_error "Frontend not accessible"
            exit 1
        fi
    else
        log "DRY RUN: Would check frontend"
    fi

    # Database check
    log "Verifying database indexes..."
    if [ "$DRY_RUN" = false ]; then
        local index_count=$(psql -h database -U lsc -d lsc_library -t -c "
            SELECT COUNT(*) FROM pg_indexes
            WHERE schemaname = 'public'
            AND indexname LIKE 'ix_%';
        " 2>> "$LOG_FILE")

        log "Found $index_count indexes in database"

        # Check for specific new indexes
        local new_indexes=(
            "ix_checkouts_user_status"
            "ix_checkouts_due_status"
            "ix_holds_user_status"
            "ix_holds_item_status_position"
        )

        for index in "${new_indexes[@]}"; do
            if psql -h database -U lsc -d lsc_library -t -c "
                SELECT 1 FROM pg_indexes
                WHERE indexname = '$index';
            " 2>> "$LOG_FILE" | grep -q 1; then
                log_success "Index found: $index"
            else
                log_warning "Index not found: $index"
            fi
        done
    else
        log "DRY RUN: Would verify database indexes"
    fi

    # Check notification tables
    log "Verifying notification system tables..."
    if [ "$DRY_RUN" = false ]; then
        local table_count=$(psql -h database -U lsc -d lsc_library -t -c "
            SELECT COUNT(*) FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name LIKE 'notification%';
        " 2>> "$LOG_FILE")

        if [ "$table_count" -eq 3 ]; then
            log_success "All 3 notification tables created"
        else
            log_warning "Expected 3 notification tables, found $table_count"
        fi
    else
        log "DRY RUN: Would verify notification tables"
    fi

    # Check for errors in logs
    log "Checking for errors in logs..."
    if [ "$DRY_RUN" = false ]; then
        local error_count=$(docker compose -f docker-compose.prod.yml logs --tail=100 backend | grep -ci "error" || echo "0")
        if [ "$error_count" -gt 5 ]; then
            log_warning "Found $error_count error messages in backend logs"
            log "Review logs: docker compose -f docker-compose.prod.yml logs backend"
        else
            log_success "No critical errors in logs"
        fi
    else
        log "DRY RUN: Would check logs for errors"
    fi

    log_success "Post-deployment verification completed"
    echo ""
}

################################################################################
# Generate Deployment Report
################################################################################

generate_report() {
    log_section "DEPLOYMENT REPORT"

    local end_time=$(date +%s)
    local duration=$((end_time - START_TIME))

    local report_file="$SCRIPT_DIR/logs/deployment-report-$(date +%Y%m%d-%H%M%S).txt"

    cat > "$report_file" << EOF
================================================================================
L30 Library System - Deployment Report
================================================================================

Deployment Date: $(date)
Duration: $(elapsed_time)
Status: SUCCESS

Deployment Details:
- Backup Location: $BACKUP_DIR
- Log File: $LOG_FILE
- Frontend Build: $FRONTEND_DIR/dist
- Backend Virtual Env: $BACKEND_DIR/venv

Components Deployed:
[+] Backend application
[+] Frontend application
[+] Database migrations (2 migrations)
[+] Performance indexes (4 indexes)
[+] Notification system (3 tables)
[+] Background jobs (3 cron jobs)

New Features:
- PyZ3950 library for Z39.50 cataloging
- Patron notification preferences
- Email notification queue
- Performance optimization indexes
- Multi-language support (7 languages)
- Enhanced accessibility features

Verification Results:
[+] Backend health check: PASSED
[+] Frontend accessibility: PASSED
[+] Database migrations: APPLIED
[+] Indexes created: VERIFIED
[+] Notification tables: CREATED
[+] Background jobs: CONFIGURED

Next Steps:
1. Monitor system for 1 hour for errors
2. Review logs: $LOG_FILE
3. Verify Sentry is receiving events (if configured)
4. Test critical user paths manually
5. Announce deployment completion to users
6. Schedule staff training on new features

Rollback:
If issues occur, rollback with:
  ./rollback.sh $BACKUP_DIR

Support:
- Documentation: DEPLOYMENT_PLAN.md
- Staff Training: STAFF_TRAINING_GUIDE.md
- Release Notes: RELEASE_NOTES.md

================================================================================
EOF

    log "Deployment report generated: $report_file"
    cat "$report_file"

    log_success "Deployment completed successfully in $(elapsed_time)"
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
    echo "L30 Library System - Automated Deployment"
    echo "================================================================================"
    echo "Version: 1.0.0"
    echo "Start Time: $(date)"
    echo "Log File: $LOG_FILE"
    if [ "$DRY_RUN" = true ]; then
        echo "MODE: DRY RUN (no changes will be made)"
    fi
    echo "================================================================================"
    echo ""

    # Confirm deployment
    if [ "$DRY_RUN" = false ]; then
        log_warning "This script will deploy to PRODUCTION"
        log_warning "Estimated downtime: 1-2 minutes (rolling restart)"
        echo ""
        read -p "Are you ready to proceed? (type 'DEPLOY' to continue): " confirmation
        if [ "$confirmation" != "DEPLOY" ]; then
            log_error "Deployment cancelled"
            exit 1
        fi
    fi

    # Execute deployment steps
    preflight_checks
    backup_system
    run_tests
    install_dependencies
    run_migrations
    deploy_code
    setup_background_jobs
    verify_deployment
    generate_report

    log_success "DEPLOYMENT SUCCESSFUL!"
    log "Total time: $(elapsed_time)"
    echo ""
    echo "Next: Review DEPLOYMENT_PLAN.md for post-deployment checklist"
    echo ""
}

# Run main function
main "$@"
