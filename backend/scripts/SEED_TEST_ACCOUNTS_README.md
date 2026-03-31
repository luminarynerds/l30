# Seed Test Accounts Script

## Overview

The `seed_test_accounts.py` script populates the LSC Library database with four test accounts covering all major user roles. This enables comprehensive testing of authentication, authorization, and role-based features.

## Quick Start

### Running the Script

**Option 1: Using Docker**

```bash
# From the project root
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

**Option 2: Direct Python (requires database connection)**

```bash
# From backend directory
cd /opt/l30/backend
python scripts/seed_test_accounts.py
```

### Expected Output

```
======================================================================
TEST ACCOUNT CREDENTIALS
======================================================================

Account: Admin Account - Full system access
  Email:    admin@littleschitt.com
  Password: Admin123!
  Role:     ADMIN

Account: Staff Account - Staff member operations
  Email:    staff@littleschitt.com
  Password: Staff123!
  Role:     STAFF

Account: Patron 1 - Regular patron
  Email:    patron.reader@littleschitt.com
  Password: Patron123!
  Role:     PATRON

Account: Patron 2 - Active patron for testing
  Email:    patron.active@littleschitt.com
  Password: Patron123!
  Role:     PATRON

======================================================================
BASE API URL: http://localhost:8000/api/v1
======================================================================

======================================================================
SEEDING TEST ACCOUNTS
======================================================================

✓ CREATED: admin@littleschitt.com
  Name: Admin User
  Role: ADMIN
  Description: Admin Account - Full system access
  User ID: 1

✓ CREATED: staff@littleschitt.com
  Name: Library Staff
  Role: STAFF
  Description: Staff Account - Staff member operations
  User ID: 2

✓ CREATED: patron.reader@littleschitt.com
  Name: Reader Patron
  Role: PATRON
  Description: Patron 1 - Regular patron
  User ID: 3

✓ CREATED: patron.active@littleschitt.com
  Name: Active Member
  Role: PATRON
  Description: Patron 2 - Active patron for testing
  User ID: 4

======================================================================
SEED COMPLETE: 4 created, 0 skipped
======================================================================

======================================================================
VERIFYING TEST ACCOUNTS
======================================================================

✓ VERIFIED: admin@littleschitt.com
  ID: 1
  Name: Admin User
  Role: ADMIN
  Status: active
  Email Verified: True
  Active: True
  Created: 2026-02-02 10:30:45.123456+00:00

✓ VERIFIED: staff@littleschitt.com
  ID: 2
  Name: Library Staff
  Role: STAFF
  Status: active
  Email Verified: True
  Active: True
  Created: 2026-02-02 10:30:45.234567+00:00

✓ VERIFIED: patron.reader@littleschitt.com
  ID: 3
  Name: Reader Patron
  Role: PATRON
  Status: active
  Email Verified: True
  Active: True
  Created: 2026-02-02 10:30:45.345678+00:00

✓ VERIFIED: patron.active@littleschitt.com
  ID: 4
  Name: Active Member
  Role: PATRON
  Status: active
  Email Verified: True
  Active: True
  Created: 2026-02-02 10:30:45.456789+00:00

======================================================================
VERIFICATION COMPLETE: 4/4 accounts found
======================================================================

✓ TEST ACCOUNTS SEED SCRIPT COMPLETED SUCCESSFULLY
```

## Script Features

### Idempotency

The script is fully idempotent - it can be run multiple times safely:

- **Creates** new accounts if they don't exist
- **Skips** existing accounts without duplicating
- **Reports** which accounts were created and which were skipped
- **No errors** on re-runs

```bash
# Safe to run multiple times
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
docker exec lsc-backend python /app/scripts/seed_test_accounts.py  # No duplicates
```

### Features

1. **Password Hashing**: Uses bcrypt hashing via the app's security module
2. **Verification**: Confirms all accounts were created successfully
3. **Reporting**: Detailed output showing account IDs and properties
4. **Error Handling**: Gracefully handles duplicates and database errors
5. **Transaction Management**: Atomically commits all changes

## Test Accounts

### Admin Account
- **Email**: admin@littleschitt.com
- **Password**: Admin123!
- **Role**: ADMIN
- **Use**: System administration, user management, configuration

### Staff Account
- **Email**: staff@littleschitt.com
- **Password**: Staff123!
- **Role**: STAFF
- **Use**: Library operations, patron assistance, circulation

### Patron 1 (Regular)
- **Email**: patron.reader@littleschitt.com
- **Password**: Patron123!
- **Role**: PATRON
- **Use**: Basic patron features, no prior activity

### Patron 2 (Active)
- **Email**: patron.active@littleschitt.com
- **Password**: Patron123!
- **Role**: PATRON
- **Use**: Patron features with activity for testing

## Testing Workflows

### Authentication Testing

```bash
# 1. Obtain access token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@littleschitt.com",
    "password": "Admin123!"
  }' | jq -r '.access_token')

# 2. Verify token works
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/v1/users/me

# 3. Test refresh token
REFRESH=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@littleschitt.com",
    "password": "Admin123!"
  }' | jq -r '.refresh_token')

curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\": \"$REFRESH\"}"
```

### Role-Based Access Testing

```bash
# Test admin permissions
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:8000/api/v1/users

# Test staff permissions
curl -H "Authorization: Bearer $STAFF_TOKEN" \
  http://localhost:8000/api/v1/patrons

