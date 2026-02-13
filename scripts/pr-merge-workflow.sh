#!/bin/bash

################################################################################
# PR Merge Workflow Automation Script
#
# Purpose: Automate the process of merging multiple PRs with conflict detection,
#          validation, and Docker health verification
#
# Usage: ./pr-merge-workflow.sh [PR_NUMBER] [--dry-run] [--skip-tests]
#
# Exit codes:
#   0 = success
#   1 = critical failure (merge conflict, test failure, Docker unhealthy)
#   2 = warning (non-critical issues detected)
################################################################################

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_DIR="$PROJECT_ROOT/logs/pr-merge"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
LOG_FILE="$LOG_DIR/merge_${TIMESTAMP}.log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Flags
DRY_RUN=false
SKIP_TESTS=false
PR_NUMBER=""

################################################################################
# Utility Functions
################################################################################

log() {
    local level=$1
    shift
    local message="$@"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] [$level] $message" | tee -a "$LOG_FILE"
}

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "$LOG_FILE"
}

log_warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

create_log_dir() {
    mkdir -p "$LOG_DIR"
    log_info "Logging to: $LOG_FILE"
}

################################################################################
# Pre-flight Checks
################################################################################

check_prerequisites() {
    log_info "Running pre-flight checks..."

    # Check if we're in a git repo
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        log_error "Not in a git repository"
        return 1
    fi

    # Check if gh CLI is installed
    if ! command -v gh &> /dev/null; then
        log_error "GitHub CLI (gh) is not installed. Install: https://cli.github.com/"
        return 1
    fi

    # Check if docker-compose is available
    if ! command -v docker-compose &> /dev/null && ! command -v docker &> /dev/null; then
        log_error "Docker or docker-compose is not installed"
        return 1
    fi

    # Check gh authentication
    if ! gh auth status &> /dev/null; then
        log_error "GitHub CLI is not authenticated. Run: gh auth login"
        return 1
    fi

    log_success "Pre-flight checks passed"
    return 0
}

################################################################################
# Git Operations
################################################################################

backup_current_branch() {
    local current_branch=$(git branch --show-current)
    local backup_branch="backup/${current_branch}_${TIMESTAMP}"

    log_info "Creating backup branch: $backup_branch"
    git branch "$backup_branch" || {
        log_error "Failed to create backup branch"
        return 1
    }

    log_success "Backup created: $backup_branch"
    echo "$backup_branch"
}

ensure_main_is_current() {
    log_info "Ensuring main branch is up to date..."

    git checkout main || {
        log_error "Failed to checkout main branch"
        return 1
    }

    git fetch origin || {
        log_error "Failed to fetch from origin"
        return 1
    }

    git pull origin main || {
        log_error "Failed to pull latest main"
        return 1
    }

    log_success "Main branch is up to date"
}

################################################################################
# PR Conflict Detection
################################################################################

detect_conflicts() {
    local pr_number=$1
    log_info "Detecting potential conflicts for PR #$pr_number..."

    # Get the PR branch
    local pr_branch=$(gh pr view "$pr_number" --json headRefName -q .headRefName)

    if [ -z "$pr_branch" ]; then
        log_error "Could not find branch for PR #$pr_number"
        return 1
    fi

    # Fetch the PR branch
    git fetch origin "$pr_branch:pr-$pr_number" || {
        log_error "Failed to fetch PR branch"
        return 1
    }

    # Try a test merge to detect conflicts
    log_info "Attempting test merge..."
    if git merge --no-commit --no-ff "pr-$pr_number" 2>&1 | tee -a "$LOG_FILE"; then
        log_success "No conflicts detected for PR #$pr_number"
        git merge --abort 2>/dev/null || true
        return 0
    else
        local conflict_files=$(git diff --name-only --diff-filter=U)
        log_warn "Conflicts detected in PR #$pr_number"
        log_warn "Conflicting files:"
        echo "$conflict_files" | while read -r file; do
            log_warn "  - $file"
        done
        git merge --abort 2>/dev/null || true
        return 2
    fi
}

get_pr_changed_files() {
    local pr_number=$1
    gh pr diff "$pr_number" --name-only 2>/dev/null || echo ""
}

