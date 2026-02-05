# LSC Library Management System - Complete Test Users Guide

**Last Updated**: February 2026
**Status**: ✅ All Required Roles Covered

## Overview

This document provides complete test user coverage for LSC Library Management System. All required user roles are seeded with test accounts that can be used for comprehensive testing.

---

## ✅ Test Users Verification Checklist

- [x] **SUPER_ADMIN** - Full system access
- [x] **ADMIN** - Admin testing and user management
- [x] **DIRECTOR** - Director features and sensitive operations
- [x] **LEGAL** - Law enforcement request features
- [x] **STAFF** - Multiple accounts for different branches
- [x] **PATRON** - Variety of statuses and scenarios
- [x] **CHILD** - Child patron with guardian linkage (COPPA compliance)
- [x] **BOOKMOBILE** - Bookmobile service staff
- [x] **HOMEBOUND** - Homebound delivery service

---

## Complete Test User List

### 1. SUPER_ADMIN - Full System Access

**Role**: `SUPER_ADMIN`
**Access Level**: Complete system access, all features, all data
**Primary Purpose**: Testing complete system functionality

| Property | Value |
|----------|-------|
| Email | `superadmin@library.test` |
| Password | `SuperAdmin123!` |
| Name | Super Admin |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- User management (create, edit, delete)
- System settings and configuration
- Staff/Director/Legal access (all)
- Law enforcement request management
- Patron management
- All circulation operations
- Financial management
- Acquisition management
- Reporting

---

### 2. ADMIN - System Administration

**Role**: `ADMIN`
**Access Level**: Full administrative access
**Primary Purpose**: Testing system administration features

| Property | Value |
|----------|-------|
| Email | `admin@library.test` |
| Password | `Admin123!` |
| Name | Admin User |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- User management (create, edit, delete)
- Staff management
- Branch management
- System configuration
- Law enforcement request access
- Financial management
- Reporting and analytics

---

### 3. DIRECTOR - Library Director

**Role**: `DIRECTOR`
**Access Level**: Director-level operations and sensitive features
**Primary Purpose**: Testing director-specific features

| Property | Value |
|----------|-------|
| Email | `director@library.test` |
| Password | `Director123!` |
| Name | Library Director |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- Law enforcement request management ✅
- Sensitive patron data access
- Staff oversight
- Financial reporting
- Strategic reports
- Branch operations oversight

---

### 4. LEGAL - Legal Counsel

**Role**: `LEGAL`
**Access Level**: Law enforcement and legal compliance features
**Primary Purpose**: Testing legal/law enforcement compliance features

| Property | Value |
|----------|-------|
| Email | `legal@library.test` |
| Password | `Legal123!` |
| Name | Legal Counsel |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- Law enforcement request management ✅
- Legal review workflows
- Compliance tracking
- Subpoena handling
- Transparency reporting
- Audit logging access

**Note**: This account has special permission for `/api/v1/law-enforcement/*` endpoints.

---

### 5. STAFF - Library Staff

**Primary Staff Account**

| Property | Value |
|----------|-------|
| Email | `staff@library.test` |
| Password | `Staff123!` |
| Name | Library Staff |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Branch | General (all branches) |

**Main Branch Staff**

| Property | Value |
|----------|-------|
| Email | `staff.main@library.test` |
| Password | `Staff123!` |
| Name | Main Branch Staff |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Branch | Main Library |

**Downtown Branch Staff**

| Property | Value |
|----------|-------|
| Email | `staff.downtown@library.test` |
| Password | `Staff123!` |
| Name | Downtown Branch Staff |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Branch | Downtown Branch |

**Features Available** (for all staff):
- Patron account management
- Checkout/check-in operations
- Hold management
- Fine management
- Circulation reports
- Patron communication

---

### 6. PATRON - Library Patrons

**Regular Patron**

| Property | Value |
|----------|-------|
| Email | `patron.reader@library.test` |
| Password | `Patron123!` |
| Name | Reader Patron |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Status | Active |

**Active Member Patron**

| Property | Value |
|----------|-------|
| Email | `patron.active@library.test` |
| Password | `Patron123!` |
| Name | Active Member |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Status | Active |

