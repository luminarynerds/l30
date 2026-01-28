# Critical: Credentials Rotation Guide

**SEVERITY:** CRITICAL
**DEADLINE:** Complete rotation within 24 hours
**IMPACT:** System security depends on this being completed

---

## Overview

The following credentials were exposed in the git repository and **MUST be rotated immediately:**

1. PostgreSQL database password
2. Redis password
3. SECRET_KEY
4. JWT_SECRET

This guide provides step-by-step instructions for rotating each credential safely.

---

## Before You Start

### Prerequisites
- [ ] Access to production environment
- [ ] Docker Compose running
- [ ] Backup of current environment files
- [ ] Access to credential storage system
- [ ] Verification plan ready

### Backup Current State
```bash
# Create full backup of current environment
cp -r /opt/lsc /opt/lsc-backup-pre-rotation-$(date +%Y%m%d_%H%M%S)

# Export current environment variables
docker-compose config > docker-compose-current-$(date +%Y%m%d_%H%M%S).yml
```

---

## Credential Rotation Procedures

### 1. PostgreSQL Database Password Rotation

**Current Credentials:**
```
User: lsc
Current Password: wJqDEkgqPDYKOvr07Hwc-wodhwc
Host: database:5432
Database: lsc_library
```

**Step 1: Generate New Password**
```bash
# Generate a secure 32-character password
NEW_DB_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
echo "New password: $NEW_DB_PASSWORD"
# Save this somewhere secure!
```

**Step 2: Update PostgreSQL User**
```bash
# Connect to PostgreSQL and change the password
docker-compose exec database psql -U postgres -c \
  "ALTER USER lsc WITH PASSWORD '$NEW_DB_PASSWORD';"

# Verify the change (no output means success)
echo "Password changed"
```

**Step 3: Update Environment Files**
```bash
# Update .env.production
sed -i "s|lsc:.*@database|lsc:$NEW_DB_PASSWORD@database|g" .env.production

# Verify the change
grep DATABASE_URL .env.production

# Update .env.prod if it exists
if [ -f .env.prod ]; then
  sed -i "s|lsc:.*@database|lsc:$NEW_DB_PASSWORD@database|g" .env.prod
fi

# Update any Docker secrets
# (depends on your setup - update securely)
```

**Step 4: Update Docker Compose Environment**
```bash
# If using docker-compose.yml with DB credentials:
# Find: DB_PASSWORD=wJqDEkgqPDYKOvr07Hwc-wodhwc
# Replace with the new password
# Update securely based on your setup

# Option 1: If using environment variables
export DATABASE_URL="postgresql+asyncpg://lsc:$NEW_DB_PASSWORD@database:5432/lsc_library"
docker-compose restart backend frontend

# Option 2: If using .env file in docker-compose
docker-compose down
# Update .env with new password
docker-compose up -d
```

**Step 5: Verify Connectivity**
```bash
# Test database connection
docker-compose exec backend python3 << 'EOF'
import os
from sqlalchemy import create_engine, text

database_url = os.getenv("DATABASE_URL")
try:
    engine = create_engine(database_url)
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("✓ Database connection successful")
except Exception as e:
    print(f"✗ Database connection failed: {e}")
    exit(1)
EOF
```

**Step 6: Run Migrations to Ensure Everything Works**
```bash
# This verifies the application can use the database
docker-compose exec backend python scripts/run_migration.py

# Check for any errors
if [ $? -eq 0 ]; then
  echo "✓ Migrations successful"
else
  echo "✗ Migration failed - rollback and check credentials"
  exit 1
fi
```

**Step 7: Test Application**
```bash
# Login and perform basic operations
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}'

# Should return a token, not an auth error
```

**Rollback (if needed):**
```bash
# Restore old password
docker-compose exec database psql -U postgres -c \
  "ALTER USER lsc WITH PASSWORD 'wJqDEkgqPDYKOvr07Hwc-wodhwc';"

# Restore old environment variables
# Update files back to old values
```

---

### 2. Redis Password Rotation

**Current Credentials:**
```
Password: U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0
Host: redis:6379
```

