# Test Account Credentials

## Overview

This document contains the credentials for all test accounts seeded into the LSC Library database for comprehensive testing. These accounts cover all major user roles and testing scenarios.

---

## Test Accounts

### 1. Admin Account

**Role:** ADMIN (Full system access)

```
Email:       admin@library.test
Password:    Admin123!
First Name:  Admin
Last Name:   User
Role:        ADMIN
```

**Use Case:** System administration, user management, configuration changes, audit logs

**Permissions:** Full access to all endpoints and features

---

### 2. Staff Account

**Role:** STAFF (Staff member operations)

```
Email:       staff@library.test
Password:    Staff123!
First Name:  Library
Last Name:   Staff
Role:        STAFF
```

**Use Case:** Library staff operations, patron assistance, checkout/checkin, hold management, fine management

**Permissions:** Staff-level access to circulation, patron management, and reporting

---

### 3. Patron 1 (Regular Patron)

**Role:** PATRON (Regular library patron)

```
Email:       patron.reader@library.test
Password:    Patron123!
First Name:  Reader
Last Name:   Patron
Role:        PATRON
```

**Use Case:** Testing basic patron features, checkout, reading lists, favorites, recommendations

**Permissions:** Basic patron access, no activity or checkouts yet

---

### 4. Patron 2 (Active Member)

**Role:** PATRON (Active patron with activity)

```
Email:       patron.active@library.test
Password:    Patron123!
First Name:  Active
Last Name:   Member
Role:        PATRON
```

**Use Case:** Testing patron features with existing activity, holds, reading history, recommendations

**Permissions:** Full patron access, suitable for testing activity-dependent features

---

## API Base URL

```
http://localhost:8000/api/v1
```

---

## Authentication Examples

### Login Endpoint

**POST** `/auth/login`

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }'
```

**Response:**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh_token": "base64-encoded-refresh-token",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "admin@library.test",
    "first_name": "Admin",
    "last_name": "User",
    "role": "ADMIN",
    "is_active": true
  }
}
```

---

## Testing Scenarios

### Admin Testing

Test admin capabilities with the admin account:

```bash
# Get all users
curl -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Create new user
curl -X POST http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@library.test",
    "password": "NewPass123!",
    "first_name": "New",
    "last_name": "User",
    "role": "PATRON"
  }'

# Update user role
curl -X PATCH http://localhost:8000/api/v1/users/2 \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "STAFF"
  }'
```

### Staff Testing

Test staff operations:

```bash
# Get patrons
curl -X GET http://localhost:8000/api/v1/patrons \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Checkout an item
curl -X POST http://localhost:8000/api/v1/checkouts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 3,
    "item_id": 1
  }'

# Check patron fines
curl -X GET http://localhost:8000/api/v1/patrons/3/fines \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Patron Testing

Test patron self-service features:

```bash
# Get my profile
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Get my checkouts
curl -X GET http://localhost:8000/api/v1/users/me/checkouts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Add book to reading list
curl -X POST http://localhost:8000/api/v1/users/me/reading-lists \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Favorites",
    "description": "Books I want to read",
    "visibility": "private"
  }'

# Get recommendations
curl -X GET http://localhost:8000/api/v1/recommendations \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Account Properties

All test accounts are configured with:

- **Status:** ACTIVE (can access and use the system)
- **Email Verified:** True (no verification email needed)
- **Active:** True
- **Patron Status:** ACTIVE
- **Notice Preference:** EMAIL
- **Track Reading History:** Enabled

---

## Password Requirements

All test account passwords meet the security requirements:

- Minimum 8 characters
- Contains uppercase letter
- Contains lowercase letter
- Contains number
- Contains special character (!)

Example password format: `[Role]123!`

---

## Database Location

Test accounts are stored in the `users` table with the following fields:

- `id`: Auto-incrementing primary key
- `email`: Unique email address
- `password_hash`: Bcrypt hashed password
- `first_name`: User's first name
- `last_name`: User's last name
- `role`: UserRole enum (ADMIN, STAFF, PATRON)
- `is_active`: Boolean flag
- `patron_status`: PatronStatus enum (ACTIVE, SUSPENDED, BLOCKED, DECEASED)
- `created_at`: Account creation timestamp
- `updated_at`: Last update timestamp

---

## Seeding Instructions

### Running the Seed Script

```bash
# From the backend directory
python scripts/seed_test_accounts.py

# Or from Docker
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

### Expected Output

```
======================================================================
SEEDING TEST ACCOUNTS
======================================================================

✓ CREATED: admin@library.test
  Name: Admin User
  Role: ADMIN
  Description: Admin Account - Full system access
  User ID: 1

✓ CREATED: staff@library.test
  Name: Library Staff
  Role: STAFF
  Description: Staff Account - Staff member operations
  User ID: 2

✓ CREATED: patron.reader@library.test
  Name: Reader Patron
  Role: PATRON
  Description: Patron 1 - Regular patron
  User ID: 3

✓ CREATED: patron.active@library.test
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

✓ VERIFIED: admin@library.test
  ID: 1
  Name: Admin User
  Role: ADMIN
  Status: active
  ...
```

### Idempotency

The seed script is idempotent - running it multiple times will:

- Skip existing accounts (no duplicates)
- Create only new accounts
- Report which accounts were created and which were skipped

---

## Troubleshooting

### Account Already Exists

If you see "Account already exists" message when running the script:

```bash
# Delete test accounts (be careful!)
docker exec lsc-backend psql -U lsc lsc_library -c \
  "DELETE FROM users WHERE email LIKE '%@library.test';"

# Then re-run the seed script
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

### Password Verification Failure

If you cannot login with test credentials:

1. Verify password is correct (case-sensitive)
2. Verify email address is exact (case-insensitive for email)
3. Check that account status is ACTIVE
4. Verify database connection is working

### Permission Denied

If you get permission errors:

1. Check that user role matches the action being attempted
2. Verify token is still valid (tokens expire)
3. Check that user has required permissions for endpoint

---

## API Testing Tools

### Using curl

```bash
# Login and save token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }' | jq -r '.access_token')

# Use token in requests
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/v1/users
```

### Using Postman

1. Create POST request to `/auth/login`
2. Send credentials in JSON body
3. Copy `access_token` from response
4. Set Authorization header: `Bearer {access_token}`
5. Make requests to protected endpoints

### Using Python Requests

```python
import requests

BASE_URL = "http://localhost:8000/api/v1"

# Login
response = requests.post(
    f"{BASE_URL}/auth/login",
    json={
        "email": "admin@library.test",
        "password": "Admin123!"
    }
)
token = response.json()["access_token"]

# Make authenticated request
headers = {"Authorization": f"Bearer {token}"}
users = requests.get(f"{BASE_URL}/users", headers=headers)
print(users.json())
```

---

## Security Notes

- These are TEST ACCOUNTS ONLY - never use in production
- Passwords are intentionally simple for testing ease
- All test accounts have `email_verified=true` to skip email verification
- Test accounts should be deleted before deploying to production
- Database should be reset for each testing cycle
- Do not expose these credentials in version control or logs

---

## Related Documentation

- [API Documentation](./API.md)
- [Backend Setup](./SETUP.md)
- [Database Schema](./DATABASE.md)
- [Authentication](./AUTH.md)

---

*Last Updated: February 2, 2026*
*LSC Library System - Backend Test Accounts*
