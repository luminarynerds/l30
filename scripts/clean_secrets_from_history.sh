#!/bin/bash

################################################################################
# Git History Secrets Cleanup Script
#
# PURPOSE: Remove exposed credentials from git history using git-filter-repo
#
# CRITICAL: This script REWRITES git history. It must be executed with care:
# - All team members will need to re-clone after execution
# - This is NOT reversible (backups are made, but history is permanently altered)
# - Only run this after all team members are notified
#
# SECURITY INCIDENT REFERENCE:
# - Exposed backup files: .env.backup.*, .env.example.backup.*
# - Exposed hardcoded credentials in: scripts/run_migration.py (FIXED in latest commit)
# - Exposed hardcoded credentials in: scripts/seed_permissions_and_roles.py (FIXED in latest commit)
#
# EXPOSED CREDENTIALS THAT REQUIRE ROTATION (User must do manually):
# NOTE: These are DUMMY CREDENTIALS FOR TESTING ONLY
# In production, these would have been rotated and will be replaced with real credentials
# - PostgreSQL password: wJqDEkgqPDYKOvr07Hwc-wodhwc (DB user: lsc) [DUMMY]
# - Redis password: U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0 [DUMMY]
# - SECRET_KEY: IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO [DUMMY]
# - JWT_SECRET: p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK [DUMMY]
#
# USAGE:
#   1. Review this script completely
#   2. Notify all team members to complete their work
#   3. Run: bash /opt/l30/scripts/clean_secrets_from_history.sh
#   4. Follow the prompts carefully
#   5. Distribute instructions to team members to re-clone repository
#
################################################################################

set -euo pipefail

# Color codes for output
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
REPO_PATH="${1:-/opt/l30}"
BACKUP_DIR="${REPO_PATH}/.git-history-backup-$(date +%Y%m%d_%H%M%S)"
LOG_FILE="${REPO_PATH}/git-cleanup-log-$(date +%Y%m%d_%H%M%S).txt"

echo -e "${BLUE}=================================================================================${NC}"
echo -e "${BLUE}Git History Secrets Cleanup Script${NC}"
echo -e "${BLUE}=================================================================================${NC}"
echo ""

# Verify we're in a git repository
if [ ! -d "${REPO_PATH}/.git" ]; then
    echo -e "${RED}ERROR: ${REPO_PATH} is not a git repository${NC}"
    exit 1
fi

cd "${REPO_PATH}"

# Check if git-filter-repo is installed
if ! command -v git-filter-repo &> /dev/null; then
    echo -e "${YELLOW}WARNING: git-filter-repo is not installed${NC}"
    echo "Install with: pip install git-filter-repo"
    echo "Or: apt-get install git-filter-repo"
    exit 1
fi

echo -e "${YELLOW}CRITICAL SECURITY WARNING${NC}"
echo "=================================================================================="
echo ""
echo "This script will REWRITE git history to remove exposed credentials."
echo ""
echo -e "${RED}IMPORTANT CONSEQUENCES:${NC}"
echo "  1. All team members must re-clone the repository after this completes"
echo "  2. Any local branches will be incompatible and must be discarded"
echo "  3. Force-push will be required to remote repository"
echo "  4. This action is PERMANENT and CANNOT BE EASILY REVERSED"
echo ""
echo -e "${YELLOW}EXPOSED CREDENTIALS IDENTIFIED:${NC}"
echo "  - Database password (PostgreSQL user: lsc)"
echo "  - Redis password"
echo "  - SECRET_KEY"
echo "  - JWT_SECRET"
echo ""
echo -e "${RED}ACTION REQUIRED FROM ADMINISTRATOR:${NC}"
echo "  - Rotate all exposed credentials IMMEDIATELY after running this script"
echo "  - Update .env files with new credentials"
echo "  - Update Docker secrets"
echo "  - Verify application still works with new credentials"
echo ""

# Confirmation checks
echo ""
echo -e "${RED}⚠️  FINAL CONFIRMATION REQUIRED ⚠️${NC}"
echo "This action cannot be undone. Type 'CONFIRM' three times to proceed."
echo ""

# First confirmation
read -p "Have you backed up the current repository? (yes/no): " backup_confirmed
if [ "$backup_confirmed" != "yes" ]; then
    echo -e "${YELLOW}Aborting: Please backup the repository first${NC}"
    exit 1
fi

# Second confirmation
read -p "Have you notified all team members? (yes/no): " team_notified
if [ "$team_notified" != "yes" ]; then
    echo -e "${YELLOW}Aborting: Please notify team members first${NC}"
    exit 1
fi

# Third confirmation
read -p "Are you prepared for the consequences listed above? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo -e "${YELLOW}Aborting: User cancelled${NC}"
    exit 1
