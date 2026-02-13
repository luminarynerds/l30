#!/bin/bash

################################################################################
# Batch PR Merge Script
#
# Purpose: Merge all 5 PRs in optimal sequence with validation
#
# Usage: ./merge-all-prs.sh [--dry-run] [--skip-tests]
#
# This script orchestrates the complete merge workflow for PRs:
#   657, 666, 667, 665, 655 (in that order)
################################################################################

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_DIR="$PROJECT_ROOT/logs/pr-merge"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BATCH_LOG="$LOG_DIR/batch_merge_${TIMESTAMP}.log"

# PR sequence (optimized to minimize conflicts)
PR_SEQUENCE=(657 666 667 665 655)

# Flags
DRY_RUN=false
SKIP_TESTS=false
PAUSE_BETWEEN_MERGES=5

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

################################################################################
# Utility Functions
################################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$BATCH_LOG"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "$BATCH_LOG"
}

log_warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$BATCH_LOG"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$BATCH_LOG"
}

log_section() {
    echo "" | tee -a "$BATCH_LOG"
    echo -e "${CYAN}========================================${NC}" | tee -a "$BATCH_LOG"
    echo -e "${CYAN}$1${NC}" | tee -a "$BATCH_LOG"
    echo -e "${CYAN}========================================${NC}" | tee -a "$BATCH_LOG"
}

################################################################################
# Pre-flight Checks
################################################################################

run_preflight_checks() {
    log_section "Pre-Flight Checks"

    # Create log directory
    mkdir -p "$LOG_DIR"

    # Check if scripts exist
    if [ ! -f "$SCRIPT_DIR/pr-merge-workflow.sh" ]; then
        log_error "pr-merge-workflow.sh not found"
        return 1
    fi

    if [ ! -f "$SCRIPT_DIR/docker-health-check.sh" ]; then
        log_error "docker-health-check.sh not found"
        return 1
    fi

    # Check git status
    if ! git diff-index --quiet HEAD -- 2>/dev/null; then
        log_warn "Working directory has uncommitted changes"
        echo "Uncommitted changes detected. Continue? (y/N)"
        read -r response
        if [[ ! "$response" =~ ^[Yy]$ ]]; then
            log_error "Aborted by user"
            return 1
        fi
    fi

    # Verify we're on main
    local current_branch=$(git branch --show-current)
    if [ "$current_branch" != "main" ]; then
        log_error "Not on main branch (currently on: $current_branch)"
        return 1
    fi

    # Check all PRs exist and are open
    for pr in "${PR_SEQUENCE[@]}"; do
        local state=$(gh pr view "$pr" --json state -q .state 2>/dev/null || echo "NOT_FOUND")
        if [ "$state" = "NOT_FOUND" ]; then
            log_error "PR #$pr not found"
            return 1
        elif [ "$state" != "OPEN" ]; then
            log_warn "PR #$pr is not OPEN (state: $state)"
        fi
    done

    log_success "Pre-flight checks passed"
    return 0
}

################################################################################
# Conflict Analysis
################################################################################

analyze_conflicts() {
    log_section "Conflict Analysis"

    if [ -f "$SCRIPT_DIR/pr-conflict-analyzer.sh" ]; then
        bash "$SCRIPT_DIR/pr-conflict-analyzer.sh" "${PR_SEQUENCE[@]}" | tee -a "$BATCH_LOG"
    else
        log_warn "pr-conflict-analyzer.sh not found, skipping analysis"
    fi
}

################################################################################
# Merge Operations
################################################################################

merge_single_pr() {
    local pr=$1
    local pr_title=$(gh pr view "$pr" --json title -q .title)

    log_section "Merging PR #$pr"
    log_info "Title: $pr_title"

    # Build merge command
    local merge_cmd="$SCRIPT_DIR/pr-merge-workflow.sh $pr"

    if [ "$DRY_RUN" = true ]; then
        merge_cmd="$merge_cmd --dry-run"
    fi

    if [ "$SKIP_TESTS" = true ]; then
        merge_cmd="$merge_cmd --skip-tests"
    fi

    # Execute merge
    if bash $merge_cmd; then
        log_success "PR #$pr merged successfully"
        return 0
    else
        log_error "Failed to merge PR #$pr"
        return 1
    fi
}

