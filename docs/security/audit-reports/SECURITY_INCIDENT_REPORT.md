# SECURITY INCIDENT REPORT: EXPOSED PRODUCTION CREDENTIALS

**Report Generated:** 2026-01-28
**Severity Level:** CRITICAL
**Status:** ACTIVE - IMMEDIATE REMEDIATION REQUIRED
**Reporter:** Automated Security Audit

---

## EXECUTIVE SUMMARY

A critical security incident has been identified involving the exposure of **production credentials** in backup files that have been committed to the git repository. Multiple secrets are exposed including:

- Database passwords
- Redis authentication tokens
- JWT signing secrets
- Application secret keys

These credentials appear in:
1. Backup files in the working directory (not yet in git history)
2. Hardcoded secrets in Python scripts (in git history)
3. Git objects from commit 00022544 (dated 2026-01-27)

**Risk Level:** CRITICAL - All production infrastructure is potentially compromised

---

## DETAILED EXPOSURE ANALYSIS

### 1. BACKUP FILES IN WORKING DIRECTORY

**Location:** `/opt/lsc/backups/`

#### Files Containing Secrets:

| File Path | Contents | Exposure Date | Git Status |
|-----------|----------|---|---|
| `backups/.env.backup.20260127_112452` | Full production env vars with all secrets | 2026-01-27 11:24:52 UTC | IN GIT HISTORY |
| `backups/security-fixes-20260127-112526/.env.backup` | Full production env vars with all secrets | 2026-01-27 11:25:26 UTC | IN GIT HISTORY |
| `backups/security-fixes-20260127-112505/.env.backup` | Full production env vars with all secrets | 2026-01-27 11:25:05 UTC | IN GIT HISTORY |
| `backups/security-fixes-20260127-110600/.env.backup` | Full production env vars with all secrets | 2026-01-27 11:06:00 UTC | IN GIT HISTORY |

All files committed in commit: `00022544339321539531b8237f809cec513d46b0`

---

### 2. EXPOSED SECRETS INVENTORY

#### Database Credentials
```
Database URL: postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library
Database User: lsc
Database Password: wJqDEkgqPDYKOvr07Hwc-wodhwc
Database Name: lsc_library
```

#### Redis Credentials
```
Redis Password: U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0
Redis URL: redis://:U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0@redis:6379/0
```

#### Application Secrets
```
SECRET_KEY: IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO
JWT_SECRET: p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK
```

#### Alternative Secrets (in different backup)
```
SECRET_KEY: yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA (older version)
```

---

### 3. HARDCODED SECRETS IN SOURCE CODE

**Files with hardcoded credentials:**

#### File 1: `backend/scripts/run_migration.py` (IN GIT HISTORY)
```python
# Line 14-15
os.environ["DATABASE_URL"] = "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library"
os.environ["SECRET_KEY"] = "yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA"
```

**Impact:** Hardcoded database password and application secret in source code
**Severity:** CRITICAL
**Git Status:** Currently in repository (not yet in git history but needs removal)

#### File 2: `backend/scripts/seed_permissions_and_roles.py` (IN GIT HISTORY)
```python
# Line 29
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library")
```

**Impact:** Hardcoded database password in default value
**Severity:** CRITICAL
**Git Status:** Currently in repository (not yet in git history but needs removal)

---

### 4. GIT HISTORY ANALYSIS

**Commit with exposed secrets:**
- Hash: `00022544339321539531b8237f809cec513d46b0`
- Author: root
- Date: 2026-01-27 12:25:24 UTC
- Message: "feat: Comprehensive security fixes, performance improvements, and monitoring"
- Changes: Added 4 backup files with .env contents

**Git Objects to Remove:**
```
b8e172937ab118d18f0c9a9294c6a19a4b0ad60d - backups/.env.backup.20260127_112452
6c5eb23c011036af5515f3d3cbbfe2d454f89622 - backups/.env.example.backup.20260127_112452
```

**Exposure Duration:** ~24 hours (discovered 2026-01-28)

---

### 5. .GITIGNORE STATUS

**File:** `/opt/lsc/.gitignore`

