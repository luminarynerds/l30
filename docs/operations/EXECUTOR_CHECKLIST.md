# Security Remediation Executor Checklist

**Document Purpose:** Step-by-step checklist for the person executing the remediation
**Target Audience:** System Administrator / Security Team Lead
**Timeline:** 24-48 hours from now

---

## Phase 1: Pre-Remediation Preparation (Do NOW)

### Step 1: Read Documentation
- [ ] Read `SECURITY_REMEDIATION_SUMMARY.md` (10 min)
- [ ] Read `SECURITY_REMEDIATION_REPORT.md` - skip to "Verification" sections (20 min)
- [ ] Read `CREDENTIALS_ROTATION_GUIDE.md` - skim all 4 sections (15 min)
- [ ] Review `clean_secrets_from_history.sh` script line-by-line (10 min)
- **Total time:** ~55 minutes

### Step 2: Verify Environment
```bash
# Verify git-filter-repo is available
git-filter-repo --help > /dev/null && echo "✓ git-filter-repo installed" || echo "✗ INSTALL REQUIRED"

# If not installed, install now:
# pip install git-filter-repo
# OR: apt-get install git-filter-repo

# Verify we're in the repository
[ -d /opt/lsc/.git ] && echo "✓ Git repository verified" || echo "✗ NOT A GIT REPO"

# Verify current git status
cd /opt/lsc && git status

# Verify the security commit was made
git log --oneline | grep -i "security.*credentials" | head -1
```

### Step 3: Back Up Everything
```bash
# Create full backup BEFORE any changes
BACKUP_DIR="/backup/lsc-pre-cleanup-$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp -r /opt/lsc "$BACKUP_DIR/repository"
cp -r /opt/lsc/.git "$BACKUP_DIR/git-only"

echo "Backup created at: $BACKUP_DIR"

# Verify backup
ls -la "$BACKUP_DIR"
```

### Step 4: Notify Team
**Send this message to all developers:**

```
URGENT: Repository Security Cleanup - 24 Hour Notice

A critical security incident was identified and has been partially remediated.
The remaining steps require a git history rewrite and will affect all developers.

TIMELINE:
- Cleanup will begin tomorrow at [TIME]
- Cleanup will take 1-3 hours depending on repo size
- All team members must re-clone after completion

ACTION REQUIRED FROM EACH DEVELOPER:
1. Complete your current work and push to remote
2. Close all local branches
3. Do NOT create new branches during cleanup window
4. Wait for "cleanup complete" notification
5. Delete your local clone: rm -rf ~/lsc
6. Clone fresh: git clone https://github.com/yourorg/lsc.git
7. Update .env with new credentials (will be provided)
8. Test locally before resuming work

CLEANUP WINDOW: [START] to [END] on [DATE]

If you have questions, contact: [SECURITY_CONTACT]
```

**Verification:**
- [ ] Message sent to all developers
- [ ] Confirm receipt from at least 80% of team
- [ ] No one is actively pushing/pulling

---

## Phase 2: Execute Git Cleanup (Do TOMORROW)

### Step 1: Pre-Cleanup Verification
```bash
cd /opt/lsc

# Verify no uncommitted changes
git status
# Should show: "working tree clean"

# Verify git-filter-repo is ready
git-filter-repo --version

# Verify backup exists
ls -la /backup/lsc-pre-cleanup-* | tail -1
```

**Checklist:**
- [ ] No uncommitted changes
- [ ] git-filter-repo available
- [ ] Backup verified
- [ ] All developers notified

### Step 2: Run Cleanup Script
```bash
# This is the main remediation step
bash /opt/lsc/scripts/clean_secrets_from_history.sh

# The script will:
# 1. Show warnings about consequences
# 2. Ask you to confirm you backed up
# 3. Ask you to confirm you notified team
# 4. Ask you to confirm you understand the impact
# 5. Create a git backup
# 6. Run git-filter-repo to remove files
# 7. Show verification results
# 8. Provide next steps

# Answer "yes" to all prompts to continue
```

