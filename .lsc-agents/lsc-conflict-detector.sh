#!/bin/bash
# LSC Conflict Detector & Resolution Assistant
# Proactively detects merge conflicts, schema collisions, and migration issues

set -euo pipefail

REPO_PATH="/opt/lsc"
CONFIG_FILE="${REPO_PATH}/.lsc-agents/config/agent-config.yml"
LOG_FILE="${REPO_PATH}/.lsc-agents/logs/conflict-detector.log"

# Create necessary directories
mkdir -p "${REPO_PATH}/.lsc-agents/logs"

# Logging function
log() {
    local level="$1"
    local message="$2"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[${timestamp}] [${level}] ${message}" >> "${LOG_FILE}"
}

# Check for code merge conflicts
check_code_conflicts() {
    local branch="$1"

    log "INFO" "Checking for code conflicts in $branch"

    cd "${REPO_PATH}"

    # Try a dry-run merge
    git fetch origin "$branch" 2>/dev/null || return 1

    local conflicts=$(git merge --no-commit --no-ff "origin/$branch" 2>&1 | grep -c "CONFLICT\|conflict" || echo "0")

    # Abort the merge
    git merge --abort 2>/dev/null || true

    if [ "$conflicts" -gt 0 ]; then
        echo "true"
        return 0
    fi

    echo "false"
}

# Check for schema conflicts
check_schema_conflicts() {
    local branch_a="$1"
    local branch_b="${2:-origin/main}"

    log "INFO" "Checking for schema conflicts between $branch_a and $branch_b"

    cd "${REPO_PATH}"

    local schema_conflicts=0

    # Look for duplicate table/column definitions
    local branch_a_tables=$(git show "$branch_a:backend/alembic/versions" 2>/dev/null | grep -oE "table\('.*?'" || echo "")
    local branch_b_tables=$(git show "$branch_b:backend/alembic/versions" 2>/dev/null | grep -oE "table\('.*?'" || echo "")

    # Check for overlapping modifications
    local common_files=$(comm -12 \
        <(git diff "$branch_b"..."$branch_a" --name-only | sort | grep -E "alembic|migrations" | head -20) \
        <(git diff "$branch_a"..."$branch_b" --name-only | sort | grep -E "alembic|migrations" | head -20) \
        | wc -l)

    if [ "$common_files" -gt 0 ]; then
        ((schema_conflicts++))
    fi

    echo "$schema_conflicts"
}

# Check for migration conflicts
check_migration_conflicts() {
    local branch="$1"

    log "INFO" "Checking for migration conflicts in $branch"

    cd "${REPO_PATH}"

    # Check migration timestamps are sequential
    local migrations=$(git diff origin/main..$branch --name-only | grep -E "alembic/versions|db/migrations" | sort)

    local prev_timestamp=""
    local conflicts=0

    for migration in $migrations; do
        local filename=$(basename "$migration")
        if [[ $filename =~ ^([0-9]+) ]]; then
            local timestamp="${BASH_REMATCH[1]}"

            if [ -n "$prev_timestamp" ] && [ "$timestamp" -lt "$prev_timestamp" ]; then
                log "WARN" "Migration order issue: $filename (timestamp $timestamp < $prev_timestamp)"
                ((conflicts++))
            fi
            prev_timestamp="$timestamp"
        fi
    done

    echo "$conflicts"
}