verify_health() {
    log_info "Running health checks..."

    if bash "$SCRIPT_DIR/docker-health-check.sh"; then
        log_success "Health checks passed"
        return 0
    else
        log_error "Health checks failed"
        return 1
    fi
}

merge_all_prs() {
    log_section "Starting Batch PR Merge"
    log_info "Merge sequence: ${PR_SEQUENCE[*]}"
    log_info "Total PRs: ${#PR_SEQUENCE[@]}"

    local merged_count=0
    local failed_count=0
    local failed_prs=()

    for pr in "${PR_SEQUENCE[@]}"; do
        # Merge the PR
        if merge_single_pr "$pr"; then
            ((merged_count++))

            # Skip health checks in dry-run mode
            if [ "$DRY_RUN" = false ]; then
                # Verify health after merge
                if ! verify_health; then
                    log_error "Health checks failed after merging PR #$pr"
                    log_warn "Consider reverting: git revert -m 1 HEAD"
                    ((failed_count++))
                    failed_prs+=("$pr")
                    break
                fi

                # Pause between merges
                if [ $merged_count -lt ${#PR_SEQUENCE[@]} ]; then
                    log_info "Pausing ${PAUSE_BETWEEN_MERGES}s before next merge..."
                    sleep "$PAUSE_BETWEEN_MERGES"
                fi
            fi
        else
            log_error "Failed to merge PR #$pr"
            ((failed_count++))
            failed_prs+=("$pr")

            # Special handling for PR #655 (expected conflicts)
            if [ "$pr" = "655" ]; then
                log_warn "PR #655 has known conflicts with staff_fines.py"
                log_info "Manual resolution required. See: docs/operations/PR_MERGE_WORKFLOW_GUIDE.md"
            fi

            # Ask user if they want to continue
            echo ""
            echo "PR #$pr failed. Continue with remaining PRs? (y/N)"
            read -r response
            if [[ ! "$response" =~ ^[Yy]$ ]]; then
                log_info "Batch merge aborted by user"
                break
            fi
        fi
    done

    # Summary
    log_section "Batch Merge Summary"
    log_info "Total PRs: ${#PR_SEQUENCE[@]}"
    log_success "Successfully merged: $merged_count"

    if [ $failed_count -gt 0 ]; then
        log_error "Failed: $failed_count"
        log_error "Failed PRs: ${failed_prs[*]}"
        return 1
    else
        log_success "All PRs merged successfully!"
        return 0
    fi
}

################################################################################
# Post-Merge Validation
################################################################################

run_final_validation() {
    log_section "Final Validation"

    if [ "$DRY_RUN" = true ]; then
        log_info "Skipping final validation (dry-run mode)"
        return 0
    fi

    local validation_failed=false

    # 1. Docker health check
    log_info "Running comprehensive health check..."
    if ! bash "$SCRIPT_DIR/docker-health-check.sh" --verbose; then
        log_error "Health check failed"
        validation_failed=true
    fi

    # 2. Smoke tests
    if [ "$SKIP_TESTS" = false ]; then
        log_info "Running smoke tests..."
        if [ -f "$SCRIPT_DIR/smoke_test.sh" ]; then
            if ! bash "$SCRIPT_DIR/smoke_test.sh"; then
                log_error "Smoke tests failed"
                validation_failed=true
            fi
        else
            log_warn "Smoke test script not found"
        fi
    fi

    # 3. Check for errors in logs
    log_info "Checking recent logs for errors..."
    if docker logs lsc-backend --tail 50 2>&1 | grep -i "ERROR\|EXCEPTION" | head -5; then
        log_warn "Errors found in backend logs (review manually)"
    else
        log_success "No errors in recent logs"
    fi

    if [ "$validation_failed" = true ]; then
        log_error "Final validation failed"
        return 1
    else
        log_success "Final validation passed"
        return 0
    fi
}

################################################################################
# Report Generation
################################################################################

generate_batch_report() {
    local report_file="$LOG_DIR/batch_merge_report_${TIMESTAMP}.md"

    log_info "Generating batch merge report..."

    cat > "$report_file" <<EOF
# Batch PR Merge Report

**Date**: $(date)
**Sequence**: ${PR_SEQUENCE[*]}
**Mode**: $([ "$DRY_RUN" = true ] && echo "DRY RUN" || echo "PRODUCTION")

## PRs Merged

EOF

    for pr in "${PR_SEQUENCE[@]}"; do
        local title=$(gh pr view "$pr" --json title -q .title 2>/dev/null || echo "N/A")
        local state=$(gh pr view "$pr" --json state -q .state 2>/dev/null || echo "N/A")

        cat >> "$report_file" <<EOF
### PR #$pr: $title
- **State**: $state
- **Files Changed**: $(gh pr diff "$pr" --name-only 2>/dev/null | wc -l)

EOF
    done

    cat >> "$report_file" <<EOF

## Logs

Full batch log: $BATCH_LOG

Individual merge logs in: $LOG_DIR/

## Next Steps

- [ ] Monitor application for 24 hours
- [ ] Review error logs
- [ ] Update stakeholders
- [ ] Close merged PRs
- [ ] Update project board

---

**Generated by**: merge-all-prs.sh
**Version**: 1.0
EOF

    log_success "Batch report generated: $report_file"
}

################################################################################
# Main Function
################################################################################

print_usage() {
    cat <<EOF
Usage: $0 [OPTIONS]

Merge all 5 PRs (657, 666, 667, 665, 655) in optimal sequence.

Options:
    --dry-run       Simulate merges without actually merging
    --skip-tests    Skip smoke tests after each merge
    -h, --help      Show this help message

Examples:
    $0                      # Merge all PRs with full validation
    $0 --dry-run            # Test the workflow without merging
    $0 --skip-tests         # Merge but skip time-consuming tests

Merge Sequence:
    1. PR #657 - Repo hygiene (file moves)
    2. PR #666 - Language updates (text only)
    3. PR #667 - Circulation fixes (models)
    4. PR #665 - Fines API consolidation
    5. PR #655 - Refactor helpers (conflicts expected)

For detailed instructions, see:
    docs/operations/PR_MERGE_WORKFLOW_GUIDE.md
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
            *)
                log_error "Unknown option: $1"
                print_usage
                exit 1
                ;;
        esac
    done
}

main() {
    parse_args "$@"

    echo "=========================================="
    echo "Batch PR Merge Script"
    echo "=========================================="
    echo "Mode: $([ "$DRY_RUN" = true ] && echo "DRY RUN" || echo "PRODUCTION")"
    echo "PRs: ${PR_SEQUENCE[*]}"
    echo "Log: $BATCH_LOG"
    echo "=========================================="
    echo ""

    # Create log directory
    mkdir -p "$LOG_DIR"

    # Pre-flight checks
    if ! run_preflight_checks; then
        log_error "Pre-flight checks failed"
        exit 1
    fi

    # Conflict analysis
    analyze_conflicts

    # Confirm before proceeding
    if [ "$DRY_RUN" = false ]; then
        echo ""
        echo "Ready to merge ${#PR_SEQUENCE[@]} PRs. Continue? (y/N)"
        read -r response
        if [[ ! "$response" =~ ^[Yy]$ ]]; then
            log_info "Aborted by user"
            exit 0
        fi
    fi

    # Execute merges
    if merge_all_prs; then
        # Final validation
        if run_final_validation; then
            # Generate report
            generate_batch_report

            log_section "Batch Merge Complete"
            log_success "All PRs merged and validated successfully!"

            if [ "$DRY_RUN" = false ]; then
                echo ""
                echo "Next steps:"
                echo "  1. Monitor logs: tail -f $PROJECT_ROOT/logs/backend.log"
                echo "  2. Check health: $SCRIPT_DIR/docker-health-check.sh"
                echo "  3. Run tests: docker exec lsc-backend pytest"
                echo "  4. Review report: less $LOG_DIR/batch_merge_report_${TIMESTAMP}.md"
            fi

            exit 0
        else
            log_error "Final validation failed"
            exit 1
        fi
    else
        log_error "Batch merge failed"
        exit 1
    fi
}

main "$@"