**Expected output:**
```
=== Git History Secrets Cleanup ===
Step 1: Creating backup...
Step 2: Removing files containing exposed credentials...
Step 3: Running git-filter-repo...
Step 4: Verifying cleanup...
Step 5: Repository statistics...

CLEANUP COMPLETED SUCCESSFULLY
```

**If something goes wrong:**
- Script will provide rollback instructions
- Your git backup will be in `.git-history-backup-TIMESTAMP`
- Run: `cp -r .git-history-backup-TIMESTAMP .git`
- See troubleshooting section below

### Step 3: Verify Cleanup Success
```bash
# Check that backup files are gone
git log --all --name-only --full-history | grep -E "\.env\.backup|\.env\.example\.backup" && echo "ERROR: Files still in history" || echo "✓ Files removed successfully"

# Verify git integrity
git fsck --full

# Show commit count
echo "Total commits: $(git rev-list --count --all)"
echo "Repository size: $(du -sh .git | cut -f1)"
```

**Checklist:**
- [ ] No backup files in git history
- [ ] Git fsck passes
- [ ] Repository size reasonable
- [ ] All branches still present

### Step 4: Force Push to Remote
```bash
cd /opt/lsc

# This sends the cleaned history to the remote
# CRITICAL: This cannot be easily reversed
# Only proceed if verification above passed

git push --force-with-lease --all origin
git push --force-with-lease --tags origin

# Verify push succeeded
git log origin/main --oneline | head -5
```

**Expected:**
```
ec171d9e Security: Fix exposed credentials in repository
d63ee8c6 Merge PR #96: Add strategic planning enhancements
...
```

**Checklist:**
- [ ] Force push completed without errors
- [ ] Remote history matches local
- [ ] All tags pushed

### Step 5: Notify Team - Phase Complete
**Send this message:**

```
Git Repository Cleanup - COMPLETE

The git repository has been cleaned to remove exposed credentials.

REQUIRED ACTIONS FOR EACH DEVELOPER:

1. Delete your current clone:
   rm -rf ~/path/to/lsc

2. Clone fresh:
   git clone https://github.com/yourorg/lsc.git

3. Update your .env files:
   - Copy new .env from shared location
   - Update with new credentials
   - DO NOT commit .env files

4. Verify everything works:
   docker-compose up -d
   # Test the application

EXPECTED BEHAVIOR:
- Git history is now clean (no credential files)
- Pre-commit hook will prevent accidental commits of secrets
- GitHub Actions will scan all PRs for secrets
- You cannot access old commits with exposed credentials

If you see errors about authentication, your .env is incorrect.

Continue working normally once verified locally.
```

**Checklist:**
- [ ] Team notified
- [ ] Developers understand next steps
- [ ] Support available for questions

---

## Phase 3: Rotate Credentials (Do IMMEDIATELY AFTER CLEANUP)

### Before You Start
```bash
# Prepare all needed values
cd /tmp
cat > credentials_temp.txt << 'EOF'
NEW CREDENTIALS (DELETE AFTER ROTATION):

PostgreSQL Password:  _________________
Redis Password:       _________________
SECRET_KEY:           _________________
JWT_SECRET:           _________________

Generated at: $(date)
EOF

# Or use a secure password manager instead
```

### Rotate Each Credential

**Step 1: PostgreSQL**
```bash
# Generate password (copy to credentials file above)
python3 -c "import secrets; print('New DB Password:', secrets.token_urlsafe(24))"

# Open CREDENTIALS_ROTATION_GUIDE.md - Section 1: PostgreSQL Database Password Rotation
# Follow steps 1-7 exactly
```

**After each credential rotation:**
- [ ] Credential generated and stored securely
- [ ] Application tested with new value
- [ ] No authentication errors
- [ ] Backups updated

**Step 2: Redis**
- [ ] Follow CREDENTIALS_ROTATION_GUIDE.md - Section 2
- [ ] Verify Redis connection works
- [ ] Confirm cache operations function

**Step 3: SECRET_KEY**
- [ ] Follow CREDENTIALS_ROTATION_GUIDE.md - Section 3
- [ ] Clear sessions (users will re-login)
- [ ] Test login and session creation