**Standard Patron**

| Property | Value |
|----------|-------|
| Email | `patron@library.test` |
| Password | `Patron123!` |
| Name | Patron User |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Status | Active |

**Features Available** (for all patrons):
- Patron account view
- Browse catalog
- Place holds
- Checkout items
- View reading history
- Manage account settings
- Access reading lists
- View fines and checkouts

---

### 7. GUARDIAN - Parent/Guardian Account

**Role**: `PATRON` (with child linkage)
**Purpose**: Parent/guardian for CHILD test account

| Property | Value |
|----------|-------|
| Email | `guardian@library.test` |
| Password | `Guardian123!` |
| Name | Guardian Parent |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Status | Active |
| Relationship | Parent of child@library.test |

**Features Available**:
- All patron features
- Manage child accounts
- Approve child holds/checkouts
- View child activity
- Set parental controls

---

### 8. CHILD - Child Patron (COPPA Compliant)

**Role**: `CHILD`
**Purpose**: Testing child patron features with COPPA compliance
**Guardian Linkage**: ✅ Linked to guardian@library.test

| Property | Value |
|----------|-------|
| Email | `child@library.test` |
| Password | `Child123!` |
| Name | Child User |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |
| Status | Active |
| Parent Guardian | guardian@library.test (ID: *varies*) |

**Special Features**:
- Reading minutes tracking
- Age-appropriate content filtering
- Parental consent enforcement
- Guardian approval for holds/checkouts
- Activity monitoring

**Features Available**:
- Patron account view (limited)
- Browse age-appropriate catalog
- Place holds (with guardian approval)
- Checkout items (with guardian approval)
- View reading history (with parent controls)
- Reading minutes logging

---

### 9. BOOKMOBILE - Bookmobile Service Staff

**Role**: `BOOKMOBILE`
**Purpose**: Testing bookmobile/mobile library operations

| Property | Value |
|----------|-------|
| Email | `bookmobile@library.test` |
| Password | `Bookmobile123!` |
| Name | Book Mobile |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- Checkout/check-in operations (mobile)
- Patron lookup
- Mobile catalog browsing
- Circulation reports
- Mobile patron registration
- Hold management
- Equipment status

---

### 10. HOMEBOUND - Homebound Delivery Service

**Role**: `HOMEBOND`
**Purpose**: Testing homebound delivery patron features

| Property | Value |
|----------|-------|
| Email | `homebound@library.test` |
| Password | `Homebound123!` |
| Name | Home Bound |
| Active | ✅ Yes |
| Email Verified | ✅ Yes |

**Features Available**:
- Homebound service registration
- Delivery request management
- Item selection for delivery
- Delivery status tracking
- Special accommodation requests

---

## Login & Authentication Testing

### Login Endpoint

**Endpoint**: `POST /api/v1/auth/login`

**Method**: Form-encoded (OAuth2 compatible)

**Parameters**:
```
username=<email>&password=<password>
```

### Example cURL Commands

**Login as Admin**:
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@library.test&password=Admin123!"
```

**Login as Director**:
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=director@library.test&password=Director123!"
```

**Login as Legal**:
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=legal@library.test&password=Legal123!"
```

**Login as Patron**:
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=patron@library.test&password=Patron123!"
```

### Response Format