# Test patron permissions
curl -H "Authorization: Bearer $PATRON_TOKEN" \
  http://localhost:8000/api/v1/users/me

# Should fail - patron accessing admin endpoint
curl -H "Authorization: Bearer $PATRON_TOKEN" \
  http://localhost:8000/api/v1/users  # Returns 403 Forbidden
```

### User Management Testing

```bash
# Create new user as admin
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@littleschitt.com",
    "password": "Admin123!"
  }' | jq -r '.access_token')

curl -X POST http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newstaff@littleschitt.com",
    "password": "NewStaff123!",
    "first_name": "New",
    "last_name": "Staff",
    "role": "STAFF"
  }'

# Update user role
curl -X PATCH http://localhost:8000/api/v1/users/3 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role": "STAFF"}'

# Delete user
curl -X DELETE http://localhost:8000/api/v1/users/3 \
  -H "Authorization: Bearer $TOKEN"
```

## Database Verification

### Check Accounts in Database

```bash
# Connect to PostgreSQL
docker exec -it lsc-database psql -U lsc -d lsc_library

# Query test accounts
SELECT id, email, first_name, last_name, role, is_active, created_at
FROM users
WHERE email LIKE '%@littleschitt.com'
ORDER BY created_at;
```

### Verify Password Hashes

```bash
# Check password hash format (bcrypt)
SELECT id, email, password_hash FROM users
WHERE email = 'admin@littleschitt.com';

# Output should show bcrypt hash starting with $2b$
# e.g., $2b$12$... (bcrypt format)
```

### Count Test Accounts

```bash
SELECT COUNT(*) FROM users WHERE email LIKE '%@littleschitt.com';
# Should return 4
```

## Cleanup

### Delete Test Accounts

**Warning**: This will permanently delete test accounts from the database.

```bash
# Using Docker
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "DELETE FROM users WHERE email LIKE '%@littleschitt.com';"

# Or using direct psql
psql -U lsc -d lsc_library \
  -c "DELETE FROM users WHERE email LIKE '%@littleschitt.com';"

# Verify deletion
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "SELECT COUNT(*) FROM users WHERE email LIKE '%@littleschitt.com';"
# Should return 0
```

## Integration with CI/CD

### GitHub Actions Example

```yaml
name: Test Database Setup

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: pgvector/pgvector:pg16
        env:
          POSTGRES_USER: lsc
          POSTGRES_PASSWORD: lsc_dev_pwd
          POSTGRES_DB: lsc_library
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.12'

      - name: Install dependencies
        run: |
          pip install -r backend/requirements.txt

      - name: Run migrations
        env:
          DATABASE_URL: postgresql://lsc:lsc_dev_pwd@localhost/lsc_library
        run: |
          cd backend
          python -m alembic upgrade head

      - name: Seed test accounts
        env:
          DATABASE_URL: postgresql://lsc:lsc_dev_pwd@localhost/lsc_library
        run: |
          cd backend
          python scripts/seed_test_accounts.py

      - name: Run tests
        env:
          DATABASE_URL: postgresql://lsc:lsc_dev_pwd@localhost/lsc_library
        run: |
          pytest backend/tests/
```

## Troubleshooting

### Issue: "Account already exists"

**Cause**: Test accounts already seeded in database

**Solution**:
```bash
# Option 1: Run script again (idempotent - will skip existing)
docker exec lsc-backend python /app/scripts/seed_test_accounts.py

# Option 2: Delete accounts and reseed
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "DELETE FROM users WHERE email LIKE '%@littleschitt.com';"
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

### Issue: Database Connection Error

**Cause**: Backend cannot connect to database

**Solution**:
```bash
# Check database is running
docker ps | grep lsc-database

# Check database health
docker exec lsc-database pg_isready -U lsc

# Check connection string
docker exec lsc-backend env | grep DATABASE_URL

# Try direct connection
docker exec -it lsc-database psql -U lsc -d lsc_library -c "SELECT 1;"
```

### Issue: Import Error

**Cause**: Backend module not properly installed

**Solution**:
```bash
# Rebuild backend container
docker-compose down
docker-compose build backend
docker-compose up backend

# Or manually install
cd /opt/l30/backend
pip install -e .
python scripts/seed_test_accounts.py
```

### Issue: Permission Denied on Script

**Solution**:
```bash
chmod +x /opt/l30/backend/scripts/seed_test_accounts.py
```

## Password Security

All test account passwords:

- Minimum 8 characters
- Include uppercase letter (Admin, Staff, Patron)
- Include lowercase letter (dmin, taff, atron)
- Include number (123)
- Include special character (!)

**Format**: `[Role]123!`

These are suitable for development and testing only. Never use test credentials in production.

## Related Files

- **Script**: `/opt/l30/backend/scripts/seed_test_accounts.py`
- **Credentials**: `/opt/l30/backend/TEST_CREDENTIALS.md`
- **User Model**: `/opt/l30/backend/app/models/user.py`
- **Security Module**: `/opt/l30/backend/app/core/security.py`
- **Database Config**: `/opt/l30/backend/app/core/database.py`

## Support

For issues or questions:

1. Check this README for troubleshooting
2. Review script output for detailed error messages
3. Check database logs: `docker logs lsc-database`
4. Check backend logs: `docker logs lsc-backend`
5. Verify database connection: `docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT 1;"`

---

*Created: February 2, 2026*
*LSC Library System - Test Accounts Seed Script*