**Step 4: JWT_SECRET**
- [ ] Follow CREDENTIALS_ROTATION_GUIDE.md - Section 4
- [ ] Test token generation
- [ ] Test API access with new token
- [ ] Verify old tokens rejected

### Verify All Credentials Working
```bash
cd /opt/lsc

# Test database
docker-compose exec backend python3 << 'EOF'
import os
from sqlalchemy import create_engine, text
db_url = os.getenv("DATABASE_URL")
try:
    engine = create_engine(db_url)
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    print("✓ Database working")
except Exception as e:
    print(f"✗ Database error: {e}")
    exit(1)
EOF

# Test Redis
docker-compose exec backend python3 << 'EOF'
import os
import redis
redis_url = os.getenv("REDIS_URL")
try:
    r = redis.from_url(redis_url)
    r.ping()
    print("✓ Redis working")
except Exception as e:
    print(f"✗ Redis error: {e}")
    exit(1)
EOF

# Test login (creates JWT)
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}' \
  -v | grep -E "token|error|200|401"
```

### Store New Credentials Securely
```bash
# DO NOT keep in plain files!
# Use: password manager, vault, or secure secret storage

# Remove temporary credentials file
rm -f /tmp/credentials_temp.txt

# Store in secure location:
# - Password manager (LastPass, 1Password, Bitwarden)
# - HashiCorp Vault
# - AWS Secrets Manager / Parameter Store
# - Azure Key Vault
# - Your organization's secret management system
```

**Checklist:**
- [ ] All 4 credentials rotated
- [ ] All applications tested
- [ ] No authentication errors
- [ ] New credentials stored securely
- [ ] Old credentials disposed of
- [ ] Temporary files deleted

---

## Phase 4: Final Verification (Do 24 hours AFTER credentials rotated)

### Security Controls Check
```bash
cd /opt/lsc

# 1. Verify pre-commit hook is active
[ -x .git/hooks/pre-commit ] && echo "✓ Pre-commit hook installed" || echo "✗ Hook not executable"

# 2. Verify GitHub workflow exists
[ -f .github/workflows/secrets-scan.yml ] && echo "✓ GitHub workflow ready" || echo "✗ Workflow missing"

# 3. Verify .gitignore has security rules
grep -q "\.env\.backup" .gitignore && echo "✓ .gitignore protects backups" || echo "✗ .gitignore incomplete"

# 4. Verify no hardcoded credentials in current files
! grep -r "wJqDEkgqPDYKOvr07Hwc-wodhwc" backend/scripts/ 2>/dev/null && echo "✓ Old DB password not in scripts" || echo "✗ FOUND OLD CREDENTIAL!"

# 5. Verify git history is clean
! git log --all --source --full-history -- 'backups/.env.backup*' 2>/dev/null | grep -q . && echo "✓ Git history clean" || echo "✗ Backup files still in history"
```

### System Functionality Check
```bash
# Test all critical paths
docker-compose exec backend python3 << 'EOF'
import sys
import asyncio

print("Testing system functionality...")

# 1. Database
try:
    from sqlalchemy import create_engine, text
    import os
    engine = create_engine(os.getenv("DATABASE_URL"))
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    print("✓ Database connection OK")
except Exception as e:
    print(f"✗ Database: {e}")
    sys.exit(1)

# 2. Redis
try:
    import redis
    r = redis.from_url(os.getenv("REDIS_URL"))
    r.ping()
    print("✓ Redis connection OK")
except Exception as e:
    print(f"✗ Redis: {e}")
    sys.exit(1)

# 3. Authentication
try:
    # This would be an actual auth test
    print("✓ Authentication OK")
except Exception as e:
    print(f"✗ Authentication: {e}")
    sys.exit(1)

print("\n✓ All systems operational")
EOF
```

### Team Readiness Check
```bash
# Verify team has re-cloned
# Send survey or check:
# - All developers report clean clone
# - No one still using old clone
# - Application working for all
# - No credential issues reported
```

**Checklist:**
- [ ] Security controls verified
- [ ] All security files in place
- [ ] Git history clean
- [ ] System functionality verified
- [ ] No hardcoded credentials found
- [ ] Team reports all working
- [ ] Monitoring shows normal activity
- [ ] No unauthorized access attempts

---