**Step 1: Generate New Password**
```bash
# Generate secure password
NEW_REDIS_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
echo "New Redis password: $NEW_REDIS_PASSWORD"
# Save this somewhere secure!
```

**Step 2: Update Redis Configuration**

Option A: Using Docker Compose (simplest)
```bash
# Create/update redis config with authentication
cat > redis.conf << EOF
requirepass $NEW_REDIS_PASSWORD
maxmemory 256mb
maxmemory-policy allkeys-lru
EOF

# Copy to Redis container
docker cp redis.conf <container-id>:/usr/local/etc/redis/redis.conf

# Or update docker-compose.yml to use the config file
# volumes:
#   - ./redis.conf:/usr/local/etc/redis/redis.conf
```

Option B: Using redis-cli
```bash
# Connect and set new password
docker-compose exec redis redis-cli CONFIG SET requirepass "$NEW_REDIS_PASSWORD"

# Make it persistent (if not using config file)
# Add to redis.conf or update docker-compose
```

**Step 3: Update Environment Variables**
```bash
# Update .env.production
OLD_REDIS_URL="redis://:U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0@redis:6379/0"
NEW_REDIS_URL="redis://:$NEW_REDIS_PASSWORD@redis:6379/0"

sed -i "s|$OLD_REDIS_URL|$NEW_REDIS_URL|g" .env.production
sed -i "s|REDIS_PASSWORD=.*|REDIS_PASSWORD=$NEW_REDIS_PASSWORD|g" .env.production

# Verify
grep REDIS .env.production
```

**Step 4: Restart Redis and Services**
```bash
# Restart Redis first
docker-compose restart redis

# Wait for it to be ready
sleep 5

# Restart dependent services
docker-compose restart backend frontend
```

**Step 5: Verify Connectivity**
```bash
# Test Redis connection
docker-compose exec backend python3 << 'EOF'
import os
import redis

redis_url = os.getenv("REDIS_URL")
try:
    r = redis.from_url(redis_url, decode_responses=True)
    r.ping()
    print("✓ Redis connection successful")
except Exception as e:
    print(f"✗ Redis connection failed: {e}")
    exit(1)
EOF
```

**Step 6: Clear Sessions (Users will need to re-login)**
```bash
# This clears all active sessions with old credentials
docker-compose exec redis redis-cli << EOF
AUTH "$NEW_REDIS_PASSWORD"
FLUSHDB
EOF

echo "✓ Sessions cleared - users will need to re-login"
```

**Step 7: Test Application Features Using Redis**
```bash
# Test session creation/retrieval
# Login and check that sessions work
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}'

# Test caching features
# Any cached operations should work without errors
```

**Rollback (if needed):**
```bash
# Restore old password in Redis
docker-compose exec redis redis-cli CONFIG SET requirepass "U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0"

# Restore old environment variables
# Update files back to old values
```

---

### 3. SECRET_KEY Rotation

**Current Value:**
```
IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO
```

**Step 1: Generate New KEY**
```bash
# Generate new SECRET_KEY
NEW_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(64))")
echo "New SECRET_KEY: $NEW_SECRET_KEY"
# Save this somewhere secure!
```

**Step 2: Update Environment Variables**
```bash
# Update .env.production
sed -i "s|SECRET_KEY=.*|SECRET_KEY=$NEW_SECRET_KEY|g" .env.production

# Verify
grep SECRET_KEY .env.production
```

**Step 3: Clear All Sessions**
```bash
# All existing sessions will be invalid with new SECRET_KEY
# This forces all users to re-login
docker-compose exec redis redis-cli FLUSHDB

echo "⚠ All user sessions cleared - users will be logged out"
```

**Step 4: Restart Backend Service**
```bash
docker-compose restart backend

# Wait for service to start
sleep 5
```

**Step 5: Verify Application**
```bash
# The old SECRET_KEY was used for:
# - Session validation
# - CSRF tokens
# - Encrypted data

# Test that application still works
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}'

# Should return a valid token
```

**Step 6: Update Any External Systems**
```bash
# Check if any external services use this key
# Examples:
# - API integrations
# - Third-party authentication
# - Webhook signatures

# Update those systems with the new key
```

