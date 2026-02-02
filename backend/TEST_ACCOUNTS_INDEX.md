# Test Accounts Implementation - Complete Index

## Overview

A comprehensive test account seeding system has been implemented for the LSC Library database. This system provides four ready-to-use test accounts covering all major user roles (ADMIN, STAFF, PATRON) for thorough testing of authentication, authorization, and role-based features.

---

## Files and Documentation

### 1. **Seed Script** (Primary Implementation)
**File**: `/opt/lsc/backend/scripts/seed_test_accounts.py`
**Size**: 7.6 KB | **Type**: Python Script

**What it does**:
- Creates 4 test accounts with proper role assignments
- Uses bcrypt password hashing via the app's security module
- Checks for existing accounts (prevents duplicates)
- Verifies all accounts were created successfully
- Produces detailed output with account IDs

**Key Features**:
- Async/await with SQLAlchemy
- Idempotent (safe to run multiple times)
- Transaction management with rollback on error
- Comprehensive error handling
- Detailed reporting

**Run with**:
```bash
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

---

### 2. **Quick Start Guide** (Start Here!)
**File**: `/opt/lsc/backend/QUICK_START_TEST_ACCOUNTS.md`
**Size**: 1.3 KB | **Type**: Markdown

**What it is**:
- Fastest way to get started (2 seconds)
- Test credentials in table format
- Copy-paste curl examples
- Database verification command
- Links to full documentation

**Best for**:
- First-time users
- Quick reference
- Demo setup

---

### 3. **Test Credentials Reference**
**File**: `/opt/lsc/backend/TEST_CREDENTIALS.md`
**Size**: 9.4 KB | **Type**: Markdown

**What it contains**:
- All 4 test account credentials with use cases
- API authentication examples with curl
- Testing scenarios for each role
- Real-world curl command examples
- Database properties explanation
- API testing tools guide (curl, Postman, Python)
- Security notes and troubleshooting

**Best for**:
- Understanding account capabilities
- API testing reference
- Use case examples
- Integration testing

---

### 4. **Script Guide and Troubleshooting**
**File**: `/opt/lsc/backend/scripts/SEED_TEST_ACCOUNTS_README.md`
**Size**: 12 KB | **Type**: Markdown

**What it covers**:
- Detailed running instructions
- Expected output examples
- Script feature documentation
- Testing workflow examples
- Database verification commands
- CI/CD integration examples
- Comprehensive troubleshooting section
- Cleanup procedures

**Best for**:
- Developers running the script
- CI/CD integration
- Understanding script behavior
- Troubleshooting issues

---

### 5. **Implementation Summary**
**File**: `/opt/lsc/backend/SEED_TEST_ACCOUNTS_SUMMARY.md`
**Size**: 15 KB | **Type**: Markdown

**What it explains**:
- Complete implementation details
- Database schema and field definitions
- Password hashing mechanism
- Idempotency logic
- Error handling strategies
- Testing workflows with examples
- Database verification queries
- Performance characteristics
- Security considerations

**Best for**:
- Technical deep-dive
- Architecture understanding
- Integration planning
- Maintenance and updates

---

## Test Accounts at a Glance

### Account 1: Admin
```
Email:    admin@library.test
Password: Admin123!
Role:     ADMIN
Purpose:  System administration, user management
```

### Account 2: Staff
```
Email:    staff@library.test
Password: Staff123!
Role:     STAFF
Purpose:  Library operations, patron management
```

### Account 3: Patron (Regular)
```
Email:    patron.reader@library.test
Password: Patron123!
Role:     PATRON
Purpose:  Basic patron features testing
```

### Account 4: Patron (Active)
```
Email:    patron.active@library.test
Password: Patron123!
Role:     PATRON
Purpose:  Patron features with activity testing
```

---

## Getting Started (3 Steps)

### Step 1: Run Seed Script
```bash
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

**Expected output**: Creates 4 accounts (or skips if already exist)

### Step 2: Login with Test Account
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@library.test", "password": "Admin123!"}'
```

**Result**: Returns `access_token`

### Step 3: Use Token in Requests
```bash
curl -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  http://localhost:8000/api/v1/users/me
```

**Result**: Returns authenticated user data

---

## Documentation Reading Guide

### I want to...

**Get started immediately** → Read: `QUICK_START_TEST_ACCOUNTS.md`

**Test APIs with curl** → Read: `TEST_CREDENTIALS.md`

**Run the seed script** → Read: `scripts/SEED_TEST_ACCOUNTS_README.md`

**Understand how it works** → Read: `SEED_TEST_ACCOUNTS_SUMMARY.md`

**Know all the details** → Read: All files in order

---

## Key Features

✓ **4 Test Accounts** - All major roles covered
✓ **Secure Hashing** - Bcrypt password hashing
✓ **Idempotent** - Safe to run multiple times
✓ **Verified** - Confirms creation was successful
✓ **Documented** - Complete documentation included
✓ **Production-Ready** - Proper error handling
✓ **Docker-Ready** - Works in Docker containers

---

## File Locations Summary

```
/opt/lsc/backend/
├── scripts/
│   ├── seed_test_accounts.py              ← Main script
│   └── SEED_TEST_ACCOUNTS_README.md       ← Script guide
├── TEST_CREDENTIALS.md                    ← Credentials reference
├── QUICK_START_TEST_ACCOUNTS.md           ← Quick start
├── SEED_TEST_ACCOUNTS_SUMMARY.md          ← Implementation details
└── TEST_ACCOUNTS_INDEX.md                 ← This file
```

---

## Common Commands

### Create Test Accounts
```bash
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