**Success (200 OK)**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user": {
    "id": 123,
    "email": "admin@library.test",
    "first_name": "Admin",
    "last_name": "User",
    "role": "ADMIN",
    "is_active": true,
    "email_verified": true
  }
}
```

**Failure (401 Unauthorized)**:
```json
{
  "detail": "Incorrect email or password"
}
```

---

## Role-Specific Feature Access

### Law Enforcement Request Access

**Restricted To**: `SUPER_ADMIN`, `ADMIN`, `DIRECTOR`, `LEGAL`

**Endpoints**:
- `GET /api/v1/law-enforcement/requests` - View all requests
- `POST /api/v1/law-enforcement/requests` - Create new request
- `GET /api/v1/law-enforcement/requests/{id}` - View request details
- `PUT /api/v1/law-enforcement/requests/{id}` - Update request

**Test With**:
- ✅ director@library.test
- ✅ legal@library.test
- ✅ admin@library.test
- ✅ superadmin@library.test
- ❌ staff@library.test (will get 403)
- ❌ patron@library.test (will get 403)

### User Management Access

**Restricted To**: `SUPER_ADMIN`, `ADMIN`

**Endpoints**:
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `PUT /api/v1/users/{id}` - Update user

**Test With**:
- ✅ admin@library.test
- ✅ superadmin@library.test
- ❌ director@library.test (will get 403)
- ❌ staff@library.test (will get 403)

### Circulation Operations

**Restricted To**: `STAFF`, `BOOKMOBILE`, `ADMIN`, `SUPER_ADMIN`

**Endpoints**:
- `POST /api/v1/circulation/checkout` - Checkout item
- `POST /api/v1/circulation/checkin` - Return item
- `POST /api/v1/circulation/holds` - Place hold

**Test With**:
- ✅ staff@library.test
- ✅ staff.main@library.test
- ✅ bookmobile@library.test
- ✅ admin@library.test
- ❌ patron@library.test (will get 403)

---

## Patron Features (Available to PATRON and CHILD)

**Endpoints**:
- `GET /api/v1/patron/profile` - View own profile
- `GET /api/v1/patron/checkouts` - View checkouts
- `GET /api/v1/patron/holds` - View holds
- `GET /api/v1/patron/fines` - View fines
- `POST /api/v1/patron/holds` - Place hold
- `PUT /api/v1/patron/profile` - Update profile

**Test With**:
- ✅ patron@library.test
- ✅ patron.reader@library.test
- ✅ patron.active@library.test
- ✅ child@library.test (with restrictions)
- ✅ guardian@library.test (can manage child)

---

## Seeding Test Users

### Option 1: Using seed_test_accounts.py (Recommended)

```bash
cd /home/user/lsc/backend
python -m scripts.seed_test_accounts
```

Output will show:
- ✅ Created accounts
- ⊘ Skipped (already exist)
- ✗ Errors (if any)

### Option 2: Using create_test_users.py

Requires environment variables for passwords:

```bash
export TEST_PASSWORD_SUPERADMIN="SuperAdmin123!"
export TEST_PASSWORD_ADMIN="Admin123!"
export TEST_PASSWORD_DIRECTOR="Director123!"
export TEST_PASSWORD_LEGAL="Legal123!"
export TEST_PASSWORD_STAFF="Staff123!"
export TEST_PASSWORD_GUARDIAN="Guardian123!"
export TEST_PASSWORD_CHILD="Child123!"
export TEST_PASSWORD_BOOKMOBILE="Bookmobile123!"
export TEST_PASSWORD_HOMEBOND="Homebound123!"

python create_test_users.py
```

### Option 3: Using verify_test_users.py

Comprehensive verification and creation:

```bash
python verify_test_users.py
```

This will:
1. Create all test users if they don't exist
2. Verify all users can login
3. Verify role-specific permissions
4. Generate a comprehensive report

---

## Verification and Testing

### Quick Verification Script

```bash
# Run comprehensive verification
python verify_test_users.py

# Expected output:
# ✅ ALL TEST USERS VERIFIED SUCCESSFULLY!
# - 10 roles verified
# - 13 test accounts created/verified
# - 0 issues found
```

### Manual Verification

**Check created users**:
```bash
# Connect to database
psql -U lsc -d lsc_library

# List all test accounts
SELECT email, role, is_active, email_verified, parent_guardian_id
FROM users
WHERE email LIKE '%@library.test'
ORDER BY role;

# Verify parent-child relationship
SELECT u.email, u.role, p.email as parent_email, p.role as parent_role
FROM users u
LEFT JOIN users p ON u.parent_guardian_id = p.id
WHERE u.email LIKE '%@library.test'
ORDER BY u.role;
```

---

## Test Scenarios

### Scenario 1: Complete Admin Flow

1. **Login as admin**
   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -d "username=admin@library.test&password=Admin123!"
   ```

2. **Create a new patron**
   ```bash
   curl -X POST http://localhost:8000/api/v1/users \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{
       "email": "test@example.com",
       "first_name": "Test",
       "last_name": "User",
       "role": "PATRON"
     }'
   ```