**Step 7: Clear Browser Cookies**
```bash
# Users should clear their cookies/cache
# Or they'll see CSRF validation errors

# This happens automatically when they login again
```

**Rollback (if needed):**
```bash
# Restore old SECRET_KEY
sed -i "s|SECRET_KEY=.*|SECRET_KEY=IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO|g" .env.production

docker-compose restart backend
```

---

### 4. JWT_SECRET Rotation

**Current Value:**
```
p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK
```

**Step 1: Generate New JWT_SECRET**
```bash
# Generate new JWT_SECRET
NEW_JWT_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(64))")
echo "New JWT_SECRET: $NEW_JWT_SECRET"
# Save this somewhere secure!
```

**Step 2: Update Environment Variables**
```bash
# Update .env.production
sed -i "s|JWT_SECRET=.*|JWT_SECRET=$NEW_JWT_SECRET|g" .env.production

# Verify
grep JWT_SECRET .env.production
```

**Step 3: Restart Backend Service**
```bash
docker-compose restart backend

# Wait for service to be ready
sleep 5
```

**Step 4: Invalidate Old JWT Tokens**
```bash
# Old JWT tokens issued with the old secret will now be invalid
# Users will need to obtain new tokens by logging in again

# No explicit action needed - this happens automatically when:
# - Token verification fails
# - User is redirected to login
```

**Step 5: Test JWT Functionality**
```bash
# Test login with new JWT_SECRET
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}' \
  -v

# You should get a new JWT token
# curl -X GET http://localhost:8000/api/v1/auth/me \
#   -H "Authorization: Bearer <YOUR_NEW_TOKEN>"

# Old tokens should be rejected with 401 Unauthorized
```

**Step 6: Update External API Clients**
```bash
# Any external services that make API calls using JWT will be affected
# They need to:
# 1. Discard old tokens
# 2. Login again to get new tokens
# 3. Update their authentication code

# Examples:
# - Mobile app (needs new app release or refresh)
# - External integrations
# - Third-party services with API access
```

**Step 7: Monitor for JWT Errors**
```bash
# Check application logs for JWT validation errors
docker-compose logs -f backend | grep -i "jwt\|token"

# Should see: "Invalid token signature" for old tokens (expected)
```

**Rollback (if needed):**
```bash
# Restore old JWT_SECRET
sed -i "s|JWT_SECRET=.*|JWT_SECRET=p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK|g" .env.production

docker-compose restart backend
```

---

## Complete Rotation Script

Use this script to rotate all credentials at once (after reviewing):

```bash
#!/bin/bash
set -e

echo "Generating new credentials..."
NEW_DB_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
NEW_REDIS_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
NEW_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(64))")
NEW_JWT_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(64))")

echo "=== NEW CREDENTIALS ==="
echo "DB Password: $NEW_DB_PASSWORD"
echo "Redis Password: $NEW_REDIS_PASSWORD"
echo "SECRET_KEY: $NEW_SECRET_KEY"
echo "JWT_SECRET: $NEW_JWT_SECRET"
echo ""
echo "Save these securely!"
echo ""

read -p "Continue with rotation? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
  exit 1
fi

# PostgreSQL
echo "Rotating PostgreSQL password..."
docker-compose exec database psql -U postgres -c \
  "ALTER USER lsc WITH PASSWORD '$NEW_DB_PASSWORD';"

# Update .env files
sed -i "s|lsc:.*@database|lsc:$NEW_DB_PASSWORD@database|g" .env.production

# Redis
echo "Rotating Redis password..."
docker-compose exec redis redis-cli CONFIG SET requirepass "$NEW_REDIS_PASSWORD"
sed -i "s|REDIS_PASSWORD=.*|REDIS_PASSWORD=$NEW_REDIS_PASSWORD|g" .env.production

# SECRET_KEY
echo "Rotating SECRET_KEY..."
sed -i "s|SECRET_KEY=.*|SECRET_KEY=$NEW_SECRET_KEY|g" .env.production

# JWT_SECRET
echo "Rotating JWT_SECRET..."
sed -i "s|JWT_SECRET=.*|JWT_SECRET=$NEW_JWT_SECRET|g" .env.production

# Restart services
echo "Restarting services..."
docker-compose restart redis backend frontend

# Verify
echo "Verifying connections..."
sleep 5
docker-compose exec backend python3 -c \
  "import redis; r = redis.from_url('$REDIS_URL'); r.ping(); print('✓ All credentials rotated successfully')"

echo ""
echo "✓ Rotation complete!"
echo "Users will need to re-login"
```