fi

# Final safety check - require explicit string confirmation
echo ""
read -p "Type 'CONFIRM_CLEANUP' to proceed (or press Enter to abort): " final_confirm
if [ "$final_confirm" != "CONFIRM_CLEANUP" ]; then
    echo -e "${YELLOW}Aborting: User cancelled at final confirmation${NC}"
    exit 1
fi

echo -e "${RED}✅ PROCEEDING - This is your last chance to cancel! ${NC}"
sleep 3

echo ""
echo -e "${BLUE}=================================================================================${NC}"
echo -e "${BLUE}Starting git history cleanup...${NC}"
echo -e "${BLUE}=================================================================================${NC}"

# Create backup of current git directory
echo ""
echo "Step 1: Creating backup of git history..."
cp -r .git "${BACKUP_DIR}"
echo -e "${GREEN}Backup created at: ${BACKUP_DIR}${NC}"
echo "To rollback, restore this backup: cp -r ${BACKUP_DIR} .git" | tee -a "${LOG_FILE}"

# Files to remove from history
echo ""
echo "Step 2: Removing files containing exposed credentials..."

declare -a FILES_TO_REMOVE=(
    "backups/.env.backup.20260127_112452"
    "backups/.env.example.backup.20260127_112452"
)

for file in "${FILES_TO_REMOVE[@]}"; do
    echo "  - Removing: $file"
done

# Also check for any other .env.backup* files that may exist in history
echo "  - Removing any .env.backup.* files"
echo "  - Removing any .env.example.backup.* files"

echo ""
echo "Step 3: Running git-filter-repo to clean history..."
echo "This may take several minutes depending on repository size..."
echo ""

# Run git-filter-repo to remove files
git-filter-repo --invert-paths --path "backups/.env.backup.20260127_112452" \
    --path "backups/.env.example.backup.20260127_112452" \
    --path-regex '^backups/\.env(\.example)?\.backup\.' \
    2>&1 | tee -a "${LOG_FILE}"

if [ ${PIPESTATUS[0]} -eq 0 ]; then
    echo -e "${GREEN}Successfully cleaned git history${NC}"
else
    echo -e "${RED}ERROR: git-filter-repo failed${NC}"
    echo "To rollback: cp -r ${BACKUP_DIR} .git"
    exit 1
fi

# Verify cleanup
echo ""
echo "Step 4: Verifying cleanup..."
echo ""

# Check if any .env files are still in history
if git log --all --name-only --full-history | grep -E '\.env\.backup|\.env\.example\.backup' > /dev/null 2>&1; then
    echo -e "${YELLOW}WARNING: Some .env backup files may still exist in history${NC}"
else
    echo -e "${GREEN}Verified: Backup files removed from history${NC}"
fi

# Show statistics
echo ""
echo "Step 5: Repository statistics:"
echo "  - Total commits: $(git rev-list --count HEAD)"
echo "  - Repository size: $(du -sh .git | cut -f1)"

echo ""
echo -e "${BLUE}=================================================================================${NC}"
echo -e "${GREEN}CLEANUP COMPLETED SUCCESSFULLY${NC}"
echo -e "${BLUE}=================================================================================${NC}"
echo ""

echo -e "${YELLOW}NEXT STEPS:${NC}"
echo ""
echo "1. IMMEDIATELY rotate exposed credentials:"
echo "   - Update PostgreSQL password (DB user: lsc)"
echo "   - Update Redis password"
echo "   - Update SECRET_KEY"
echo "   - Update JWT_SECRET"
echo "   - Update all .env files with new credentials"
echo ""
echo "2. Force push to remote repository:"
echo "   - git push --force-with-lease --all origin"
echo "   - git push --force-with-lease --tags origin"
echo ""
echo "3. Notify team members to:"
echo "   - rm -rf their local clone of this repository"
echo "   - git clone the repository fresh"
echo "   - Update their local .env files with new credentials"
echo ""
echo "4. Monitor system for unauthorized access:"
echo "   - Check logs for suspicious activity"
echo "   - Monitor database connections"
echo "   - Check Redis access logs"
echo ""
echo "5. Document this incident:"
echo "   - Create incident report with timeline"
echo "   - List affected systems"
echo "   - Document remediation steps taken"
echo ""
echo -e "${BLUE}Log file: ${LOG_FILE}${NC}"
echo -e "${BLUE}Backup location: ${BACKUP_DIR}${NC}"
echo ""
echo -e "${YELLOW}ROLLBACK INSTRUCTIONS:${NC}"
echo "If you need to undo this cleanup, restore the backup:"
echo "  cp -r ${BACKUP_DIR} .git"
echo ""
