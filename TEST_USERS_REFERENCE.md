# LSC Library System - Test Users Reference

## Overview

This document provides a comprehensive reference for all test users available in the LSC (Little Schitt Creek) Library Management System. These users are created during development/testing environments and enable testing of role-based access controls, feature verification, and authentication flows.

**⚠️ Security Warning**: These test credentials are for LOCAL DEVELOPMENT AND TESTING ONLY. Never use these accounts or passwords in production environments.

---

## Quick Start

### Running Test User Setup

1. **Ensure .env file is configured**:
   ```bash
   cp .env.example .env
   ```

2. **Set test passwords in .env** (included in .env for development):
   ```bash
   TEST_PASSWORD_SUPERADMIN=SuperAdmin@123!
   TEST_PASSWORD_ADMIN=Admin@123!
   # ... (all test passwords listed in .env.example)
   ```

3. **Create/Verify test users**:
   ```bash
   cd backend
   python verify_test_users.py
   ```

4. **Login via API**:
   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -d "username=admin@lsc.org&password=Admin@123!"
   ```

---

## Test Users by Role

### 1. SUPER_ADMIN - Full System Access

**Purpose**: Complete system administration and unrestricted access to all features.

**Account Details**:

| Field | Value |
|-------|-------|
| Email | `superadmin@lsc.org` |
| Password | `SuperAdmin@123!` |
| First Name | Super |
| Last Name | Admin |
| Role | SUPER_ADMIN |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Create/modify/delete users
- Manage roles and permissions
- Access all law enforcement features
- Manage staff and branches
- Configure system settings
- Access all administrative panels
- View all reports
- Manage financial settings
- Access reading program administration

**Testing Scenarios**:
- System initialization and setup
- User management workflows
- Permission configuration
- Advanced reporting
- System configuration changes

---

### 2. ADMIN - System Administration

**Purpose**: Administrative functions with slightly less access than SUPER_ADMIN.

#### Account 2a: admin@lsc.org (Primary)

| Field | Value |
|-------|-------|
| Email | `admin@lsc.org` |
| Password | `Admin@123!` |
| First Name | Admin |
| Last Name | User |
| Role | ADMIN |
| Status | Active |
| Email Verified | Yes |

#### Account 2b: admin@library.test (Legacy)

| Field | Value |
|-------|-------|
| Email | `admin@library.test` |
| Password | `Admin123!` |
| First Name | Admin |
| Last Name | User |
| Role | ADMIN |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Manage library staff accounts
- Process law enforcement requests
- View circulation statistics
- Manage branch settings
- Configure fine policies
- Manage reading programs
- Access audit logs
- Manage patron accounts

**Testing Scenarios**:
- User account creation and modification
- Staff management workflows
- Financial policy configuration
- Branch administration
- Reading program setup

---

### 3. DIRECTOR - Library Director

**Purpose**: Access to sensitive operations and strategic decision-making features.

| Field | Value |
|-------|-------|
| Email | `director@lsc.org` |
| Password | `Director@123!` |
| First Name | Library |
| Last Name | Director |
| Role | DIRECTOR |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Access sensitive operational reports
- Make strategic decisions
- Manage law enforcement requests
- Approve staff activities
- Access financial reports
- Manage board meetings (if applicable)
- Strategic planning access
- Policy approval authority

**Testing Scenarios**:
- Strategic report viewing
- Law enforcement request handling
- Financial review and approval
- Board management functions
- Annual planning processes

---

### 4. LEGAL - Law Enforcement Request Handler

**Purpose**: Specialized access for handling law enforcement and legal requests.

| Field | Value |
|-------|-------|
| Email | `legal@lsc.org` |
| Password | `Legal@123!` |
| First Name | Legal |
| Last Name | Counsel |
| Role | LEGAL |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Handle law enforcement requests
- Process FOIA requests
- Privacy request management
- Legal holds management
- Subpoena processing
- Access to protected patron information (authorized)
- Legal documentation creation

**Testing Scenarios**:
- Law enforcement request workflows
- Privacy request processing
- Subpoena response procedures
- FOIA request handling
- Legal documentation generation

---

### 5. STAFF - General Library Staff

**Purpose**: Daily library operations including circulation, patron management, and basic administrative tasks.

#### Account 5a: staff@lsc.org (General Staff)

| Field | Value |
|-------|-------|
| Email | `staff@lsc.org` |
| Password | `Staff@123!` |
| First Name | Staff |
| Last Name | Member |
| Role | STAFF |
| Branch | Primary |
| Status | Active |
| Email Verified | Yes |

#### Account 5b: staff@library.test (Legacy)

| Field | Value |
|-------|-------|
| Email | `staff@library.test` |
| Password | `Staff123!` |
| First Name | Library |
| Last Name | Staff |
| Role | STAFF |
| Status | Active |
| Email Verified | Yes |

#### Account 5c: staff.main@lsc.org (Main Branch)

| Field | Value |
|-------|-------|
| Email | `staff.main@lsc.org` |
| Password | `StaffMain@123!` |
| First Name | Main |
| Last Name | Branch Staff |
| Role | STAFF |
| Branch | Main Branch |
| Status | Active |
| Email Verified | Yes |

#### Account 5d: staff.downtown@lsc.org (Downtown Branch)

| Field | Value |
|-------|-------|
| Email | `staff.downtown@lsc.org` |
| Password | `StaffDowntown@123!` |
| First Name | Downtown |
| Last Name | Branch Staff |
| Role | STAFF |
| Branch | Downtown Branch |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Process patron checkouts
- Handle patron holds/reserves
- Renew items
- Process patron registrations
- Create and manage patron accounts
- View patron checkout history
- Handle item returns
- Manage item conditions/damage
- Access branch-specific reports
- Manage patron fines
- Process ILL requests
- Manage reading programs
- Basic inventory operations

**Testing Scenarios**:
- Complete circulation workflows
- Patron account management
- Item condition and damage reporting
- Holds and reservation management
- Fine processing and collection
- Branch-specific operations
- Multi-branch staff testing

---

### 6. PATRON - Library Patrons

**Purpose**: Regular library patrons using self-service features.

#### Account 6a: patron@lsc.org

| Field | Value |
|-------|-------|
| Email | `patron@lsc.org` |
| Password | `Patron@123!` |
| First Name | Patron |
| Last Name | User |
| Role | PATRON |
| Status | ACTIVE |
| Email Verified | Yes |
| Patron Status | Active |

#### Account 6b: patron.reader@library.test

| Field | Value |
|-------|-------|
| Email | `patron.reader@library.test` |
| Password | `Patron123!` |
| First Name | Reader |
| Last Name | Patron |
| Role | PATRON |
| Status | ACTIVE |
| Email Verified | Yes |
| Patron Status | Active |

#### Account 6c: patron.active@library.test

| Field | Value |
|-------|-------|
| Email | `patron.active@library.test` |
| Password | `Patron123!` |
| First Name | Active |
| Last Name | Member |
| Role | PATRON |
| Status | ACTIVE |
| Email Verified | Yes |
| Patron Status | Active |

**Capabilities**:
- View available items in catalog
- Place holds on items
- View checkout history
- Renew items (self-service)
- Manage reading history
- Participate in reading programs
- View personal account information
- View fines and account status
- Browse recommendations
- Access online resources
- View item availability
- Manage account preferences

**Testing Scenarios**:
- Self-service checkout workflows
- Hold placement and management
- Reading history tracking
- Reading program participation
- Recommendation browsing
- Account preference management
- Fine viewing and payment
- Item renewal processes

---

### 7. CHILD - Child Patron (COPPA Compliance)

**Purpose**: Patron accounts for users under 13 years old with parental supervision.

| Field | Value |
|-------|-------|
| Email | `child@lsc.org` |
| Password | `Child@123!` |
| First Name | Child |
| Last Name | User |
| Role | CHILD |
| Parent/Guardian | guardian@lsc.org (ID will be set during creation) |
| Status | Active |
| Email Verified | Yes |
| Patron Status | Active |
| Reading Minutes Owed | 0 |
| Reading Minutes Logged | 0 |

**Guardian Account**: See Account 8 below

**Capabilities**:
- Browse age-appropriate catalog
- Place holds on items (with guardian consent)
- View checkout history
- Participate in children's reading programs
- Track reading minutes
- Access educational content
- View recommendations (age-filtered)
- Limited online resource access

**Restrictions**:
- Parental consent required for account creation
- Reduced checkout limits
- No access to adult materials
- Reading history tracking (with parental approval)
- Cannot create holds independently (requires guardian approval)
- Age-appropriate content filtering

**Testing Scenarios**:
- COPPA compliance verification
- Child-parent account linkage
- Reading minutes tracking
- Age-appropriate content filtering
- Parental consent workflows
- Reading program participation for children
- Parent account management of child account

---

### 8. PATRON (Guardian) - Parent/Guardian Account

**Purpose**: Parent/Guardian account for managing child patron (COPPA).

| Field | Value |
|-------|-------|
| Email | `guardian@lsc.org` |
| Password | `Guardian@123!` |
| First Name | Guardian |
| Last Name | Parent |
| Role | PATRON |
| Child Account(s) | child@lsc.org |
| Status | Active |
| Email Verified | Yes |
| Patron Status | Active |

**Capabilities**:
- All PATRON capabilities (above)
- Manage child account settings
- Approve/deny child activities
- View child reading history
- Track child reading minutes
- Manage child checkout limits
- Receive notifications about child account
- Approve holds for child patron
- Control age-appropriate filtering

**Testing Scenarios**:
- COPPA account linking
- Child account management
- Reading minutes approval workflow
- Parental consent management
- Child activity notifications
- Family account management

---

### 9. BOOKMOBILE - Bookmobile Service Staff

**Purpose**: Mobile library service operations and circulation.

| Field | Value |
|-------|-------|
| Email | `bookmobile@lsc.org` |
| Password | `Bookmobile@123!` |
| First Name | Book |
| Last Name | Mobile |
| Role | BOOKMOBILE |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Process checkouts at mobile location
- Process returns
- Access mobile branch inventory
- Process patron registrations
- Handle item holds
- Manage mobile circulation statistics
- Access location-specific reporting
- Manage mobile equipment
- Process fines
- Update item status

**Testing Scenarios**:
- Mobile library checkout workflows
- Inventory management for mobile service
- Location-specific reporting
- Staff scheduling for bookmobile
- Equipment management
- Patron registration at mobile location
- Circulation from mobile branch

---

### 10. HOMEBOND - Home Delivery Service Staff

**Purpose**: Home delivery service for homebound patrons.

| Field | Value |
|-------|-------|
| Email | `homebond@lsc.org` |
| Password | `HomeDelivery@123!` |
| First Name | Home |
| Last Name | Bond |
| Role | HOMEBOND |
| Status | Active |
| Email Verified | Yes |

**Capabilities**:
- Access homebound patron list
- Manage delivery routes
- Process item deliveries
- Track delivery status
- Manage delivery notes
- Access patron service preferences
- Process returns from homebound patrons
- Manage equipment/bags
- Generate delivery reports
- Update service schedules

**Testing Scenarios**:
- Delivery route planning
- Homebound patron management
- Item delivery workflows
- Service preference management
- Return item processing
- Delivery status updates
- Equipment management
- Route optimization

---

## Role-Based Access Control Summary

### Permission Matrix

| Feature | SUPER_ADMIN | ADMIN | DIRECTOR | LEGAL | STAFF | PATRON | CHILD | BOOKMOBILE | HOMEBOND |
|---------|:-----------:|:-----:|:--------:|:-----:|:-----:|:------:|:-----:|:----------:|:--------:|
| User Management | ✓ | ✓ | - | - | - | - | - | - | - |
| Law Enforcement | ✓ | ✓ | ✓ | ✓ | - | - | - | - | - |
| Staff Management | ✓ | ✓ | ✓ | - | - | - | - | - | - |
| Circulation | ✓ | ✓ | - | - | ✓ | Limited | Limited | ✓ | ✓ |
| Catalog Access | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓* | ✓ | ✓ |
| System Settings | ✓ | - | - | - | - | - | - | - | - |
| Financial Reports | ✓ | ✓ | ✓ | - | Limited | - | - | - | - |
| Strategic Reports | ✓ | ✓ | ✓ | - | - | - | - | - | - |

*CHILD access to catalog is age-filtered

---

## Test Password Environment Variables

All test passwords are configured via environment variables (found in `.env` or set directly):

```bash
# SUPER_ADMIN
TEST_PASSWORD_SUPERADMIN=SuperAdmin@123!