# Analyze conflicts between multiple PRs
analyze_conflicts() {
    local branch_a="$1"
    local branch_b="$2"

    log "INFO" "Analyzing conflicts between $branch_a and $branch_b"

    local code_conflicts=$(check_code_conflicts "$branch_a" || echo "false")
    local schema_conflicts=$(check_schema_conflicts "$branch_a" "$branch_b" || echo "0")
    local migration_conflicts=$(check_migration_conflicts "$branch_a" || echo "0")

    local total_conflicts=$((${schema_conflicts:-0} + ${migration_conflicts:-0}))

    cat <<EOF
{
  "branch_a": "${branch_a}",
  "branch_b": "${branch_b}",
  "code_conflicts": ${code_conflicts},
  "schema_conflicts": ${schema_conflicts:-0},
  "migration_conflicts": ${migration_conflicts:-0},
  "total_conflicts": ${total_conflicts},
  "safe_to_merge": $([ "$total_conflicts" -eq 0 ] && [ "$code_conflicts" = "false" ] && echo "true" || echo "false"),
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
}

# Get resolution suggestions
suggest_resolution() {
    local branch="$1"

    log "INFO" "Suggesting resolution strategy for $branch"

    local has_code_conflicts=$(check_code_conflicts "$branch" || echo "false")
    local migration_conflicts=$(check_migration_conflicts "$branch" || echo "0")

    local suggestions='['

    if [ "$has_code_conflicts" = "true" ]; then
        suggestions+='{"type":"code_conflict","suggestion":"Coordinate with development team to resolve conflicts"},';
    fi

    if [ "$migration_conflicts" -gt 0 ]; then
        suggestions+='{"type":"migration_order","suggestion":"Rebase branch to align migration timestamps"},';
    fi

    suggestions+='{"type":"review","suggestion":"Request code review before merge"}]'

    cat <<EOF
{
  "branch": "${branch}",
  "suggestions": ${suggestions},
  "recommended_action": "manual_review",
  "priority": "$([ "$has_code_conflicts" = "true" ] && echo "high" || echo "medium")"
}
EOF
}

# Simulate merge
simulate_merge() {
    local branch="$1"

    log "INFO" "Simulating merge for $branch"

    cd "${REPO_PATH}"

    # Create a temporary test branch
    local test_branch="test-merge-$$"
    git fetch origin "$branch" 2>/dev/null || return 1
    git checkout -b "$test_branch" origin/main 2>/dev/null || true

    # Try to merge
    local result="success"
    if ! git merge "origin/$branch" --no-edit 2>/dev/null; then
        result="conflict"
        git merge --abort 2>/dev/null || true
    fi

    # Cleanup
    git checkout main 2>/dev/null || true
    git branch -D "$test_branch" 2>/dev/null || true

    cat <<EOF
{
  "branch": "${branch}",
  "simulation_result": "${result}",
  "conflicts_detected": $([ "$result" = "conflict" ] && echo "true" || echo "false"),
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
}

# Main command handler
case "${1:-help}" in
    "check")
        if [ -z "${2:-}" ]; then
            echo "Usage: lsc-conflict-detector check <branch>"
            exit 1
        fi
        analyze_conflicts "$2" "origin/main"
        ;;

    "analyze")
        if [ -z "${2:-}" ] || [ -z "${3:-}" ]; then
            echo "Usage: lsc-conflict-detector analyze <branch-a> <branch-b>"
            exit 1
        fi
        analyze_conflicts "$2" "$3"
        ;;

    "suggest")
        if [ -z "${2:-}" ]; then
            echo "Usage: lsc-conflict-detector suggest <branch>"
            exit 1
        fi
        suggest_resolution "$2"
        ;;

    "simulate")
        if [ -z "${2:-}" ]; then
            echo "Usage: lsc-conflict-detector simulate <branch>"
            exit 1
        fi
        simulate_merge "$2"
        ;;

    "status")
        echo "Conflict Detector Agent Status:"
        echo "  Config: $CONFIG_FILE"
        echo "  Log: $LOG_FILE"
        echo "  Repository: $REPO_PATH"
        echo ""
        echo "Recent logs:"
        tail -5 "$LOG_FILE" 2>/dev/null || echo "  No logs yet"
        ;;

    *)
        echo "LSC Conflict Detector Agent"
        echo ""
        echo "Usage: lsc-conflict-detector [command] [options]"
        echo ""
        echo "Commands:"
        echo "  check <branch>         Check for conflicts in a branch"
        echo "  analyze <br-a> <br-b>  Analyze conflicts between two branches"
        echo "  suggest <branch>       Get resolution suggestions"
        echo "  simulate <branch>      Simulate merge without committing"
        echo "  status                 Show agent status"
        echo "  help                   Display this help message"
        echo ""
        echo "Example:"
        echo "  lsc-conflict-detector check origin/claude/add-sip2-support-VsxLx"
        echo "  lsc-conflict-detector analyze origin/claude/add-sip2-support-VsxLx origin/claude/add-equipment-lending-9U4Pv"
        ;;
esac
