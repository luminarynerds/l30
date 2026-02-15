#!/bin/bash
# ==============================================================================
# Alembic Migration Rollback Script
# ==============================================================================
# This script safely rolls back Alembic migrations with comprehensive error
# handling and verification.
#
# Usage:
#   ./rollback.sh [options]
#
# Options:
#   --steps N          Rollback N migrations (default: 1)
#   --target REVISION  Rollback to specific revision
#   --dry-run          Show what would be rolled back without applying
#   --force            Skip confirmation prompts
#
# Exit Codes:
#   0 - Success
#   1 - Rollback failed
#   2 - Verification failed
#   3 - Database connection failed
# ==============================================================================

set -euo pipefail

# ==============================================================================
# Configuration
# ==============================================================================
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
BACKEND_DIR="${PROJECT_ROOT}/backend"
LOG_DIR="${PROJECT_ROOT}/logs/migrations"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="${LOG_DIR}/rollback_${TIMESTAMP}.log"

# Rollback settings
STEPS=1
TARGET_REVISION=""
DRY_RUN=false
FORCE=false

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# ==============================================================================
# Helper Functions
# ==============================================================================

log_info() {
    echo -e "${BLUE}[INFO]${NC} $@" | tee -a "${LOG_FILE}"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $@" | tee -a "${LOG_FILE}"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $@" | tee -a "${LOG_FILE}"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $@" | tee -a "${LOG_FILE}"
}

get_current_revision() {
    cd "${BACKEND_DIR}"
    local current=$(alembic current 2>&1 | grep -oP '(?<=Rev: )[a-f0-9_]+' || echo "none")
    echo "$current"
}

calculate_target_revision() {
    if [[ -n "$TARGET_REVISION" ]]; then
        echo "$TARGET_REVISION"
        return
    fi

    cd "${BACKEND_DIR}"
    local current=$(get_current_revision)

    if [[ "$current" == "none" ]]; then
        log_error "No current revision found"
        exit 1
    fi

    # Calculate target by going back N steps
    local target=$(alembic history | grep "$current" -A $STEPS | tail -n 1 | grep -oP '^[a-f0-9_]+' || echo "")

    if [[ -z "$target" ]]; then
        log_error "Could not calculate target revision for ${STEPS} steps back"
        exit 1
    fi

    echo "$target"
}

show_rollback_plan() {
    log_info "Rollback Plan:"
    echo "=================================================================================" | tee -a "${LOG_FILE}"

    cd "${BACKEND_DIR}"

    local current_rev=$(get_current_revision)
    local target_rev=$(calculate_target_revision)

    log_info "Current Revision: ${current_rev}"
    log_info "Target Revision: ${target_rev}"

    echo "" | tee -a "${LOG_FILE}"
    log_warning "The following migrations will be ROLLED BACK:"
    alembic history -r ${target_rev}:${current_rev} 2>&1 | tee -a "${LOG_FILE}"
    echo "=================================================================================" | tee -a "${LOG_FILE}"
}

create_emergency_backup() {
    log_warning "Creating emergency backup before rollback..."

    local backup_script="${SCRIPT_DIR}/backup-migration.sh"
    if [[ ! -f "$backup_script" ]]; then
        log_error "Backup script not found. Rollback aborted for safety."
        exit 1
    fi

    if bash "${backup_script}" "rollback_${TIMESTAMP}"; then
        log_success "Emergency backup created"
        return 0
    else
        log_error "Emergency backup failed. Rollback aborted for safety."
        exit 1
    fi
}

run_rollback() {
    local target=$(calculate_target_revision)

    log_warning "Starting rollback to revision: ${target}"

    cd "${BACKEND_DIR}"

    if [[ "$DRY_RUN" == "true" ]]; then
        log_info "DRY RUN - SQL that would be executed:"
        alembic downgrade ${target} --sql 2>&1 | tee -a "${LOG_FILE}"
        log_success "Dry run completed"
        return 0
    else
        log_warning "Executing rollback..."
        if alembic downgrade ${target} 2>&1 | tee -a "${LOG_FILE}"; then
            log_success "Rollback completed successfully"
            return 0
        else
            log_error "Rollback failed"
            return 1
        fi
    fi
}

verify_rollback() {
    log_info "Verifying database state after rollback..."

    cd "${BACKEND_DIR}"

    local current_rev=$(get_current_revision)
    local expected_rev=$(calculate_target_revision)

    if [[ "$current_rev" == "$expected_rev" ]]; then
        log_success "Database is at expected revision: ${current_rev}"
        return 0
    else
        log_error "Unexpected revision. Expected: ${expected_rev}, Got: ${current_rev}"
        return 2
    fi
}

# ==============================================================================
# Parse Command Line Arguments
# ==============================================================================

parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --steps)
                STEPS="$2"
                shift 2
                ;;
            --target)
                TARGET_REVISION="$2"
                shift 2
                ;;
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --force)
                FORCE=true
                shift
                ;;
            -h|--help)
                cat << EOF
Alembic Migration Rollback Script

Usage: $0 [options]

Options:
    --steps N             Rollback N migrations (default: 1)
    --target REVISION     Rollback to specific revision
    --dry-run            Show what would be rolled back without applying
    --force              Skip confirmation prompts
    -h, --help           Show this help message

Examples:
    $0                           # Rollback last migration
    $0 --steps 3                 # Rollback last 3 migrations
    $0 --target 003              # Rollback to revision 003
    $0 --dry-run --steps 2       # Preview rollback of last 2 migrations

WARNING: Rollbacks can result in data loss. Always backup before rolling back.

Exit Codes:
    0 - Success
    1 - Rollback failed
    2 - Verification failed
    3 - Database connection failed
EOF
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
}

# ==============================================================================
# Main Execution
# ==============================================================================

main() {
    mkdir -p "${LOG_DIR}"

    echo "=================================================================================" | tee "${LOG_FILE}"
    echo "  Alembic Migration Rollback" | tee -a "${LOG_FILE}"
    echo "  Started: $(date)" | tee -a "${LOG_FILE}"
    echo "=================================================================================" | tee -a "${LOG_FILE}"
    echo "" | tee -a "${LOG_FILE}"

    parse_args "$@"

    # Show rollback plan
    show_rollback_plan

    # Confirm if not dry-run and not forced
    if [[ "$DRY_RUN" == "false" && "$FORCE" == "false" ]]; then
        echo "" | tee -a "${LOG_FILE}"
        log_warning "This operation will ROLLBACK migrations and may result in DATA LOSS."
        read -p "Are you absolutely sure you want to proceed? (type 'YES' to confirm): " -r
        echo "" | tee -a "${LOG_FILE}"
        if [[ "$REPLY" != "YES" ]]; then
            log_info "Rollback cancelled by user"
            exit 0
        fi
    fi

    # Create emergency backup
    if [[ "$DRY_RUN" == "false" ]]; then
        create_emergency_backup
    fi

    # Execute rollback
    if ! run_rollback; then
        log_error "Rollback failed - check logs at ${LOG_FILE}"
        exit 1
    fi

    # Verify rollback
    if [[ "$DRY_RUN" == "false" ]]; then
        if ! verify_rollback; then
            log_error "Rollback verification failed - check logs at ${LOG_FILE}"
            exit 2
        fi
    fi

    echo "" | tee -a "${LOG_FILE}"
    echo "=================================================================================" | tee -a "${LOG_FILE}"
    log_success "Rollback completed successfully"
    log_info "Current revision: $(get_current_revision)"
    log_info "Log file: ${LOG_FILE}"
    echo "=================================================================================" | tee -a "${LOG_FILE}"

    exit 0
}

main "$@"