# ADMIN
TEST_PASSWORD_ADMIN=Admin@123!

# DIRECTOR
TEST_PASSWORD_DIRECTOR=Director@123!

# LEGAL
TEST_PASSWORD_LEGAL=Legal@123!

# STAFF
TEST_PASSWORD_STAFF=Staff@123!
TEST_PASSWORD_STAFF_MAIN=StaffMain@123!
TEST_PASSWORD_STAFF_DOWNTOWN=StaffDowntown@123!

# PATRON & GUARDIAN
TEST_PASSWORD_PATRON=Patron@123!
TEST_PASSWORD_GUARDIAN=Guardian@123!

# CHILD
TEST_PASSWORD_CHILD=Child@123!

# BOOKMOBILE
TEST_PASSWORD_BOOKMOBILE=Bookmobile@123!

# HOMEBOND
TEST_PASSWORD_HOMEBOND=HomeDelivery@123!
```

---

## Authentication & Login

### Via API

```bash
# Login endpoint
POST /api/v1/auth/login

# Form data (URL-encoded)
username=<email>
password=<password>

# Example
curl -X POST http://localhost:8000/api/v1/auth/login \
  -d "username=admin@lsc.org&password=Admin@123!"

# Returns
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "admin@lsc.org",
    "first_name": "Admin",
    "last_name": "User",
    "role": "ADMIN",
    "is_active": true
  }
}
```

### Via Frontend

1. Navigate to login page
2. Enter email (e.g., `admin@lsc.org`)
3. Enter password (e.g., `Admin@123!`)
4. Click "Sign In"
5. System will redirect to role-specific dashboard

---

## User Status & Patron Status

### User Status
- **Active**: Account is enabled and can login
- **Inactive**: Account is disabled (cannot login)

### Patron Status (for patron-type roles)
- **ACTIVE**: Normal operation, can checkout items
- **SUSPENDED**: Temporary suspension (auto or manual, with optional lift date)
- **BLOCKED**: Administrative block (requires staff intervention)
- **DECEASED**: Account closed, estate contact tracking

All test users are created with:
- User Status: **Active**
- Patron Status: **ACTIVE** (for patron-type users)
- Email Verified: **Yes**

---

## Creating Custom Test Users

### Via Python Script

```python
from app.models.user import User, UserRole
from app.core.security import hash_password

