# LSC Library - Secrets Management

## What Are Secrets?

**Never hardcode or commit:**
- `SECRET_KEY` (JWT signing key)
- `DATABASE_URL` with credentials
- `SENDGRID_API_KEY`
- `SENTRY_DSN`
- AWS credentials
- Any API keys or passwords

---

## Secrets in .env File

### Local Development

```bash
# .env (NOT committed to git)
DATABASE_URL=postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_library
SECRET_KEY=dev-secret-for-testing-only
DEBUG=true
```

### Production

```bash
# .env.production (NEVER committed)
DATABASE_URL=postgresql+asyncpg://lsc:STRONG_PASSWORD@prod-host:5432/lsc_library
SECRET_KEY=LONG_RANDOM_STRING_FROM_secrets.token_urlsafe(32)
DEBUG=false
SENTRY_DSN=https://xxx@sentry.io/yyy
SENDGRID_API_KEY=SG.xxx
```

---

## Secret Generation

### Generate Strong Secrets

```bash
# Generate strong SECRET_KEY (JWT signing)
python -c "import secrets; print(secrets.token_urlsafe(32))"
# Example: GX5JV3c4K9mL_q8B2pR5xYzA6w7tE-fN

# Generate strong database password
python -c "import secrets; print(secrets.token_hex(20))"
# Example: a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6

# Generate strong API key
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### Password Requirements

- Minimum 20 characters
- Mix of letters, numbers, symbols
- No dictionary words
- No repeating patterns
- Generated randomly (not manually typed)

---

## Environment Variables

### File Permissions

```bash
# .env files must be readable only by application user
chmod 600 .env
chmod 600 .env.production

# Verify with:
ls -la .env*
# Should show: -rw------- (not world-readable)

# Set ownership
chown appuser:appuser .env.production
```

### Git Protection

```bash
# Verify in .gitignore
grep "^\.env" .gitignore

# Verify not accidentally committed
git log --all --full-history -- '.env' | head
# Should be empty (no commits)

# Check git history for secrets (on clone)
git log -p | grep -i "SECRET_KEY\|DATABASE_URL"
# Should be empty
```

### .gitignore Patterns

```bash
# Environment files
.env
.env.*
!.env.example

# Backup files
*.backup
*.bak
backups/
backup-*/

# Sensitive data
secrets/
credentials/
*.pem
*.key
*.crt
```

---

## Rotating Secrets

### Database Password Rotation

```bash
# 1. Generate new password
NEW_PWD=$(python -c "import secrets; print(secrets.token_hex(20))")

# 2. Update PostgreSQL user password
psql -U postgres -c "ALTER USER lsc WITH PASSWORD '$NEW_PWD';"

# 3. Update .env.production
# Edit DATABASE_URL with new password

# 4. Restart services (minimal downtime)
docker-compose restart backend

# 5. Verify connection works
docker-compose exec backend python -c "from app.core.database import engine; print('Connected!')"
```

### JWT Secret Rotation (High Impact)

```bash
# This invalidates all existing tokens!
# Only rotate if compromised

# 1. Generate new SECRET_KEY
NEW_SECRET=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

# 2. Update .env.production with new SECRET_KEY
# Note: All users will need to re-login

# 3. Restart backend
docker-compose restart backend

# 4. Log all users out (invalidate sessions)
# All refresh tokens become invalid
```

### API Key Rotation

**SendGrid:**
```bash
# 1. Create new API key in SendGrid dashboard
# https://app.sendgrid.com -> Settings -> API Keys

# 2. Update .env.production with new key
SENDGRID_API_KEY=SG.new_key_here

# 3. Restart services
docker-compose restart backend

# 4. Verify email sending works
# Send test email via admin panel

# 5. Delete old API key in SendGrid
```

**Sentry:**
```bash
# 1. Create new DSN in Sentry dashboard
# https://sentry.io -> Settings -> Projects -> DSN

# 2. Update .env.production
SENTRY_DSN=https://new_dsn@sentry.io/project

# 3. Restart services
docker-compose restart backend

# 4. Test error reporting
# Trigger test error via admin panel

# 5. Disable old DSN in Sentry
```

---

## Secrets in Code

### NEVER Do This

```python
# BAD - Hardcoded secret
SECRET_KEY = "my-secret-key-123"
DATABASE_URL = "postgresql://user:password@localhost/db"
```

### ALWAYS Do This

```python
# GOOD - Environment variable
import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SECRET_KEY: str
    DATABASE_URL: str

    class Config:
        env_file = ".env"