**Current Entries:**
```
# Environment files with secrets
.env.prod
.env.production
.env.production.secure
.env.staging
monitoring/.env.monitoring
```

**Missing Entries:**
- `backups/.env*` - Backup files containing secrets
- `backups/*/.env*` - Nested backup directories
- `*.backup` - Generic backup files
- `.env.backup*` - Backup file pattern

**Assessment:** .gitignore is INCOMPLETE and does not protect backup files

---

## RISK ASSESSMENT

### Affected Systems
1. PostgreSQL Database - Direct access compromised
2. Redis Cache - Authentication compromised
3. JWT Token Signing - Auth bypass possible
4. Session Management - Compromise possible

### Attack Vectors
- Direct database connection and data exfiltration
- Cache poisoning attacks
- Forged JWT tokens for authentication bypass
- Session hijacking

### Likelihood of Compromise
- If repository is public: CRITICAL (assumed compromised)
- If repository is private with limited access: MEDIUM
- If repository access is strictly controlled: LOW

### Data at Risk
- All patron records (PII)
- Circulation history
- Fine/payment information
- User authentication data
- System configuration

---

## REMEDIATION PLAN

### PHASE 1: IMMEDIATE ACTIONS (Within 24 Hours)

#### Step 1.1: Secure Current Working Directory
```bash
# Move sensitive backup files to secure location (NOT in git)
mkdir -p /secure/backup-archives
chmod 700 /secure/backup-archives
mv /opt/lsc/backups/.env.backup.* /secure/backup-archives/
mv /opt/lsc/backups/security-fixes-*/.env* /secure/backup-archives/
```

#### Step 1.2: Update .gitignore
Add the following lines to `/opt/lsc/.gitignore`:

```
# Backup files containing credentials
backups/.env*
backups/**/.env*
*.env.backup*
.env.backup*
```

#### Step 1.3: Prevent Future Commits
```bash
# Add git pre-commit hook to prevent credential commits
cat > /opt/lsc/.git/hooks/pre-commit << 'EOF'
#!/bin/bash
# Prevent committing .env files and backup files
if git diff --cached --name-only | grep -qE '\.env|\.backup|backups/'; then
    echo "ERROR: Attempting to commit sensitive files:"
    echo "  .env files, backups, or .backup files"
    echo "Use .gitignore or git rm --cached to remove these files"
    exit 1
fi
EOF
chmod +x /opt/lsc/.git/hooks/pre-commit
```

### PHASE 2: REMOVE FROM GIT HISTORY (Within 1 Week)

#### Option A: Using git-filter-repo (RECOMMENDED)
```bash
# Install git-filter-repo if not available
pip install git-filter-repo

cd /opt/lsc

# Create backup of current repository
cp -r . ../lsc-backup-before-filter

# Remove sensitive files from ALL commits
git filter-repo --invert-paths --path backups/.env.backup.20260127_112452
git filter-repo --invert-paths --path 'backups/security-fixes-20260127-110600/.env.backup'
git filter-repo --invert-paths --path 'backups/security-fixes-20260127-112505/.env.backup'
git filter-repo --invert-paths --path 'backups/security-fixes-20260127-112526/.env.backup'

# Force push to origin (ALL collaborators must pull with 'git reset --hard')
git push origin --force --all
```

#### Option B: Using git filter-branch (Alternative)
```bash
cd /opt/lsc

# Create backup
cp -r . ../lsc-backup-before-filter

# Remove files from history
git filter-branch --tree-filter 'rm -f backups/.env.backup.20260127_112452' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-110600/.env.backup' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-112505/.env.backup' -- --all
git filter-branch --tree-filter 'rm -f backups/security-fixes-20260127-112526/.env.backup' -- --all

# Clean reflog
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push origin --force --all
```

**CRITICAL NOTE:** After removing from git history, ALL team members must:
```bash
git reset --hard origin/main
git clean -fd
```

#### Verify Removal
```bash
# Confirm secrets no longer in history
git log --all -p | grep -i "wJqDEkgqPDYKOvr07Hwc-wodhwc" || echo "CONFIRMED: Database password no longer in history"

# Check git objects (should be empty)
git rev-list --all --objects | grep -E "\.env\.backup|security-fixes.*\.env" || echo "CONFIRMED: No backup env files in git"
```