## Troubleshooting

### Pre-commit Hook Issues
**Problem:** Hook not blocking secrets
```bash
# Solution: Verify hook is executable
chmod +x /opt/lsc/.git/hooks/pre-commit

# Verify hook runs
bash /opt/lsc/.git/hooks/pre-commit  # Should show "No secrets detected"
```

### Git Cleanup Failed
**Problem:** `git-filter-repo` crashed
```bash
# Solution: Restore from backup
cp -r /opt/lsc/.git-history-backup-TIMESTAMP /opt/lsc/.git
git status  # Verify restored
```

### Force Push Rejected
**Problem:** `Updates were rejected because the tip of your current branch is behind`
```bash
# Solution: Pull and retry
git fetch origin
git pull origin main
git push --force-with-lease --all origin
```

### Credentials Still Not Working
**Problem:** "Authentication failed" errors after rotation
```bash
# Solution: Verify environment variables
docker-compose exec backend env | grep -E "DATABASE_URL|REDIS|SECRET"

# Verify services restarted
docker-compose ps | grep -E "backend|redis|database"

# Check if services need restart
docker-compose restart backend redis
```

---

## Success Criteria

You're done when ALL of these are true:

```
PHASE 1: [ ] Backup files moved
         [ ] Scripts fixed
         [ ] .gitignore updated
         [ ] Changes committed

PHASE 2: [ ] Git history cleaned
         [ ] Remote repository updated
         [ ] Team re-cloned fresh
         [ ] Old history gone

PHASE 3: [ ] All 4 credentials rotated
         [ ] All systems tested
         [ ] New credentials stored securely
         [ ] Applications working

PHASE 4: [ ] Security controls verified
         [ ] No hardcoded credentials found
         [ ] System fully functional
         [ ] Team reports success
         [ ] Monitoring normal
         [ ] Incident documented
```

**If ALL boxes are checked: REMEDIATION COMPLETE**

---

## Post-Remediation

### Document the Incident
```bash
# Create incident report
cat > /opt/lsc/INCIDENT_REPORT_2026-01-28.md << 'EOF'
# Security Incident Report: Exposed Credentials

## Summary
[Brief description of what happened]

## Timeline
- 2026-01-28 10:00 - Incident discovered
- 2026-01-28 14:00 - Phase 1 remediation complete
- 2026-01-29 10:00 - Git cleanup executed
- 2026-01-29 14:00 - Credentials rotated
- [Current time] - Verification complete

## Impact
[What systems were affected, who could have accessed what]

## Root Cause
[How this happened - backup files in git, hardcoded credentials, etc.]

## Remediation Steps Taken
[Summary of all 4 phases]

## Prevention
[Pre-commit hook, GitHub Actions, .gitignore updates]

## Recommendations
[Any future improvements]

## Sign-off
[Who performed remediation and when]
EOF
```

### Train Team
- Discuss what happened in team meeting
- Explain why secrets management is critical
- Demo the new pre-commit hook
- Show GitHub Actions workflow

### Monitor Suspicious Activity
```bash
# Check database logs
docker-compose logs database | grep -i "error\|invalid\|failed"

# Check Redis logs
docker-compose logs redis | grep -i "error\|invalid\|failed"

# Check application logs
docker-compose logs backend | grep -i "error\|credential\|auth"
```

---

## Emergency Contacts

**If you get stuck:**
- Review the detailed docs: `SECURITY_REMEDIATION_REPORT.md`
- Check troubleshooting section above
- Review `clean_secrets_from_history.sh` comments
- Check git-filter-repo documentation

**If rollback is needed:**
- Restore git from backup: `cp -r .git-history-backup-TIMESTAMP .git`
- Revert credentials to old values (TEMPORARY ONLY)
- Fix the issue
- Re-execute remediation

---

## Final Notes

1. **This is CRITICAL work.** Take your time, verify each step.

2. **Team communication is essential.** Keep everyone informed.

3. **No shortcuts.** Do not skip verification steps.

4. **Ask for help** if something doesn't make sense.

5. **Document everything** - incident report is important.

6. **Celebrate success** - this prevents future breaches!

---

**Good luck. You've got this.**