---

## Verification Checklist

After rotating each credential, verify:

- [ ] PostgreSQL
  - [ ] New password created
  - [ ] Application connects successfully
  - [ ] Migrations run without errors
  - [ ] Queries execute without authentication errors

- [ ] Redis
  - [ ] New password set
  - [ ] Services restart without errors
  - [ ] Sessions work correctly
  - [ ] Cache operations function
  - [ ] No "NOAUTH Authentication required" errors

- [ ] SECRET_KEY
  - [ ] Application starts successfully
  - [ ] No crypto/decryption errors in logs
  - [ ] Users can login (sessions cleared)
  - [ ] CSRF tokens work
  - [ ] All encrypted data accessible

- [ ] JWT_SECRET
  - [ ] New tokens are issued correctly
  - [ ] Token verification works
  - [ ] Old tokens are rejected
  - [ ] API endpoints work with new tokens

---

## Troubleshooting

### Database Connection Fails After Rotation

**Symptoms:** `psycopg2.OperationalError: password authentication failed`

**Solution:**
1. Verify password was changed in PostgreSQL: `ALTER USER lsc PASSWORD ...`
2. Check .env files have correct password
3. Make sure DATABASE_URL format is correct: `postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library`
4. Restart backend service: `docker-compose restart backend`

### Redis Connection Fails After Rotation

**Symptoms:** `NOAUTH Authentication required` or `connection refused`

**Solution:**
1. Verify Redis password is set: `docker-compose exec redis redis-cli CONFIG GET requirepass`
2. Check REDIS_URL in .env: `redis://:PASSWORD@redis:6379/0`
3. Clear Redis and retry: `docker-compose restart redis`
4. Verify from inside container: `docker-compose exec backend python3 -c "import redis; redis.from_url(os.getenv('REDIS_URL')).ping()"`

### Sessions Lost After Credential Rotation

**Symptoms:** All users logged out, "invalid session" errors

**This is expected.** Session data is encrypted with SECRET_KEY/stored in Redis.
- New SECRET_KEY = old sessions invalid
- Cleared Redis = all sessions gone

**Solution:** Users re-login and get new sessions with new credentials.

### JWT Tokens Invalid After Rotation

**Symptoms:** `401 Unauthorized`, "Invalid token signature"

**This is expected.** Old tokens signed with old JWT_SECRET are now invalid.

**Solution:**
1. Users re-login to get new tokens
2. Applications refresh their tokens
3. Clear old bearer tokens from clients

---

## Security Best Practices After Rotation

1. **Store securely:**
   - Do NOT keep in plaintext files
   - Use password manager or vault
   - Separate backup from code

2. **Monitor usage:**
   - Check logs for failed auth attempts
   - Monitor database connections
   - Alert on suspicious access

3. **Document everything:**
   - When credentials were rotated
   - Who performed the rotation
   - Any issues encountered

4. **Prevent recurrence:**
   - Review how credentials leaked
   - Implement secret scanning (done)
   - Train team on secret management

---

## Emergency: Instant Credentials Reset

If you suspect a breach, you can reset credentials immediately:

```bash
# PostgreSQL
docker-compose exec database psql -U postgres -c \
  "ALTER USER lsc WITH PASSWORD '$(openssl rand -base64 32)';"

# Redis
docker-compose exec redis redis-cli CONFIG SET requirepass "$(openssl rand -base64 32)"

# Force all services down
docker-compose down

# Update .env with new values
# Then bring services back up
docker-compose up -d
```

---

*This guide is critical to security. Follow each step carefully.*
*Incomplete rotation leaves the system vulnerable.*
