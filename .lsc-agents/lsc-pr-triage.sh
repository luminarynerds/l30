#!/bin/bash
# LSC PR Triage Agent
# Automatically categorizes and analyzes incoming PRs by risk level and migration complexity

set -euo pipefail

REPO_PATH="/opt/lsc"
CONFIG_FILE="${REPO_PATH}/.lsc-agents/config/agent-config.yml"
STATE_FILE="${REPO_PATH}/.lsc-agents/.state.json"
LOG_FILE="${REPO_PATH}/.lsc-agents/logs/triage.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Create necessary directories
mkdir -p "${REPO_PATH}/.lsc-agents/logs"

# Logging function
log() {
    local level="$1"
    local message="$2"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[${timestamp}] [${level}] ${message}" >> "${LOG_FILE}"
}

# Triage a single PR
triage_pr() {
    local pr_number="$1"

    cd "${REPO_PATH}"

    log "INFO" "Starting triage for PR #${pr_number}"

    # Fetch PR information
    local pr_info=$(git log --oneline -n 1 2>/dev/null || echo "unknown")
    local files_changed=$(git diff main..HEAD --name-only 2>/dev/null | wc -l)
    local migration_files=$(git diff main..HEAD --name-only 2>/dev/null | grep -c "alembic/versions\|db/migrations" || echo "0")

    # Calculate tier
    local tier=4

    if [ "$migration_files" -gt 10 ]; then
        tier=1
    elif [ "$migration_files" -gt 3 ]; then
        tier=2
    elif [ "$files_changed" -gt 20 ]; then
        tier=3
    fi

    # Determine risk level
    local risk_level="low"
    if [ "$tier" -eq 1 ]; then
        risk_level="critical"
    elif [ "$tier" -eq 2 ]; then
        risk_level="high"
    elif [ "$tier" -eq 3 ]; then
        risk_level="medium"
    fi

    # Generate report
    local report=$(cat <<EOF
{
  "pr_number": ${pr_number},
  "tier": ${tier},
  "risk_level": "${risk_level}",
  "files_changed": ${files_changed},
  "migration_files": ${migration_files},
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "merge_ready": $([ "$tier" -le 2 ] && echo "true" || echo "false"),
  "requires_review": $([ "$tier" -le 2 ] && echo "true" || echo "false")
}
EOF
    )

    echo "$report"
    log "INFO" "Triage completed for PR #${pr_number}: Tier ${tier}, Risk: ${risk_level}"
}

# Print colored output
print_triage() {
    local tier="$1"
    local risk="$2"

    case "$tier" in
        1)
            echo -e "${RED}Tier 1 (Critical)${NC} - Risk: ${risk}"
            ;;
        2)
            echo -e "${YELLOW}Tier 2 (High)${NC} - Risk: ${risk}"
            ;;
        3)
            echo -e "${BLUE}Tier 3 (Medium)${NC} - Risk: ${risk}"
            ;;
        *)
            echo -e "${GREEN}Tier 4 (Low)${NC} - Risk: ${risk}"
            ;;
    esac
}

# Main command handler
case "${1:-help}" in
    "triage")
        if [ -z "${2:-}" ]; then
            echo "Usage: lsc-pr-triage triage <pr-number>"
            exit 1
        fi
        triage_pr "$2"
        ;;

    "all")
        echo "Triaging all open branches..."
        cd "${REPO_PATH}"
        for branch in $(git branch -r | grep "origin/claude" | head -20); do
            short_name=$(echo "$branch" | sed 's|origin/||')
            echo "Triaging $short_name..."
            git fetch origin "$short_name" 2>/dev/null || true
        done
        ;;

    "status")
        echo "PR Triage Agent Status:"
        echo "  Config: $CONFIG_FILE"
        echo "  State: $STATE_FILE"
        echo "  Logs: $LOG_FILE"
        echo "  Repository: $REPO_PATH"
        tail -5 "$LOG_FILE" 2>/dev/null || echo "  No logs yet"
        ;;

    *)
        echo "LSC PR Triage Agent"
        echo ""
        echo "Usage: lsc-pr-triage [command] [options]"
        echo ""
        echo "Commands:"
        echo "  triage <pr-number>     Analyze and categorize a specific PR"
        echo "  all                    Triage all open PR branches"
        echo "  status                 Show agent status and recent logs"
        echo "  help                   Display this help message"
        echo ""
        echo "Example:"
        echo "  lsc-pr-triage triage 145"
        echo "  lsc-pr-triage all"
        ;;
esac