settings = Settings()
```

---

## Compromised Secret Response

### If SECRET_KEY is Compromised

```bash
# 1. Generate new key immediately
NEW_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

# 2. Update .env.production with new key
# All users will be logged out

# 3. Restart services
docker-compose restart backend

# 4. Monitor for unauthorized access
# Review logs for suspicious tokens

# 5. Notify users (if needed)
# "We've updated our security. Please log in again."
```

### If Database Password is Compromised

```bash
# 1. Change database password IMMEDIATELY
ALTER USER lsc WITH PASSWORD 'new_strong_password';

# 2. Update APPLICATION DATABASE_URL
# Edit .env.production

# 3. Restart backend
docker-compose restart backend

# 4. Verify new connections work
docker-compose logs backend | grep "database"

# 5. Audit database access logs
# Check for unauthorized queries
```

### If Sendgrid/Sentry API Key is Compromised

```bash
# 1. Rotate API key in respective service
# https://app.sendgrid.com -> Settings -> API Keys
# https://sentry.io -> Settings -> API Keys

# 2. Update .env.production

# 3. Restart services
docker-compose restart

# 4. Monitor for abuse
# Check Sentry for suspicious submissions
# Check SendGrid for unauthorized email sends

# 5. Review access logs
```

---

## Prevention Measures

### Pre-commit Hook

Install hook to detect secrets before commit:

```bash
# Install pre-commit
pip install pre-commit

# Create .pre-commit-config.yaml
cat > .pre-commit-config.yaml << 'EOF'
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
EOF

# Install hooks
pre-commit install

# Test
pre-commit run --all-files
```

### CI/CD Secret Scanning

```yaml
# .github/workflows/security.yml
name: Security Scan

on: [push, pull_request]

jobs:
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: TruffleHog Scan
        uses: trufflesecurity/trufflehog@v3
        with:
          path: ./
          base: ${{ github.event.repository.default_branch }}
          head: HEAD
```

### Secrets Management Tools

**For Production Deployment:**

**Option 1: AWS Secrets Manager**
```python
import boto3

def get_secret(secret_name):
    client = boto3.client('secretsmanager', region_name='us-east-1')
    response = client.get_secret_value(SecretId=secret_name)
    return response['SecretString']

DATABASE_URL = get_secret('lsc/prod/database_url')
```

**Option 2: HashiCorp Vault**
```python
import hvac

client = hvac.Client(url='https://vault.example.com')
client.auth.approle.login(role_id=ROLE_ID, secret_id=SECRET_ID)

secret = client.secrets.kv.v2.read_secret_version(path='lsc/database')
DATABASE_URL = secret['data']['data']['url']
```

**Option 3: Docker Secrets (Swarm)**
```bash
# Create secret
echo "my_secret_password" | docker secret create db_password -

# Use in docker-compose.yml
services:
  backend:
    secrets:
      - db_password
```

---

## Audit & Compliance

### Regular Audits

**Weekly:**
- Scan codebase for hardcoded secrets
- Review .gitignore patterns
- Check .env file permissions

**Monthly:**
- Review who has access to secrets
- Audit secret rotation dates
- Verify backup encryption

**Quarterly:**
- Rotate all non-critical secrets
- Review secret management practices
- Update team training

**Annually:**
- Rotate all secrets (including critical)
- Full security audit
- Compliance review

### Audit Commands

```bash
# Scan for potential secrets in code
grep -r "password\|secret\|key\|token" app/ --include="*.py" | grep "="

# Check git history for secrets
git log -p | grep -i "password\|secret\|key" | head -20

# Verify .env not in git
git log --all --full-history -- '.env'

# Check file permissions
ls -la | grep ".env"

# Verify .gitignore coverage
git check-ignore -v .env .env.production
```

---

## Emergency Procedures

### If Secrets Are Exposed in Git

**See:** [Incident Response Guide](./incident-response.md)

**Quick Steps:**
1. Remove secrets from repository immediately
2. Rotate all exposed credentials
3. Review access logs for unauthorized use
4. Notify affected parties
5. Document incident and lessons learned

---

**Last Updated:** January 28, 2026
**Maintained by:** LSC Security Team
**Next Review:** April 28, 2026

**See Also:**
- [Security Overview](./overview.md)
- [Security Practices](./practices.md)
- [Incident Response](./incident-response.md)
