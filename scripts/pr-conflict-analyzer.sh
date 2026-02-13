#!/bin/bash

################################################################################
# PR Conflict Analyzer
#
# Purpose: Analyze multiple PRs to determine optimal merge order and identify
#          potential conflicts before starting the merge process
#
# Usage: ./pr-conflict-analyzer.sh PR1 PR2 PR3 ...
#
# Output: JSON report with conflict analysis and recommended merge order
################################################################################

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# Arrays to store results
declare -A PR_FILES
declare -A PR_TITLES
declare -A PR_STATES
declare -A FILE_CHANGES

################################################################################
# Utility Functions
################################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_section() {
    echo ""
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}$1${NC}"
    echo -e "${CYAN}========================================${NC}"
}

################################################################################
# PR Information Gathering
################################################################################

get_pr_info() {
    local pr=$1

    log_info "Fetching information for PR #$pr..."

    # Check if PR exists
    if ! gh pr view "$pr" &> /dev/null; then
        log_error "PR #$pr not found"
        return 1
    fi

    # Get PR title and state
    PR_TITLES[$pr]=$(gh pr view "$pr" --json title -q .title)
    PR_STATES[$pr]=$(gh pr view "$pr" --json state -q .state)

    # Get changed files
    local files=$(gh pr diff "$pr" --name-only 2>/dev/null | sort)
    PR_FILES[$pr]="$files"

    # Track which PRs modify each file
    while IFS= read -r file; do
        if [ -n "$file" ]; then
            if [ -z "${FILE_CHANGES[$file]:-}" ]; then
                FILE_CHANGES[$file]="$pr"
            else
                FILE_CHANGES[$file]="${FILE_CHANGES[$file]},$pr"
            fi
        fi
    done <<< "$files"

    log_success "Loaded PR #$pr: ${PR_TITLES[$pr]}"
}

################################################################################
# Conflict Analysis
################################################################################

analyze_file_conflicts() {
    log_section "File Conflict Analysis"

    local has_conflicts=false

    for file in "${!FILE_CHANGES[@]}"; do
        local prs="${FILE_CHANGES[$file]}"
        local pr_count=$(echo "$prs" | tr ',' '\n' | wc -l)

        if [ "$pr_count" -gt 1 ]; then
            has_conflicts=true
            log_warn "Conflict: $file"
            log_warn "  Modified by PRs: $prs"
        fi
    done

    if [ "$has_conflicts" = false ]; then
        log_success "No file conflicts detected between PRs!"
    fi
}

get_conflict_score() {
    local pr1=$1
    local pr2=$2

    local files1="${PR_FILES[$pr1]}"
    local files2="${PR_FILES[$pr2]}"

    # Count overlapping files
    local overlap=$(comm -12 <(echo "$files1") <(echo "$files2") | wc -l)

    echo "$overlap"
}

