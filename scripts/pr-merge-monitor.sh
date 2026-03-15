#!/bin/bash
# PR Merge Monitoring Script
# Monitors health, logs, and git state during PR merge workflow

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="${SCRIPT_DIR}/../pr-merge-monitor-$(date +%Y%m%d_%H%M%S).log"
HEALTH_LOG="${SCRIPT_DIR}/../pr-merge-health-$(date +%Y%m%d_%H%M%S).log"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $*" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR:${NC} $*" | tee -a "$LOG_FILE"
}

log_warning() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING:${NC} $*" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] SUCCESS:${NC} $*" | tee -a "$LOG_FILE"
}

# Check Docker container health
check_docker_health() {
    local stage="$1"
    log "========================================="
    log "Docker Health Check - $stage"
    log "========================================="

    # Check all containers
    docker ps --filter name=lsc --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | tee -a "$HEALTH_LOG"

    # Check individual container health
    for container in lsc-backend lsc-frontend lsc-nginx lsc-database lsc-redis; do
        if docker ps --filter name="$container" --filter health=healthy | grep -q "$container"; then
            log_success "$container: HEALTHY"
        elif docker ps --filter name="$container" --filter health=starting | grep -q "$container"; then
            log_warning "$container: STARTING"
        else
            health_status=$(docker inspect --format='{{.State.Health.Status}}' "$container" 2>/dev/null || echo "unknown")
            log_error "$container: $health_status"
        fi
    done

    echo "" >> "$HEALTH_LOG"
}

# Test health endpoint
test_health_endpoint() {
    local stage="$1"
    log "Testing health endpoint - $stage"

    if health_response=$(docker exec lsc-backend curl -s http://localhost:8000/api/v1/health 2>&1); then
        echo "$health_response" | tee -a "$HEALTH_LOG"
        if echo "$health_response" | grep -q '"status":"ok"'; then
            log_success "Health endpoint: OK"
            return 0
        else
            log_error "Health endpoint returned non-OK status"
            return 1
        fi
    else
        log_error "Health endpoint unreachable"
        return 1
    fi
}

# Check backend logs for errors
check_backend_logs() {
    local stage="$1"
    local lines="${2:-100}"

    log "Checking backend logs - $stage (last $lines lines)"

    # Check for mapper errors
    if docker logs lsc-backend --tail "$lines" 2>&1 | grep -i "mapper.*failed"; then
        log_error "SQLAlchemy mapper errors detected!"
    fi

    # Check for schema errors
    if docker logs lsc-backend --tail "$lines" 2>&1 | grep -i "schema.*error"; then
        log_error "Database schema errors detected!"
    fi

    # Check for migration errors
    if docker logs lsc-backend --tail "$lines" 2>&1 | grep -i "alembic.*error\|migration.*failed"; then
        log_error "Alembic migration errors detected!"
    fi

    # Count recent errors
    error_count=$(docker logs lsc-backend --tail "$lines" 2>&1 | grep -c "ERROR" || true)
    warning_count=$(docker logs lsc-backend --tail "$lines" 2>&1 | grep -c "WARNING" || true)

    log "Error count: $error_count, Warning count: $warning_count"

    # Save detailed logs
    docker logs lsc-backend --tail "$lines" 2>&1 > "${SCRIPT_DIR}/../backend-logs-${stage}-$(date +%Y%m%d_%H%M%S).log"
}

# Verify git history
verify_git_history() {
    local stage="$1"

    log "========================================="
    log "Git History Verification - $stage"
    log "========================================="

    # Current branch and status
    log "Current branch: $(git branch --show-current)"
    log "Git status:"
    git status --short | tee -a "$LOG_FILE"

    # Recent commits
    log "Recent commits (last 30):"
    git log --oneline -30 | tee -a "$LOG_FILE"

    # Check for squash commits from PRs
    log "Checking for PR squash commits..."
    git log --oneline -30 | grep -E "\(#[0-9]+\)" | tee -a "$LOG_FILE" || log_warning "No PR merge commits found yet"

    # Count commits
    total_commits=$(git rev-list --count HEAD)
    log "Total commits in history: $total_commits"
}

# Verify database migrations
verify_migrations() {
    local stage="$1"

    log "========================================="
    log "Database Migration Verification - $stage"
    log "========================================="

    # Check for migration files
    migration_count=$(find /opt/l30/backend/alembic/versions -name "*.py" -type f | wc -l)
    log "Migration files found: $migration_count"

    # Show recent migrations
    log "Recent migrations:"
    ls -lt /opt/l30/backend/alembic/versions/*.py | head -10 | tee -a "$LOG_FILE"
}

# Check for specific model files
verify_model_files() {
    local stage="$1"

    log "========================================="
    log "Model Files Verification - $stage"
    log "========================================="

    # Critical model files
    for model in lifecycle.py weeding.py checkout.py user.py item_copy.py; do
        file_path="/opt/l30/backend/app/models/$model"
        if [ -f "$file_path" ]; then
            log_success "$model exists (size: $(stat -f%z "$file_path" 2>/dev/null || stat -c%s "$file_path") bytes)"
        else
            log_error "$model NOT FOUND"
        fi
    done
}

# Full verification suite
full_verification() {
    local stage="$1"

    log ""
    log "========================================="
    log "FULL VERIFICATION SUITE - $stage"
    log "========================================="
    log "Start time: $(date)"
    log ""

    check_docker_health "$stage"
    test_health_endpoint "$stage"
    check_backend_logs "$stage" 100
    verify_git_history "$stage"
    verify_migrations "$stage"
    verify_model_files "$stage"

    log ""
    log "========================================="
    log "VERIFICATION COMPLETE - $stage"
    log "========================================="
    log "End time: $(date)"
    log ""
}

# Watch mode - continuous monitoring
watch_mode() {
    log "Starting continuous monitoring (Ctrl+C to stop)..."

    while true; do
        clear
        full_verification "WATCH-$(date +%H:%M:%S)"
        sleep 30
    done
}

# Main execution
main() {
    local mode="${1:-once}"
    local stage="${2:-INITIAL}"

    case "$mode" in
        watch)
            watch_mode
            ;;
        once)
            full_verification "$stage"
            ;;
        health)
            check_docker_health "$stage"
            test_health_endpoint "$stage"
            ;;
        logs)
            check_backend_logs "$stage" 200
            ;;
        git)
            verify_git_history "$stage"
            ;;
        *)
            echo "Usage: $0 {once|watch|health|logs|git} [stage_name]"
            exit 1
            ;;
    esac
}

main "$@"
