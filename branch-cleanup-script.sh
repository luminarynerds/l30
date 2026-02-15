#!/bin/bash
# Git Branch Cleanup Script for /opt/lsc
# Generated: 2026-02-15
# Current branch: claude/code-improvements-NhnVp
# DO NOT RUN without review - this is for analysis only

set -e

echo "========================================="
echo "Git Branch Cleanup Script"
echo "========================================="
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}PHASE 1: Prune stale remote tracking branches${NC}"
echo "These remote branches have been deleted on origin but still tracked locally:"
echo ""
git remote prune origin --dry-run
echo ""
read -p "Execute remote prune? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    git remote prune origin
    echo -e "${GREEN}✓ Remote tracking branches pruned${NC}"
else
    echo -e "${YELLOW}Skipped${NC}"
fi
echo ""

echo -e "${YELLOW}PHASE 2: Delete fully merged local branches${NC}"
echo "These branches are fully merged into origin/main and safe to delete:"
echo ""

# Fully merged branches (excluding current branch, main, and special branches)
MERGED_BRANCHES=(
    "claude/audit-routes-connections-IqpUM"
    "claude/optimize-code-efficiency-6VhUc"
    "claude/optimize-code-efficiency-9KoAr"
    "claude/optimize-code-efficiency-FC5H5"
    "claude/refactor-typescript-quality-improvements"
    "feature/neurodivergent-catalog-revamp"
    "feature/refactor-patrons-page"
    "feature/remove-unused-dependencies"
    "feature/security-cve-fixes"
    "fix/broken-pages-and-typescript-errors"
    "merge-test"
)

for branch in "${MERGED_BRANCHES[@]}"; do
    echo "  - $branch"
done
echo ""
read -p "Delete these merged branches? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    for branch in "${MERGED_BRANCHES[@]}"; do
        git branch -d "$branch" && echo -e "${GREEN}✓ Deleted $branch${NC}" || echo -e "${RED}✗ Failed to delete $branch${NC}"
    done
else
    echo -e "${YELLOW}Skipped${NC}"
fi
echo ""

echo -e "${YELLOW}PHASE 3: Review branches needing manual decision${NC}"
echo ""
echo "The following branches require manual review:"
echo ""
echo "1. claude/debug-code-hooks-alYqE"
echo "   Last commit: 2026-02-14 (1 day ago)"
echo "   Status: Not merged, has remote tracking"
echo "   Action: Review if work is complete"
echo ""
echo "2. claude/fix-circulation-overdue-holds-nGuKq"
echo "   Last commit: 2026-02-13 (2 days ago)"
echo "   Status: Not merged, has remote tracking"
echo "   Action: Review if work is complete"
echo ""
echo "3. claude/refactor-fetch-or-404-helper-YFMfz"
echo "   Last commit: 2026-02-13 (2 days ago)"
echo "   Status: Not merged, has merge conflicts from main"
echo "   Action: Resolve conflicts or abandon"
echo ""
echo "4. claude/review-pre-launch-todos-6hx6q"
echo "   Last commit: 2026-02-13 (2 days ago)"
echo "   Status: Not merged, has merge conflicts from main"
echo "   Action: Resolve conflicts or abandon"
echo ""
echo "5. codex/audit-and-classify-root-level-files"
echo "   Last commit: 2026-02-13 (2 days ago)"
echo "   Status: Not merged, has merge conflicts from main"
echo "   Action: Resolve conflicts or abandon"
echo ""
echo "6. integration-merge"
echo "   Last commit: 2026-02-14 (1 day ago)"
echo "   Status: No remote tracking, not merged"
echo "   Action: Determine if needed or delete"
echo ""
echo "7. main-clean"
echo "   Last commit: 2026-02-12 (3 days ago)"
echo "   Status: No remote tracking, not merged"
echo "   Action: Determine purpose or delete"
echo ""
echo "8. claude/opus-prompt-2-timestamps"
echo "   Last commit: 2026-02-08 (7 days ago)"
echo "   Status: Remote branch exists but not merged"
echo "   Action: Remote deleted on GitHub, can delete local if work is abandoned"
echo ""

echo -e "${YELLOW}PHASE 4: Cleanup test/backup branches${NC}"
echo ""
echo "Temporary/test branches that can likely be deleted:"
TEMP_BRANCHES=(
    "merge-test"
    "main-clean"
)

for branch in "${TEMP_BRANCHES[@]}"; do
    echo "  - $branch"
done
echo ""
read -p "Delete these temporary branches? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    for branch in "${TEMP_BRANCHES[@]}"; do
        git branch -D "$branch" && echo -e "${GREEN}✓ Force deleted $branch${NC}" || echo -e "${RED}✗ Failed to delete $branch${NC}"
    done
else
    echo -e "${YELLOW}Skipped${NC}"
fi
echo ""

echo "========================================="
echo "Cleanup Complete"
echo "========================================="
echo ""
echo "Summary of remaining branches:"
git branch -vv