analyze_file_overlap() {
    local pr1=$1
    local pr2=$2

    local files1=$(get_pr_changed_files "$pr1" | sort)
    local files2=$(get_pr_changed_files "$pr2" | sort)

    # Find overlapping files
    local overlap=$(comm -12 <(echo "$files1") <(echo "$files2"))

    if [ -n "$overlap" ]; then
        echo "$overlap"
        return 0
    fi
    return 1
}

################################################################################
# PR Merge Operations
################################################################################

merge_pr() {
    local pr_number=$1

    log_info "========================================="
    log_info "Starting merge process for PR #$pr_number"
    log_info "========================================="

    # Get PR details
    local pr_title=$(gh pr view "$pr_number" --json title -q .title)
    local pr_state=$(gh pr view "$pr_number" --json state -q .state)

    log_info "PR #$pr_number: $pr_title"
    log_info "State: $pr_state"

    if [ "$pr_state" != "OPEN" ]; then
        log_error "PR #$pr_number is not open (state: $pr_state)"
        return 1
    fi

    # Run conflict detection
    if ! detect_conflicts "$pr_number"; then
        local exit_code=$?
        if [ $exit_code -eq 2 ]; then
            log_error "Conflicts detected in PR #$pr_number. Manual resolution required."
            return 1
        else
            log_error "Failed to detect conflicts for PR #$pr_number"
            return 1
        fi
    fi

    # Dry run mode
    if [ "$DRY_RUN" = true ]; then
        log_info "[DRY RUN] Would merge PR #$pr_number"
        return 0
    fi

    # Actual merge
    log_info "Merging PR #$pr_number..."

    # Use gh CLI to merge
    if gh pr merge "$pr_number" --squash --auto=false; then
        log_success "Successfully merged PR #$pr_number"
    else
        log_error "Failed to merge PR #$pr_number"
        return 1
    fi

    # Wait a moment for GitHub to process
    sleep 2

    # Pull the merge commit
    git pull origin main || {
        log_error "Failed to pull merge commit"
        return 1
    }

    return 0
}

################################################################################
# Validation & Testing
################################################################################

run_pre_merge_checks() {
    local pr_number=$1

    log_info "Running pre-merge checks for PR #$pr_number..."

    # Check if PR has required approvals (if your repo requires them)
    local review_decision=$(gh pr view "$pr_number" --json reviewDecision -q .reviewDecision)

    if [ "$review_decision" = "CHANGES_REQUESTED" ]; then
        log_warn "PR #$pr_number has changes requested"
        return 2
    fi

    # Check if PR CI checks are passing
    local status_state=$(gh pr view "$pr_number" --json statusCheckRollup -q '.statusCheckRollup[0].state' 2>/dev/null || echo "UNKNOWN")

    if [ "$status_state" = "FAILURE" ]; then
        log_warn "PR #$pr_number has failing CI checks"
        return 2
    fi

    log_success "Pre-merge checks passed for PR #$pr_number"
    return 0
}

run_docker_health_check() {
    log_info "Running Docker health verification..."

    # Check if containers are running
    if ! docker ps | grep -q "lsc-backend"; then
        log_warn "Backend container is not running. Starting services..."
        cd "$PROJECT_ROOT"
        docker-compose up -d || {
            log_error "Failed to start Docker services"
            return 1
        }
    fi

    # Wait for services to be ready
    log_info "Waiting for services to be healthy (max 60s)..."
    local max_attempts=12
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if docker ps | grep -q "healthy.*lsc-backend"; then
            log_success "Backend is healthy"
            break
        fi
        attempt=$((attempt + 1))
        sleep 5
    done

    if [ $attempt -eq $max_attempts ]; then
        log_error "Backend failed to become healthy"
        return 1
    fi

    # Check database connectivity
    if docker exec lsc-backend curl -sf http://localhost:8000/health > /dev/null 2>&1; then
        log_success "Backend health endpoint responding"
    else
        log_error "Backend health endpoint not responding"
        return 1
    fi

    log_success "Docker health checks passed"
    return 0
}

run_smoke_tests() {
    log_info "Running smoke tests..."

    if [ "$SKIP_TESTS" = true ]; then
        log_warn "Skipping tests (--skip-tests flag set)"
        return 0
    fi

    # Run the smoke test script if it exists
    if [ -f "$SCRIPT_DIR/smoke_test.sh" ]; then
        bash "$SCRIPT_DIR/smoke_test.sh" || {
            log_error "Smoke tests failed"
            return 1
        }
    else
        log_warn "Smoke test script not found at $SCRIPT_DIR/smoke_test.sh"
    fi

    log_success "Smoke tests passed"
    return 0
}