### Login as Admin
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@library.test", "password": "Admin123!"}'
```

### Verify in Database
```bash
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "SELECT email, role FROM users WHERE email LIKE '%@library.test';"
```

### Delete Test Accounts
```bash
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "DELETE FROM users WHERE email LIKE '%@library.test';"
```

### Check Script Syntax
```bash
python3 -m py_compile /opt/lsc/backend/scripts/seed_test_accounts.py
```

---

## Implementation Details

### Database Operations
- **Type**: PostgreSQL with AsyncPG
- **Table**: `users`
- **Records**: 4 new accounts
- **Transaction**: Atomic (all-or-nothing)

### Password Security
- **Algorithm**: Bcrypt (via passlib)
- **Hash Format**: `$2b$12$...` (64 chars)
- **Complexity**: Uppercase, lowercase, number, special char

### Script Behavior
- **Execution Time**: 1-2 seconds
- **Idempotency**: ✓ Yes (skips existing)
- **Rollback**: On error (transaction-safe)
- **Logging**: Detailed console output

---

## API Base URL

```
http://localhost:8000/api/v1
```

### Key Endpoints for Testing
- `POST /auth/login` - Authenticate with credentials
- `GET /auth/refresh` - Refresh access token
- `GET /users/me` - Get current user profile
- `GET /users` - List all users (admin only)
- `POST /users` - Create new user (admin only)

---

## Security Notes

### Test Accounts Only
- For development and testing only
- Delete before production deployment
- Never commit to version control
- Simple passwords for ease of testing

### Best Practices
- Change test passwords after initial setup
- Use different accounts for different testing scenarios
- Create additional test accounts as needed
- Regularly refresh test database
- Monitor test account usage

---

## Troubleshooting Quick Reference

| Issue | Solution |
|-------|----------|
| Account exists | Run script again (idempotent) |
| DB connection error | Check DATABASE_URL env var |
| Import error | Verify backend path in PYTHONPATH |
| Permission denied | Run `chmod +x seed_test_accounts.py` |
| Token invalid | Verify login returned valid token |

For detailed troubleshooting → See: `scripts/SEED_TEST_ACCOUNTS_README.md`

---

## Next Steps

1. **Run the script**: `docker exec lsc-backend python /app/scripts/seed_test_accounts.py`
2. **Read quick start**: `/opt/lsc/backend/QUICK_START_TEST_ACCOUNTS.md`
3. **Try API testing**: Use credentials from `TEST_CREDENTIALS.md`
4. **Integrate into CI/CD**: See examples in `scripts/SEED_TEST_ACCOUNTS_README.md`
5. **Deploy to production**: Delete test accounts before going live

---

## Support and Questions

**Documentation Flow**:
1. Check relevant doc file for your use case
2. Review troubleshooting section
3. Check script output for detailed error messages
4. Verify database connectivity
5. Check backend logs: `docker logs lsc-backend`

**Database Checks**:
```bash
# Check database is running
docker exec lsc-database pg_isready -U lsc

# Check test accounts exist
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "SELECT COUNT(*) FROM users WHERE email LIKE '%@library.test';"
```

---

## Version Info

- **Created**: February 2, 2026
- **Status**: Production Ready
- **Maintenance**: No ongoing maintenance required
- **Last Updated**: February 2, 2026

---

## Quick Links

- **Seed Script**: `/opt/lsc/backend/scripts/seed_test_accounts.py`
- **Quick Start**: `/opt/lsc/backend/QUICK_START_TEST_ACCOUNTS.md`
- **Credentials**: `/opt/lsc/backend/TEST_CREDENTIALS.md`
- **Script Guide**: `/opt/lsc/backend/scripts/SEED_TEST_ACCOUNTS_README.md`
- **Implementation**: `/opt/lsc/backend/SEED_TEST_ACCOUNTS_SUMMARY.md`
- **User Model**: `/opt/lsc/backend/app/models/user.py`
- **Security Module**: `/opt/lsc/backend/app/core/security.py`

---

**LSC Library System - Test Accounts Implementation**
*Complete, documented, and ready to use*