calculate_merge_order() {
    log_section "Calculating Optimal Merge Order"

    local prs=("$@")
    local num_prs=${#prs[@]}

    # Build conflict matrix
    declare -A conflict_matrix

    for ((i=0; i<num_prs; i++)); do
        for ((j=i+1; j<num_prs; j++)); do
            local pr1=${prs[$i]}
            local pr2=${prs[$j]}
            local score=$(get_conflict_score "$pr1" "$pr2")
            conflict_matrix["$pr1,$pr2"]=$score

            if [ "$score" -gt 0 ]; then
                log_warn "PRs #$pr1 and #$pr2 have $score overlapping file(s)"
            fi
        done
    done

    # Simple heuristic: PRs with fewer file changes should go first
    # to minimize the chance of complex merge conflicts
    log_info "Recommended merge order (fewest files first):"

    printf "\n"
    printf "%-5s %-50s %-10s %-10s\n" "PR" "Title" "Files" "State"
    printf "%-5s %-50s %-10s %-10s\n" "---" "-----" "-----" "-----"

    for pr in "${prs[@]}"; do
        local file_count=$(echo "${PR_FILES[$pr]}" | grep -c '^' || echo 0)
        local title="${PR_TITLES[$pr]}"
        local state="${PR_STATES[$pr]}"

        # Truncate title if too long
        if [ ${#title} -gt 47 ]; then
            title="${title:0:44}..."
        fi

        printf "%-5s %-50s %-10s %-10s\n" "#$pr" "$title" "$file_count" "$state"
    done | sort -k3 -n
}

################################################################################
# Categorize PRs by Type
################################################################################

categorize_prs() {
    log_section "PR Categorization"

    declare -A categories

    for pr in "$@"; do
        local files="${PR_FILES[$pr]}"
        local title="${PR_TITLES[$pr]}"

        # Categorize based on files changed
        if echo "$files" | grep -q "^docs/"; then
            categories["Documentation"]+=" #$pr"
        fi

        if echo "$files" | grep -q "\.md$"; then
            categories["Documentation/Config"]+=" #$pr"
        fi

        if echo "$files" | grep -q "backend/app/models/"; then
            categories["Database Models"]+=" #$pr"
        fi

        if echo "$files" | grep -q "backend/app/api/"; then
            categories["API Endpoints"]+=" #$pr"
        fi

        if echo "$files" | grep -q "backend/app/services/"; then
            categories["Services/Business Logic"]+=" #$pr"
        fi

        if echo "$files" | grep -q "frontend/"; then
            categories["Frontend"]+=" #$pr"
        fi

        if echo "$files" | grep -q "backend/tests/"; then
            categories["Tests"]+=" #$pr"
        fi
    done

    for category in "${!categories[@]}"; do
        log_info "$category: ${categories[$category]}"
    done
}

################################################################################
# Generate Recommendations
################################################################################

generate_recommendations() {
    log_section "Merge Strategy Recommendations"

    local prs=("$@")

    # Check for independent PRs (no file conflicts)
    local independent_prs=()
    local dependent_prs=()

    for pr in "${prs[@]}"; do
        local has_conflict=false

        for other_pr in "${prs[@]}"; do
            if [ "$pr" != "$other_pr" ]; then
                local score=$(get_conflict_score "$pr" "$other_pr" 2>/dev/null || echo 0)
                if [ "$score" -gt 0 ]; then
                    has_conflict=true
                    break
                fi
            fi
        done

        if [ "$has_conflict" = false ]; then
            independent_prs+=("$pr")
        else
            dependent_prs+=("$pr")
        fi
    done

    if [ ${#independent_prs[@]} -gt 0 ]; then
        log_success "Independent PRs (can be merged in any order):"
        for pr in "${independent_prs[@]}"; do
            echo "  - PR #$pr: ${PR_TITLES[$pr]}"
        done
    fi

    if [ ${#dependent_prs[@]} -gt 0 ]; then
        log_warn "PRs with potential conflicts (merge carefully in sequence):"
        for pr in "${dependent_prs[@]}"; do
            echo "  - PR #$pr: ${PR_TITLES[$pr]}"
        done
    fi

    printf "\n"
    log_info "Recommendation: Merge in this sequence:"
    echo "  1. Independent PRs first (in any order)"
    echo "  2. Dependent PRs in order of increasing file count"
    echo "  3. Run Docker health checks after each merge"
    echo "  4. Run full test suite after all merges"
}

################################################################################
# Generate Detailed Report
################################################################################

generate_json_report() {
    local output_file="${1:-pr_conflict_report.json}"

    log_section "Generating JSON Report"

    local json="{"
    json+="\"timestamp\": \"$(date -Iseconds)\","
    json+="\"prs\": ["

    local first=true
    for pr in "${!PR_TITLES[@]}"; do
        if [ "$first" = true ]; then
            first=false
        else
            json+=","
        fi

        local files_json=$(echo "${PR_FILES[$pr]}" | jq -R -s -c 'split("\n") | map(select(length > 0))')

        json+="{"
        json+="\"number\": $pr,"
        json+="\"title\": $(echo "${PR_TITLES[$pr]}" | jq -R -s -c '.'),"
        json+="\"state\": \"${PR_STATES[$pr]}\","
        json+="\"files\": $files_json,"
        json+="\"file_count\": $(echo "${PR_FILES[$pr]}" | grep -c '^' || echo 0)"
        json+="}"
    done

    json+="],"
    json+="\"conflicts\": ["

    first=true
    for file in "${!FILE_CHANGES[@]}"; do
        local prs="${FILE_CHANGES[$file]}"
        local pr_count=$(echo "$prs" | tr ',' '\n' | wc -l)

        if [ "$pr_count" -gt 1 ]; then
            if [ "$first" = true ]; then
                first=false
            else
                json+=","
            fi

            local pr_array=$(echo "$prs" | tr ',' '\n' | jq -R -s -c 'split("\n") | map(select(length > 0) | tonumber)')

            json+="{"
            json+="\"file\": $(echo "$file" | jq -R -s -c '.'),"
            json+="\"prs\": $pr_array"
            json+="}"
        fi
    done

    json+="]"
    json+="}"

    echo "$json" | jq '.' > "$output_file"

    log_success "JSON report saved to: $output_file"
}

################################################################################
# Main Function
################################################################################

main() {
    if [ $# -eq 0 ]; then
        echo "Usage: $0 PR1 PR2 PR3 ..."
        echo "Example: $0 667 666 665 657 655"
        exit 1
    fi

    log_section "PR Conflict Analyzer"
    log_info "Analyzing PRs: $*"

    # Gather information for all PRs
    for pr in "$@"; do
        get_pr_info "$pr" || exit 1
    done

    # Analyze conflicts
    analyze_file_conflicts

    # Categorize PRs
    categorize_prs "$@"

    # Calculate optimal merge order
    calculate_merge_order "$@"

    # Generate recommendations
    generate_recommendations "$@"

    # Generate JSON report
    generate_json_report "pr_conflict_analysis_$(date +%Y%m%d_%H%M%S).json"

    log_section "Analysis Complete"
    log_success "Review the recommendations above before starting the merge process"
}

main "$@"