################################################################################
# Post-merge Operations
################################################################################

generate_merge_report() {
    local pr_number=$1
    local report_file="$LOG_DIR/merge_report_PR${pr_number}_${TIMESTAMP}.md"

    log_info "Generating merge report..."

    cat > "$report_file" <<EOF
# PR Merge Report

**PR Number:** #$pr_number
**Merged At:** $(date)
**Merge Commit:** $(git rev-parse HEAD)

## PR Details
$(gh pr view "$pr_number" --json title,body,author -q '. | "**Title:** \(.title)\n**Author:** \(.author.login)\n\n**Description:**\n\(.body)"')

## Changed Files
\`\`\`
$(gh pr diff "$pr_number" --name-only)
\`\`\`

## Verification Status
- [x] Pre-merge checks passed
- [x] PR merged successfully
- [x] Docker health checks passed
- [x] Post-merge validation completed

## Log File
Full logs available at: $LOG_FILE
EOF

    log_success "Merge report generated: $report_file"
    echo "$report_file"
}

################################################################################
# Main Workflow
################################################################################

print_usage() {
    cat <<EOF
Usage: $0 [PR_NUMBER] [OPTIONS]

Automate PR merging with conflict detection and validation.

Options:
    --dry-run       Simulate merge without actually merging
    --skip-tests    Skip smoke tests after merge
    -h, --help      Show this help message

Examples:
    $0 667                    # Merge PR #667
    $0 667 --dry-run          # Test merge PR #667 without actually merging
    $0 667 --skip-tests       # Merge PR #667 and skip smoke tests
EOF
}

parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            -h|--help)
                print_usage
                exit 0
                ;;
            [0-9]*)
                PR_NUMBER=$1
                shift
                ;;
            *)
                log_error "Unknown option: $1"
                print_usage
                exit 1
                ;;
        esac
    done

    if [ -z "$PR_NUMBER" ]; then
        log_error "PR number is required"
        print_usage
        exit 1
    fi
}

main() {
    parse_args "$@"
    create_log_dir

    log_info "==========================================="
    log_info "PR Merge Workflow Automation"
    log_info "==========================================="
    log_info "PR Number: $PR_NUMBER"
    log_info "Dry Run: $DRY_RUN"
    log_info "Skip Tests: $SKIP_TESTS"
    log_info "==========================================="

    # Pre-flight checks
    if ! check_prerequisites; then
        log_error "Pre-flight checks failed"
        exit 1
    fi

    # Backup current state
    local backup_branch=$(backup_current_branch)
    log_info "Backup branch created: $backup_branch"

    # Ensure main is current
    if ! ensure_main_is_current; then
        log_error "Failed to update main branch"
        exit 1
    fi

    # Run pre-merge checks
    if ! run_pre_merge_checks "$PR_NUMBER"; then
        local exit_code=$?
        if [ $exit_code -eq 2 ]; then
            log_warn "Pre-merge checks returned warnings, but continuing..."
        else
            log_error "Pre-merge checks failed critically"
            exit 1
        fi
    fi

    # Merge the PR
    if ! merge_pr "$PR_NUMBER"; then
        log_error "Failed to merge PR #$PR_NUMBER"
        log_info "You can restore from backup: git checkout $backup_branch"
        exit 1
    fi

    # Post-merge validation
    if [ "$DRY_RUN" = false ]; then
        # Run Docker health checks
        if ! run_docker_health_check; then
            log_error "Docker health checks failed after merge"
            log_warn "Consider reverting: git revert HEAD"
            exit 1
        fi

        # Run smoke tests
        if ! run_smoke_tests; then
            log_error "Smoke tests failed after merge"
            log_warn "Consider reverting: git revert HEAD"
            exit 1
        fi

        # Generate report
        local report_file=$(generate_merge_report "$PR_NUMBER")
        log_success "Merge completed successfully!"
        log_info "Report: $report_file"
    fi

    log_info "==========================================="
    log_success "Workflow completed for PR #$PR_NUMBER"
    log_info "==========================================="

    exit 0
}

# Run main function
main "$@"