### PHASE 3: FIX HARDCODED SECRETS IN SOURCE CODE (Immediate)

#### File 1: `/opt/lsc/backend/scripts/run_migration.py`

**Current Code:**
```python
os.environ["DATABASE_URL"] = "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library"
os.environ["SECRET_KEY"] = "yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA"
```

**Fixed Code:**
```python
# Use environment variables - these MUST be set before running this script
if "DATABASE_URL" not in os.environ:
    raise RuntimeError(
        "DATABASE_URL environment variable is required. "
        "Set it before running this migration script."
    )
if "SECRET_KEY" not in os.environ:
    raise RuntimeError(
        "SECRET_KEY environment variable is required. "
        "Set it before running this migration script."
    )

# Values will be read from environment
```

#### File 2: `/opt/lsc/backend/scripts/seed_permissions_and_roles.py`

**Current Code:**
```python
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library")
```

**Fixed Code:**
```python
# Get database URL from environment - must be explicitly provided
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL environment variable is required but not set. "
        "Please set it before running this script:\n"
        "  export DATABASE_URL='postgresql+asyncpg://user:pass@host:port/dbname'"
    )
```

---

### PHASE 4: SECRETS ROTATION (Immediate)

**All exposed secrets MUST be rotated immediately:**

#### Database Password Rotation
```bash
# Connect to PostgreSQL as admin
psql -U postgres -h database

# Change the lsc user password
ALTER USER lsc WITH PASSWORD 'NEW_STRONG_PASSWORD_HERE';
ALTER DATABASE lsc_library OWNER TO lsc;

# Test new connection
psql -U lsc -h database -d lsc_library -c "SELECT 1;"
```

Update in production:
- Environment variable: `DATABASE_URL`
- Docker compose secret
- Any documentation or deploy scripts

#### Redis Password Rotation
```bash
# Connect to Redis CLI
redis-cli

# Set new password
CONFIG SET requirepass "NEW_STRONG_REDIS_PASSWORD_HERE"

# Verify
AUTH "NEW_STRONG_REDIS_PASSWORD_HERE"
PING  # Should return PONG

# Update Redis configuration for persistence
CONFIG REWRITE
```

Update in production:
- Environment variable: `REDIS_PASSWORD`
- Environment variable: `REDIS_URL`

#### JWT Secret Rotation
```bash
# This requires coordination - existing tokens will become invalid
# Generate new secret
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

Update in production:
- Environment variable: `JWT_SECRET`
- Plan user re-authentication

#### Application Secret Key Rotation
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

Update in production:
- Environment variable: `SECRET_KEY`

---

### PHASE 5: MONITORING & DETECTION (Within 1 Week)

#### Git Commit Hook to Prevent Future Leaks
```bash
# Install detection script
cat > /opt/lsc/.git/hooks/pre-commit << 'EOF'
#!/bin/bash

# Patterns to detect
PATTERNS=(
    "DATABASE_URL.*password"
    "REDIS_PASSWORD"
    "JWT_SECRET"
    "SECRET_KEY"
    "db_password"
    "api_key"
    "private_key"
    "AWS_SECRET"
)

# Check staged files
for pattern in "${PATTERNS[@]}"; do
    if git diff --cached | grep -iE "=$pattern" | grep -vE "^#.*="; then
        echo "ERROR: Potential secret detected: $pattern"
        exit 1
    fi
done

exit 0
EOF
chmod +x /opt/lsc/.git/hooks/pre-commit
```

#### Automated Secret Scanning
```bash
# Install gitleaks for secret detection
# https://github.com/gitleaks/gitleaks

gitleaks detect --verbose --report-path ./gitleaks-report.json
```

---

## SECURITY HARDENING RECOMMENDATIONS

### 1. Backup File Management
- Move backup files outside of git repository
- Use `/opt/lsc-backups/` directory (git-ignored)
- Encrypt backup files with GPG or similar
- Rotate backup encryption keys monthly

### 2. Environment File Best Practices
```
DO:
- Use environment variables (process env, .env files with .gitignore)
- Use secrets management tools (Vault, AWS Secrets Manager, Docker Secrets)
- Rotate credentials regularly (monthly)
- Use strong, random credentials
- Enable audit logging for credential access

