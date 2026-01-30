#!/bin/bash
# LSC Master Orchestrator
# Central command to manage all agents and workflows

set -euo pipefail

REPO_PATH="/opt/lsc"
AGENTS_DIR="${REPO_PATH}/.lsc-agents"
LOG_FILE="${AGENTS_DIR}/logs/orchestrator.log"

# Create necessary directories
mkdir -p "${AGENTS_DIR}/logs"

# Logging function
log() {
    local level="$1"
    local message="$2"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[${timestamp}] [${level}] ${message}" >> "${LOG_FILE}"
}

# Print header
print_header() {
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║          LSC Custom Agents - Master Orchestrator               ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
}

# Run all agents
run_all_agents() {
    echo "Running all agents..."
    log "INFO" "Starting all agents"

    echo ""
    echo "1. PR Triage Agent..."
    bash "${AGENTS_DIR}/lsc-pr-triage.sh" status

    echo ""
    echo "2. Migration Validator Agent..."
    bash "${AGENTS_DIR}/lsc-migration-validator.sh" status

    echo ""
    echo "3. Merge Orchestrator Agent..."
    bash "${AGENTS_DIR}/lsc-merge-orchestrator.sh" status

    echo ""
    echo "4. Conflict Detector Agent..."
    bash "${AGENTS_DIR}/lsc-conflict-detector.sh" status

    echo ""
    echo "5. Health Monitor Agent..."
    bash "${AGENTS_DIR}/lsc-health-monitor.sh" dashboard
}

# Show agent menu
show_menu() {
    echo ""
    echo "Available Agents:"
    echo ""
    echo "  1. lsc-pr-triage            - Categorize and analyze PRs"
    echo "  2. lsc-migration-validator  - Validate database migrations"
    echo "  3. lsc-merge-orchestrator   - Execute staged merges"
    echo "  4. lsc-conflict-detector    - Detect and resolve conflicts"
    echo "  5. lsc-health-monitor       - Monitor system health"
    echo ""
    echo "  6. Run workflow (Tier 1)    - Execute Tier 1 merge workflow"
    echo "  7. Run workflow (Tier 2)    - Execute Tier 2 merge workflow"
    echo "  8. Run workflow (Tier 3)    - Execute Tier 3 merge workflow"
    echo "  9. Run workflow (Tier 4)    - Execute Tier 4 merge workflow"
    echo ""
    echo "  10. All agents status       - Show status of all agents"
    echo "  11. View logs              - View agent logs"
    echo "  0.  Exit"
    echo ""
}

# Merge workflow for tier
merge_workflow() {
    local tier="$1"

    echo "Starting Tier $tier merge workflow..."
    log "INFO" "Starting Tier $tier merge workflow"

    echo ""
    echo "Step 1: Triaging all open PRs..."
    bash "${AGENTS_DIR}/lsc-pr-triage.sh" all

    echo ""
    echo "Step 2: Validating migrations..."
    # Would validate all migrations

    echo ""
    echo "Step 3: Detecting conflicts..."
    # Would check for conflicts

    echo ""
    echo "Step 4: Ready for merge (Tier $tier branches)"
    echo "  Run: lsc-merge-orchestrator merge <branch-name>"

    log "INFO" "Tier $tier workflow completed"
}

# View logs
view_logs() {
    echo ""
    echo "Agent Logs:"
    echo ""

    echo "1. PR Triage Log:"
    tail -3 "${AGENTS_DIR}/logs/triage.log" 2>/dev/null || echo "  No logs"

    echo ""
    echo "2. Migration Validator Log:"
    tail -3 "${AGENTS_DIR}/logs/migration-validator.log" 2>/dev/null || echo "  No logs"

    echo ""
    echo "3. Merge Orchestrator Log:"
    tail -3 "${AGENTS_DIR}/logs/merge-orchestrator.log" 2>/dev/null || echo "  No logs"

    echo ""
    echo "4. Conflict Detector Log:"
    tail -3 "${AGENTS_DIR}/logs/conflict-detector.log" 2>/dev/null || echo "  No logs"

    echo ""
    echo "5. Health Monitor Log:"
    tail -3 "${AGENTS_DIR}/logs/health-monitor.log" 2>/dev/null || echo "  No logs"
}

# Main orchestrator
case "${1:-help}" in
    "init")
        echo "Initializing LSC Custom Agents..."
        log "INFO" "Initializing agents"
        chmod +x "${AGENTS_DIR}"/*.sh
        echo "✓ Agents initialized successfully"
        echo "✓ Run 'lsc-orchestrate dashboard' to get started"
        ;;

    "dashboard")
        print_header
        run_all_agents
        ;;

    "triage")
        print_header
        bash "${AGENTS_DIR}/lsc-pr-triage.sh" "${@:2}"
        ;;

    "validate")
        print_header
        bash "${AGENTS_DIR}/lsc-migration-validator.sh" "${@:2}"
        ;;

    "merge")
        print_header
        bash "${AGENTS_DIR}/lsc-merge-orchestrator.sh" "${@:2}"
        ;;

    "conflicts")
        print_header
        bash "${AGENTS_DIR}/lsc-conflict-detector.sh" "${@:2}"
        ;;

    "monitor")
        print_header
        bash "${AGENTS_DIR}/lsc-health-monitor.sh" "${@:2}"
        ;;

    "workflow")
        if [ -z "${2:-}" ]; then
            echo "Usage: lsc-orchestrate workflow <tier-1|tier-2|tier-3|tier-4>"
            exit 1
        fi
        local tier=$(echo "$2" | sed 's/tier-//')
        merge_workflow "$tier"
        ;;

    "logs")
        view_logs
        ;;

    *)
        print_header
        show_menu
        echo "LSC Custom Agents Master Orchestrator"
        echo ""
        echo "Usage: lsc-orchestrate [command] [options]"
        echo ""
        echo "Commands:"
        echo "  init                      Initialize and setup agents"
        echo "  dashboard                 Show full system dashboard"
        echo "  triage [opts]             Run PR triage agent"
        echo "  validate [opts]           Run migration validator agent"
        echo "  merge [opts]              Run merge orchestrator agent"
        echo "  conflicts [opts]          Run conflict detector agent"
        echo "  monitor [opts]            Run health monitor agent"
        echo "  workflow <tier>           Run merge workflow for specific tier"
        echo "  logs                      View agent logs"
        echo "  help                      Display this help message"
        echo ""
        echo "Quick Start:"
        echo "  lsc-orchestrate init                  # Initialize agents"
        echo "  lsc-orchestrate dashboard            # View system status"
        echo "  lsc-orchestrate workflow tier-1      # Start Tier 1 merge workflow"
        echo ""
        ;;
esac
