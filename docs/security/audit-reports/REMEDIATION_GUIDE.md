# STEP-BY-STEP REMEDIATION GUIDE

**Status:** For Immediate Implementation
**Timeline:** Complete within 24-48 hours
**Risk:** CRITICAL - DO NOT DELAY

---

## TABLE OF CONTENTS
1. [Pre-Remediation Preparation](#pre-remediation-preparation)
2. [Immediate Actions](#immediate-actions)
3. [Remove Secrets from Git History](#remove-secrets-from-git-history)
4. [Fix Hardcoded Secrets](#fix-hardcoded-secrets)
5. [Rotate All Credentials](#rotate-all-credentials)
6. [Update Production](#update-production)
7. [Verification Steps](#verification-steps)
8. [Communicate Changes](#communicate-changes)

---

## PRE-REMEDIATION PREPARATION

### Step 0.1: Assess Repository Access

Check who has access to this repository:
```bash
# If using GitHub
# Go to: Settings → Collaborators → view list
# Check GitHub organization members
# Check deploy key access

# Check recent clones/access
git log -p --all | head -20  # See recent activity

# Estimate how many people have copies
git log --all --format="%an <%ae>" | sort | uniq
```

### Step 0.2: Identify All Team Members

Create a list of everyone who needs to know about this:
- [ ] Development team leads
- [ ] DevOps/Infrastructure team
- [ ] Security team
- [ ] Project managers
- [ ] Anyone with repository push access

### Step 0.3: Coordinate Communication

Before you start:
1. Notify team leads of upcoming maintenance
2. Schedule implementation for low-traffic period
3. Plan communication about forced git reset
4. Prepare rollback plan (keep backup repository copy)

### Step 0.4: Create Backup

```bash
# Create full backup before making any changes
cd /opt
cp -r lsc lsc-backup-before-remediation
tar -czf lsc-backup-before-remediation.tar.gz lsc-backup-before-remediation/

# Store backup in secure location
mkdir -p /secure/incident-response
mv lsc-backup-before-remediation.tar.gz /secure/incident-response/
chmod 700 /secure/incident-response
```

---

## IMMEDIATE ACTIONS

### Action 1: Secure Working Directory Secrets

These files are in the working directory but NOT in git yet (good news!):

```bash
cd /opt/lsc

# Create secure directory OUTSIDE of git
mkdir -p /secure/backup-archives
chmod 700 /secure/backup-archives

# Move sensitive files away from repository
mv backups/.env.backup.* /secure/backup-archives/
mv backups/security-fixes-*/.env* /secure/backup-archives/

# Verify they're gone from git status
git status  # Should show nothing about .env files being deleted

# These files are REMOVED from working directory but still in git history
# We'll deal with git history in the next section
```

### Action 2: Update .gitignore Immediately

**File:** `/opt/lsc/.gitignore`

Add these lines at the end (before the final blank line):

```bash
cat >> /opt/lsc/.gitignore << 'EOF'

# ===== CRITICAL: Backup files containing secrets =====
# Prevent accidental commit of credential backups
backups/.env*
backups/**/.env*
*.env.backup*
.env.backup*

# Backup files in general
**/backup/
**/backups/
*.backup
*.bak

# Temporary secret files
.env.temp
.env.tmp
secrets/
EOF

# Verify additions
tail -20 /opt/lsc/.gitignore
```

### Action 3: Add Pre-commit Hook

This prevents any team member from accidentally committing secrets:

```bash
cat > /opt/lsc/.git/hooks/pre-commit << 'HOOK'
#!/bin/bash
# Pre-commit hook to prevent accidental credential commits

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Patterns that indicate secrets
DANGEROUS_PATTERNS=(
    "DATABASE_URL.*password"
    "REDIS_PASSWORD"
    "JWT_SECRET[^_]"
    "SECRET_KEY"
    "API_KEY"
    "private_key"
    "SENDGRID_API_KEY"
    "AWS_SECRET"
)

# File patterns to check
CHECK_PATTERNS=(
    "*.py"
    "*.env*"
    "*.backup*"
    "*.bak"
    "*.conf"
    "*.yml"
    "*.yaml"
)

echo -e "${YELLOW}Running pre-commit security check...${NC}"

found_issue=false

# Get list of staged files
staged_files=$(git diff --cached --name-only)

for file in $staged_files; do
    # Skip deleted files
    if ! git ls-files --error-unmatch "$file" 2>/dev/null | grep -q .; then
        continue
    fi

    # Check if file matches our check patterns
    should_check=false
    for pattern in "${CHECK_PATTERNS[@]}"; do
        if [[ "$file" == *$pattern ]]; then
            should_check=true
            break
        fi
    done

    if [ "$should_check" = false ]; then
        continue
    fi

    # Check for dangerous patterns in this file
    staged_content=$(git show :"$file" 2>/dev/null || true)

    for pattern in "${DANGEROUS_PATTERNS[@]}"; do
        if echo "$staged_content" | grep -iE "$pattern" | grep -v "^[[:space:]]*#"; then
            echo -e "${RED}[BLOCKED] Found potential secret in: $file${NC}"
            echo "  Pattern: $pattern"
            found_issue=true
        fi
    done
done

if [ "$found_issue" = true ]; then
    echo -e "${RED}ERROR: Commit blocked due to potential secrets.${NC}"
    echo "Please remove any hardcoded credentials before committing."
    echo "Use environment variables instead."
    exit 1
fi

echo -e "${GREEN}Security check passed.${NC}"
exit 0
HOOK

# Make executable
chmod +x /opt/lsc/.git/hooks/pre-commit

# Test the hook
echo "Testing pre-commit hook..."
git diff --cached --quiet || true  # Show any staged changes
```

### Action 4: Initial Git Commit

Commit the .gitignore change so all team members get it:

```bash
cd /opt/lsc

# Stage only .gitignore (be careful!)
git add .gitignore

# Verify only .gitignore is staged
git status

# Commit with clear message about why
git commit -m "security: Update .gitignore to prevent credential leaks

- Add patterns to ignore backup files with credentials
- Add .env.backup* pattern
- Add backups directory exclusion
- Prevents accidental commit of sensitive files

CRITICAL: All team members must pull this change immediately"

# Push to remote
git push origin main
```

---

## REMOVE SECRETS FROM GIT HISTORY

### Option A: Using git-filter-repo (RECOMMENDED)

This is the modern, safer approach:

#### Step 1: Install git-filter-repo

```bash
# Install via pip
pip install git-filter-repo

# Or download directly
wget https://raw.githubusercontent.com/newren/git-filter-repo/master/git-filter-repo
chmod +x git-filter-repo
sudo mv git-filter-repo /usr/local/bin/
```

#### Step 2: Create Repository List

Create a file with all sensitive files to remove:

```bash
cat > /tmp/filter-files.txt << 'EOF'
backups/.env.backup.20260127_112452
backups/security-fixes-20260127-112526/.env.backup
backups/security-fixes-20260127-112505/.env.backup
backups/security-fixes-20260127-110600/.env.backup
EOF
```

#### Step 3: Run Filter

```bash
cd /opt/lsc

# Create backup (do this even though we already have one)
cp -r . ../lsc-pre-filter-backup

# Run the filter (THIS REWRITES HISTORY)
git filter-repo --invert-paths --paths-from-file /tmp/filter-files.txt

# This will:
# - Remove those files from ALL commits
# - Update all branch histories
# - Rewrite all commit SHAs
```

#### Step 4: Verify Removal

```bash
# Check that files are gone
git log --all --full-history --name-only | grep "\.env\.backup" || echo "VERIFIED: No .env.backup files in history"

# Check specific secrets don't appear
git log --all -p | grep "wJqDEkgqPDYKOvr07Hwc-wodhwc" || echo "VERIFIED: Database password removed"

# Check repo size is smaller
du -sh /opt/lsc/.git
```

#### Step 5: Force Push (DANGEROUS OPERATION)

```bash
# This is the critical step - point of no return
# All team members MUST follow the "After Force Push" instructions

# Push to all remote branches
git push origin --force --all
git push origin --force --tags

# Verify remote is updated
git ls-remote origin | head -20
```

#### AFTER FORCE PUSH: All Team Members Must Do This

Send this to your entire team:

```
CRITICAL: Repository history has been rewritten to remove credentials.

You MUST perform these steps on your local machine:

1. Backup your work:
   git stash  # Save any uncommitted changes

2. Fetch the rewritten history:
   git fetch origin

3. Hard reset to the new history:
   git reset --hard origin/main

4. Clean up any broken references:
   git clean -fd

5. Verify everything works:
   git log --oneline | head -5
   git status

If you encounter conflicts or issues:
- DO NOT merge or rebase
- Contact DevOps immediately
- Use the backup repository if needed
```

### Option B: Using git filter-branch (ALTERNATIVE)

If git-filter-repo is not available:

```bash
cd /opt/lsc

# Backup first
cp -r . ../lsc-pre-filter-backup

# Remove each file individually
git filter-branch --tree-filter 'rm -f backups/.env.backup.20260127_112452' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-112526/.env.backup' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-112505/.env.backup' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-110600/.env.backup' -- --all

# Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push origin --force --all
git push origin --force --tags
```

---

## FIX HARDCODED SECRETS

### Issue 1: backend/scripts/run_migration.py

**Current (BROKEN):**
```python
os.environ["DATABASE_URL"] = "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library"
os.environ["SECRET_KEY"] = "yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA"
```

**Fixed (SAFE):**
```python
# Require environment variables to be set before running
required_vars = ["DATABASE_URL", "SECRET_KEY"]
missing_vars = [var for var in required_vars if var not in os.environ]

if missing_vars:
    raise RuntimeError(
        f"Required environment variables are not set: {', '.join(missing_vars)}\n"
        f"Please set these before running this script.\n"
        f"Example:\n"
        f"  export DATABASE_URL='postgresql+asyncpg://user:pass@host:port/db'\n"
        f"  export SECRET_KEY='generated-secret-key'\n"
        f"  python scripts/run_migration.py"
    )

# Values will now be read from environment (don't hardcode)
```

**Apply Fix:**
```bash
cat > /opt/lsc/backend/scripts/run_migration.py << 'EOF'
#!/usr/bin/env python3
"""
Run Alembic migration directly
"""
import os
import sys
from pathlib import Path

# Add parent directory to path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

# Require environment variables - no hardcoded credentials!
required_vars = ["DATABASE_URL", "SECRET_KEY"]
missing_vars = [var for var in required_vars if var not in os.environ]

if missing_vars:
    raise RuntimeError(
        f"Required environment variables are not set: {', '.join(missing_vars)}\n"
        f"\nPlease set these before running this script.\n"
        f"\nExample:\n"
        f"  export DATABASE_URL='postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library'\n"
        f"  export SECRET_KEY='your-secret-key-here'\n"
        f"  python scripts/run_migration.py"
    )

# Now run alembic
from alembic.config import Config
from alembic import command

# Get the alembic.ini file
alembic_cfg = Config(str(backend_path / "alembic.ini"))
alembic_cfg.set_main_option("script_location", str(backend_path / "alembic"))

# Run the migration
print("Running migration to add featured and staff picks fields...")
command.upgrade(alembic_cfg, "head")
print("Migration completed successfully!")
EOF
```

### Issue 2: backend/scripts/seed_permissions_and_roles.py

**Current (BROKEN):**
```python
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library")
```

**Fixed (SAFE):**
```python
# Get from environment only - require explicit setting
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL environment variable is required but not set.\n"
        "Please set it before running this script:\n"
        "  export DATABASE_URL='postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library'\n"
        "  python scripts/seed_permissions_and_roles.py"
    )
```

**Apply Fix:**
```bash
# Edit the file to replace the line
# Line 29: Change from:
#   DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library")
# To:

python3 << 'PYEOF'
import re

file_path = "/opt/lsc/backend/scripts/seed_permissions_and_roles.py"

with open(file_path, 'r') as f:
    content = f.read()

# Replace the hardcoded default
old = r'DATABASE_URL = os\.getenv\("DATABASE_URL", "postgresql\+asyncpg://[^"]+"\)'
new = '''# Get from environment - must be explicitly set
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL environment variable is required but not set.\\n"
        "Please set it before running this script:\\n"
        "  export DATABASE_URL='postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library'\\n"
        "  python scripts/seed_permissions_and_roles.py"
    )'''

content = re.sub(old, new, content)

with open(file_path, 'w') as f:
    f.write(content)

print("Fixed hardcoded credentials in seed_permissions_and_roles.py")
PYEOF
```

### Commit These Fixes

```bash
cd /opt/lsc

# Stage the fixes
git add backend/scripts/run_migration.py backend/scripts/seed_permissions_and_roles.py

# Verify only these files are staged
git status

# Commit with descriptive message
git commit -m "security: Remove hardcoded database credentials from scripts

- Remove hardcoded database password from run_migration.py
- Remove hardcoded database password default from seed_permissions_and_roles.py
- Require explicit environment variables to prevent accidental exposure
- Add helpful error messages when credentials are missing

These scripts now fail-safe if proper environment variables are not set."

# Push to remote
git push origin main
```

---

## ROTATE ALL CREDENTIALS

### Step 1: Database Password

```bash
# Connect to PostgreSQL
docker-compose exec database psql -U postgres -d postgres

# Or if not using Docker:
psql -U postgres -h localhost

# In psql, run:
-- Generate a new strong password and update user
ALTER USER lsc WITH PASSWORD 'NEW_STRONG_PASSWORD_123!@#';

-- Verify it works (exit and reconnect)
\q
psql -U lsc -h localhost -d lsc_library -c "SELECT 1;"
```

**Update Production:**
```bash
# Update docker-compose or environment variable
# Edit .env or docker-compose.prod.yml

# Old:
# DATABASE_URL=postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library

# New:
# DATABASE_URL=postgresql+asyncpg://lsc:NEW_STRONG_PASSWORD_123!@#@database:5432/lsc_library

# Restart application services
docker-compose up -d backend
```

### Step 2: Redis Password

```bash
# Connect to Redis
docker-compose exec redis redis-cli

# Or if not using Docker:
redis-cli -h localhost

# In redis-cli:
CONFIG SET requirepass 'NEW_STRONG_REDIS_PASSWORD_456!@#'
CONFIG REWRITE
PING  # Should return PONG

# Exit
exit
```

**Verify New Password:**
```bash
redis-cli -h localhost -a 'NEW_STRONG_REDIS_PASSWORD_456!@#'
PING  # Should return PONG
```

**Update Production:**
```bash
# Edit environment
REDIS_PASSWORD=NEW_STRONG_REDIS_PASSWORD_456!@#
REDIS_URL=redis://:NEW_STRONG_REDIS_PASSWORD_456!@#@redis:6379/0

# Restart application services
docker-compose up -d backend
```

### Step 3: JWT Secret

```bash
# Generate new JWT secret
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
# Output: something like: "m2kQ-nR3p4sT5uV6wX7yZ8aB9cD0eF1gH2iJ3kL4mN5oP6qR7sT8uV9wX0yZ1aB2c"

# Update environment
JWT_SECRET=<generated-secret-above>

# NOTE: This will invalidate all existing JWT tokens
# Users will need to log in again
```

**Update Production:**
```bash
# Edit .env or secrets manager
JWT_SECRET=<new-generated-secret>

# Restart backend
docker-compose up -d backend

# Notify users: "You need to log in again after this maintenance"
```

### Step 4: Application Secret Key

```bash
# Generate new secret key
python3 -c "import secrets; print(secrets.token_urlsafe(64))"

# Update environment
SECRET_KEY=<generated-secret-above>

# This is typically used for session encryption
# Existing sessions may become invalid
```

**Update Production:**
```bash
SECRET_KEY=<new-generated-secret>

# Restart backend
docker-compose up -d backend
```

### Step 5: Store New Credentials Securely

```bash
# NEVER put these in git!

# Option 1: Docker Secrets (Kubernetes-style)
docker secret create db_password - <<< 'NEW_STRONG_PASSWORD_123!@#'
docker secret create redis_password - <<< 'NEW_STRONG_REDIS_PASSWORD_456!@#'

# Option 2: Environment file (must be in .gitignore)
cat > /opt/lsc/.env.production << 'EOF'
DATABASE_URL=postgresql+asyncpg://lsc:NEW_STRONG_PASSWORD_123!@#@database:5432/lsc_library
REDIS_PASSWORD=NEW_STRONG_REDIS_PASSWORD_456!@#
REDIS_URL=redis://:NEW_STRONG_REDIS_PASSWORD_456!@#@redis:6379/0
JWT_SECRET=<new-jwt-secret>
SECRET_KEY=<new-secret-key>
EOF

# Verify in .gitignore
grep ".env.production" /opt/lsc/.gitignore

# Option 3: AWS Secrets Manager
aws secretsmanager create-secret \
    --name lsc/database/password \
    --secret-string 'NEW_STRONG_PASSWORD_123!@#'
```

---

## UPDATE PRODUCTION

### Step 1: Update Docker Compose

```bash
# If using environment variables
docker-compose down
docker-compose up -d

# Or if using Docker secrets:
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

### Step 2: Verify Services

```bash
# Check backend is running
docker-compose logs backend | tail -20

# Check database connectivity
docker-compose exec backend python3 -c "
import os
from sqlalchemy.ext.asyncio import create_async_engine
import asyncio

async def test_db():
    engine = create_async_engine(os.getenv('DATABASE_URL'))
    async with engine.begin() as conn:
        result = await conn.execute('SELECT 1')
        print('Database: OK')

asyncio.run(test_db())
"

# Check Redis connectivity
docker-compose exec backend python3 -c "
import os
import redis
r = redis.Redis.from_url(os.getenv('REDIS_URL'))
print('Pong' if r.ping() else 'Failed')
print('Redis: OK')
"
```

### Step 3: Test JWT Token Generation

```bash
# Try to login and get a token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'

# Should return a token (not an error about secrets)
```

---

## VERIFICATION STEPS

### Verification 1: Git History is Clean

```bash
# Check database password is not in history
git log --all -p | grep -i "wJqDEkgqPDYKOvr07Hwc-wodhwc" && echo "FAIL: Still found" || echo "PASS: Removed"

# Check Redis password is not in history
git log --all -p | grep -i "U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0" && echo "FAIL: Still found" || echo "PASS: Removed"

# Check JWT secret is not in history
git log --all -p | grep -i "p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK" && echo "FAIL: Still found" || echo "PASS: Removed"

# Check for backup files in history
git log --all --full-history --name-only | grep ".env.backup" && echo "FAIL: Backups still there" || echo "PASS: Removed"
```

### Verification 2: No Hardcoded Secrets in Source

```bash
# Check scripts for hardcoded passwords
grep -r "wJqDEkgqPDYKOvr07Hwc-wodhwc" /opt/lsc/backend/scripts/ && echo "FAIL: Found hardcoded" || echo "PASS: None found"

# Check all Python files
grep -r "DATABASE_URL.*=" /opt/lsc/backend/scripts/*.py | grep -v "os.getenv" | grep -v "os.environ" && echo "FAIL: Hardcoded values" || echo "PASS: Using environment"
```

### Verification 3: .gitignore is Correct

```bash
# Check .gitignore
grep "\.env" /opt/lsc/.gitignore
grep "backup" /opt/lsc/.gitignore

# Verify no .env files are tracked
git ls-files | grep "\.env" && echo "FAIL: .env files tracked" || echo "PASS: None tracked"
```

### Verification 4: Pre-commit Hook Works

```bash
# Create a test file with a secret
echo 'DATABASE_URL=postgresql://user:wJqDEkgqPDYKOvr07Hwc-wodhwc@host' > /tmp/test_secret.py

# Try to add it
git add /tmp/test_secret.py
git commit -m "test" && echo "FAIL: Hook allowed secret" || echo "PASS: Hook blocked secret"

# Clean up
git reset HEAD /tmp/test_secret.py
rm /tmp/test_secret.py
```

### Verification 5: Database Credentials Work

```bash
# Test database connection with new password
psql -U lsc -h localhost -d lsc_library -c "SELECT 1;" && echo "Database: OK" || echo "Database: FAILED"

# Test with environment variable
export DATABASE_URL="postgresql://lsc:NEW_PASSWORD@localhost:5432/lsc_library"
python3 backend/scripts/run_migration.py
```

### Verification 6: Services Are Healthy

```bash
# Check backend health
curl -s http://localhost:8000/health | python3 -m json.tool

# Check database connection
docker-compose exec backend python3 -c "from app.db import AsyncSessionLocal; print('DB OK')"

# Check Redis connection
docker-compose exec backend python3 -c "import redis; redis.Redis.from_url('...').ping()"
```

---

## COMMUNICATE CHANGES

### Message to Team

```
Subject: URGENT: Security Incident - Repository History Rewritten

Team,

We identified a critical security issue where production credentials (database passwords, API keys, and secrets) were committed to the repository. We have immediately taken action to remediate this incident.

ACTION ITEMS FOR YOU:

1. All team members MUST perform the following steps IMMEDIATELY:

   git stash                    # Save your work
   git fetch origin
   git reset --hard origin/main
   git clean -fd

2. Understand that:
   - Repository history has been rewritten (all commit SHAs changed)
   - This is a one-time event to protect our security
   - Backup repositories may be out of sync

3. If you have issues:
   - Do NOT try to merge or rebase
   - Contact DevOps immediately
   - We have backup repositories available

WHAT WE FIXED:

- Removed production credentials from git history
- Updated .gitignore to prevent future leaks
- Added pre-commit hooks to catch credential commits
- Rotated all exposed credentials (DB password, Redis auth, JWT secrets)
- Fixed hardcoded secrets in Python scripts

NEXT STEPS:

- All production credentials have been rotated
- You may be logged out - please log in again
- Some background jobs may be queued again due to restart

TIMELINE:

- 2026-01-27: Credentials committed to git (INCIDENT)
- 2026-01-28: Incident discovered and remediated (NOW)
- 2026-01-28: All team members must update local repositories (URGENT)
- 2026-01-28: Production credentials rotated (COMPLETE)

Questions? Contact the security team.
```

### Message to Stakeholders

```
Subject: Security Incident - Credentials Exposed

We identified and remediated a security incident where production credentials were temporarily exposed in our code repository.

Timeline:
- Incident discovered: 2026-01-28
- Action taken: Full remediation completed within 24 hours
- Current status: Secured and monitoring

Impact:
- No customer data was accessed
- We rotated all production credentials proactively
- Repository history has been cleaned

Preventive measures:
- Improved backup file management
- Added automated secret detection
- Enhanced team training on credential handling

Full details available in the security incident report.
```

---

## CHECKLIST: FINAL VERIFICATION

- [ ] Backup repository created: `/secure/incident-response/lsc-backup-before-remediation.tar.gz`
- [ ] .env files moved out of git: `/secure/backup-archives/`
- [ ] .gitignore updated and committed
- [ ] Pre-commit hook installed and tested
- [ ] Git history rewritten to remove .env.backup files
- [ ] Force push completed to origin
- [ ] Team notified of force push requirement
- [ ] Hardcoded secrets removed from `run_migration.py`
- [ ] Hardcoded secrets removed from `seed_permissions_and_roles.py`
- [ ] Database password rotated
- [ ] Redis password rotated
- [ ] JWT secret rotated
- [ ] Application secret key rotated
- [ ] Production environment updated with new credentials
- [ ] Services restarted and verified healthy
- [ ] Database connectivity verified
- [ ] Redis connectivity verified
- [ ] JWT token generation tested
- [ ] Git history verified clean (no secrets found)
- [ ] No hardcoded secrets in source code
- [ ] All team members have reset their local repos
- [ ] Incident documented and archived
- [ ] Stakeholders notified

---

**END OF REMEDIATION GUIDE**