DON'T:
- Commit .env files to git
- Hardcode secrets in source code
- Use default credentials in production
- Share credentials in Slack, email, or documentation
- Store credentials in comments
```

### 3. Git Repository Security
```bash
# Update .gitignore to be comprehensive
cat >> /opt/lsc/.gitignore << 'EOF'

# Environment and secrets
.env
.env.*.local
.env.backup*
*.backup

# Backup directories
backups/
/backups/

# Editor secrets
.vscode/settings.local.json
.idea/credentials.json

# AWS credentials
~/.aws/credentials
.aws/credentials

# GCP credentials
.gcp_credentials.json
google-cloud-key.json
EOF

# Add global .gitignore excludes at user level
git config --global core.excludesfile ~/.gitignore_global
```

### 4. Production Deployment Security
- Use Docker secrets for password management
- Use AWS Secrets Manager / HashiCorp Vault
- Implement secret rotation in CI/CD pipeline
- Never output secrets in logs
- Use separate credentials for dev/staging/prod

### 5. Audit and Monitoring
- Enable git commit signing (GPG)
- Implement branch protection rules
- Require code review for sensitive changes
- Log all access to production secrets
- Set up alerts for suspicious commits

---

## COMPLIANCE NOTES

### GDPR Compliance
- Personal data of patrons may have been exposed
- Notification timeline: 72 hours from discovery
- Document breach in incident log
- Provide notification to affected individuals

### PCI DSS (if processing payments)
- If payment card data is in backups: PCI breach
- Incident response: Immediate notification required
- Forensic investigation needed

---

## VERIFICATION CHECKLIST

After implementing remediation:

- [ ] Backup files removed from working directory
- [ ] .gitignore updated with backup patterns
- [ ] Hardcoded secrets removed from source code
- [ ] Git history cleaned (filter-repo/filter-branch executed)
- [ ] Remote repository updated with cleaned history
- [ ] All team members performed `git reset --hard`
- [ ] Database password rotated and verified
- [ ] Redis password rotated and verified
- [ ] JWT secret rotated and verified
- [ ] Application secret key rotated and verified
- [ ] Pre-commit hook installed and tested
- [ ] No secrets found in: `git log --all -p`
- [ ] No backup files in git objects: `git rev-list --all`
- [ ] Production environment variables updated
- [ ] Docker compose secrets updated
- [ ] CI/CD secrets updated
- [ ] Incident documented and logged
- [ ] Team notified of changes
- [ ] Monitoring alerts configured

---

## CONTACT & ESCALATION

**Report prepared for:** Security team
**Requires approval from:** DevOps/Infrastructure lead, Security lead
**Implementation deadline:** Immediate (within 24 hours)

---

## APPENDIX A: COMMAND REFERENCE

### Quick Reference Commands

```bash
# View all files in git history with "password" or "secret"
git log --all -p --all-match -S "password" | head -100

# Find all .env files ever committed
git log --all --full-history --name-only -- '*.env*' | sort | uniq

# Check size of git repository
du -sh /opt/lsc/.git

# Look for secrets in staging area
git diff --cached | grep -iE "password|secret|key|token"

# List all commits touching backup directory
git log --all --oneline -- "backups/"
```

### Verification Script

```bash
#!/bin/bash
# verify-no-secrets.sh

echo "Checking for exposed secrets in git history..."

secrets=(
    "wJqDEkgqPDYKOvr07Hwc-wodhwc"
    "U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0"
    "IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO"
    "p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK"
)

found_count=0
for secret in "${secrets[@]}"; do
    if git log --all -p | grep -q "$secret"; then
        echo "FOUND: $secret"
        ((found_count++))
    fi
done

if [ $found_count -eq 0 ]; then
    echo "✓ All checked secrets successfully removed from history"
else
    echo "✗ $found_count secrets still found in git history"
    exit 1
fi
```

---

**END OF REPORT**