3. **Verify law enforcement access**
   ```bash
   curl -X GET http://localhost:8000/api/v1/law-enforcement/requests \
     -H "Authorization: Bearer <token>"
   ```

### Scenario 2: Staff Circulation Operations

1. **Login as staff**
   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -d "username=staff@library.test&password=Staff123!"
   ```

2. **Process checkout**
   ```bash
   curl -X POST http://localhost:8000/api/v1/circulation/checkout \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{
       "patron_id": 123,
       "item_id": 456,
       "due_days": 21
     }'
   ```

### Scenario 3: Child Patron with Guardian

1. **Login as guardian**
   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -d "username=guardian@library.test&password=Guardian123!"
   ```

2. **View child account**
   ```bash
   curl -X GET http://localhost:8000/api/v1/patron/children \
     -H "Authorization: Bearer <token>"
   ```

3. **Approve child hold**
   ```bash
   curl -X POST http://localhost:8000/api/v1/patron/children/{child_id}/holds/approve \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"hold_id": 789}'
   ```

### Scenario 4: Law Enforcement Request (Legal Only)

1. **Login as legal**
   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -d "username=legal@library.test&password=Legal123!"
   ```

2. **Create law enforcement request**
   ```bash
   curl -X POST http://localhost:8000/api/v1/law-enforcement/requests \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{
       "request_type": "subpoena",
       "patron_id": 123,
       "requesting_agency": "City Police",
       "agency_contact": "Officer Smith"
     }'
   ```

---

## Troubleshooting

### Password Issues

If login fails with "Incorrect email or password":

1. Verify user exists in database
2. Check password matches exactly (case-sensitive)
3. Reseed test accounts: `python -m scripts.seed_test_accounts`

### Permission Denied (403)

If endpoint returns 403 Forbidden:

1. Verify user has correct role
2. Check if endpoint requires specific role
3. Verify token is not expired

### Account Not Found (401)

If login fails with "User not found":

1. Verify email address is correct
2. Check user was seeded properly
3. Run verification script: `python verify_test_users.py`

### Parent-Child Relationship Issues

If child account not linked to guardian:

1. Reseed accounts: `python -m scripts.seed_test_accounts`
2. Verify guardian@library.test exists first
3. Check database: `SELECT parent_guardian_id FROM users WHERE email = 'child@library.test'`

---

## Summary

| Role | Account | Password | Features |
|------|---------|----------|----------|
| SUPER_ADMIN | superadmin@library.test | SuperAdmin123! | Full system access |
| ADMIN | admin@library.test | Admin123! | User management, law enforcement |
| DIRECTOR | director@library.test | Director123! | Law enforcement, sensitive ops |
| LEGAL | legal@library.test | Legal123! | Law enforcement, compliance |
| STAFF | staff@library.test | Staff123! | Circulation, patron mgmt |
| STAFF | staff.main@library.test | Staff123! | Main branch operations |
| STAFF | staff.downtown@library.test | Staff123! | Downtown branch operations |
| PATRON | patron@library.test | Patron123! | Browse, hold, checkout |
| PATRON | patron.reader@library.test | Patron123! | Reading focused |
| PATRON | patron.active@library.test | Patron123! | Active scenarios |
| PATRON | guardian@library.test | Guardian123! | Parent/guardian features |
| CHILD | child@library.test | Child123! | Age-appropriate content, reading minutes |
| BOOKMOBILE | bookmobile@library.test | Bookmobile123! | Mobile circulation |
| HOMEBOUND | homebound@library.test | Homebound123! | Homebound delivery |

---

## References

- **Seed Script**: `/home/user/lsc/backend/scripts/seed_test_accounts.py`
- **Create Script**: `/home/user/lsc/backend/create_test_users.py`
- **Verification Script**: `/home/user/lsc/backend/verify_test_users.py`
- **User Model**: `/home/user/lsc/backend/app/models/user.py`
- **Auth Endpoints**: `/home/user/lsc/backend/app/api/v1/auth.py`
- **Law Enforcement Endpoints**: `/home/user/lsc/backend/app/api/v1/law_enforcement.py`