# Create new user
user = User(
    email="test@lsc.org",
    password_hash=hash_password("TestPassword@123!"),
    first_name="Test",
    last_name="User",
    role=UserRole.STAFF,
    is_active=True,
    email_verified=True,
)
session.add(user)
await session.commit()
```

### Via Direct Script

```bash
# Edit verify_test_users.py to add user to TEST_USERS_BY_ROLE
# Then run:
cd backend
python verify_test_users.py
```

---

## Testing Checklist

### Authentication Tests
- [ ] SUPER_ADMIN can login with correct password
- [ ] ADMIN can login with correct password
- [ ] DIRECTOR can login with correct password
- [ ] LEGAL can login with correct password
- [ ] STAFF members can login with correct passwords
- [ ] PATRON accounts can login
- [ ] CHILD can login (with guardian consent)
- [ ] BOOKMOBILE staff can login
- [ ] HOMEBOND staff can login
- [ ] Login fails with incorrect password
- [ ] Login fails with non-existent email

### Role-Specific Feature Tests
- [ ] SUPER_ADMIN can access all system settings
- [ ] ADMIN can manage users
- [ ] DIRECTOR can access sensitive reports
- [ ] LEGAL can process law enforcement requests
- [ ] STAFF can process circulation
- [ ] PATRON can place holds
- [ ] CHILD reading minutes tracking works
- [ ] BOOKMOBILE can process mobile checkouts
- [ ] HOMEBOND can manage delivery routes

### Permission Tests
- [ ] PATRON cannot access admin features
- [ ] CHILD cannot access adult materials
- [ ] STAFF cannot modify system settings
- [ ] CHILD's guardian can manage child account
- [ ] LEGAL can only access law enforcement features

### Session Tests
- [ ] Access tokens expire after 15 minutes
- [ ] Refresh tokens work correctly
- [ ] Logout clears session
- [ ] Multiple simultaneous sessions work
- [ ] Device tracking shows on sessions list

---

## Troubleshooting

### "User not found" during login
- Verify user exists in database: `SELECT * FROM users WHERE email='...'`
- Check `is_active` field is `true`
- Verify email matches exactly (case-sensitive)

### "Password incorrect"
- Verify password hash in database
- Check environment variable is set
- Use verify_test_users.py to recreate user

### "Permission denied" for role-specific features
- Verify user's role is correct: `SELECT role FROM users WHERE email='...'`
- Check role permissions are set in database
- Restart backend to clear permission cache

### "Database connection failed"
- Ensure PostgreSQL is running: `docker-compose ps database`
- Check DATABASE_URL is correct in .env
- Verify database credentials

---

## Production Security Notes

**CRITICAL**: These test accounts MUST NOT exist in production environments:

1. Remove or disable all test user accounts before production deployment
2. Use strong, unique passwords for production accounts
3. Implement multi-factor authentication (MFA) for admin accounts
4. Use environment-based password management (AWS Secrets Manager, HashiCorp Vault, etc.)
5. Audit and monitor all administrator logins
6. Implement role-based access control (RBAC) with principle of least privilege
7. Regular security assessments and penetration testing
8. Comprehensive audit logging for all sensitive operations

---

## Related Documentation

- [Roles and Permissions System](./backend/app/models/permission.py)
- [Authentication Flow](./backend/app/api/v1/auth.py)
- [Role-Based Access Control](./backend/app/core/authorization.py)
- [Test User Creation Script](./backend/verify_test_users.py)
- [Security Configuration](./backend/app/core/security.py)
- [Database Schema](./backend/app/models/)

---

## Version History

- **v1.0.0** - Initial comprehensive test user documentation
  - All 9 roles documented
  - Complete test accounts reference
  - Testing checklists
  - Troubleshooting guide
  - Permission matrix
  - Production security notes

---

**Last Updated**: February 20, 2026
**Document Version**: 1.0.0
**Maintenance**: Claude Code Session
