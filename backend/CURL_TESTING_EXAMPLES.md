# Curl Testing Examples for Test Accounts

## Quick Reference

**Base URL**: `http://localhost:8000/api/v1`

**Test Accounts**:
- Admin: `admin@library.test` / `Admin123!`
- Staff: `staff@library.test` / `Staff123!`
- Patron: `patron.reader@library.test` / `Patron123!`
- Active Patron: `patron.active@library.test` / `Patron123!`

---

## Authentication Examples

### 1. Login - Admin

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }'
```

**Response**:
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh_token": "base64_encoded_token",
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

### 2. Login - Staff

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "staff@library.test",
    "password": "Staff123!"
  }'
```

### 3. Login - Patron

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patron.reader@library.test",
    "password": "Patron123!"
  }'
```

---

## Saving and Using Tokens

### Save Token to Variable

```bash
# Login and extract token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }' | jq -r '.access_token')

# Verify token was captured
echo "Token: $TOKEN"

# Use in subsequent requests
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/v1/users/me
```

### Save All Response Data

```bash
# Login and save full response
RESPONSE=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }')

# Extract components
TOKEN=$(echo $RESPONSE | jq -r '.access_token')
REFRESH=$(echo $RESPONSE | jq -r '.refresh_token')
USER_ID=$(echo $RESPONSE | jq -r '.user.id')

echo "Access Token: $TOKEN"
echo "Refresh Token: $REFRESH"
echo "User ID: $USER_ID"
```

---

## User Profile Endpoints

### Get Current User Profile

```bash
TOKEN="your_access_token_here"

curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

**Response**:
```json
{
  "id": 1,
  "email": "admin@library.test",
  "first_name": "Admin",
  "last_name": "User",
  "full_name": "Admin User",
  "role": "ADMIN",
  "is_active": true,
  "patron_status": "active",
  "created_at": "2026-02-02T10:30:45.123456+00:00",
  "updated_at": "2026-02-02T10:30:45.123456+00:00"
}
```

### Get Specific User (Admin Only)

```bash
ADMIN_TOKEN="admin_access_token"

curl -X GET http://localhost:8000/api/v1/users/1 \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Update Own Profile (Any User)

```bash
TOKEN="your_access_token_here"

curl -X PATCH http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Updated",
    "last_name": "Name"
  }'
```

---

## User Management Endpoints (Admin Only)

### List All Users

```bash
ADMIN_TOKEN="admin_access_token"

curl -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

**Query Parameters**:
```bash
# With pagination
curl -X GET "http://localhost:8000/api/v1/users?skip=0&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# Filter by role
curl -X GET "http://localhost:8000/api/v1/users?role=PATRON" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# Search by email
curl -X GET "http://localhost:8000/api/v1/users?email=patron" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Create New User

```bash
ADMIN_TOKEN="admin_access_token"

curl -X POST http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@library.test",
    "password": "NewPass123!",
    "first_name": "New",
    "last_name": "User",
    "role": "PATRON"
  }'
```

### Update User (Admin Only)

```bash
ADMIN_TOKEN="admin_access_token"
USER_ID=2

curl -X PATCH http://localhost:8000/api/v1/users/$USER_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "STAFF",
    "is_active": true
  }'
```

### Delete User (Admin Only)

```bash
ADMIN_TOKEN="admin_access_token"
USER_ID=2

curl -X DELETE http://localhost:8000/api/v1/users/$USER_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## Token Management

### Refresh Access Token

```bash
REFRESH_TOKEN="your_refresh_token_here"

curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{
    \"refresh_token\": \"$REFRESH_TOKEN\"
  }"
```

**Response**:
```json
{
  "access_token": "new_access_token_here",
  "token_type": "bearer"
}
```

### Logout (Blacklist Token)

```bash
TOKEN="your_access_token_here"

curl -X POST http://localhost:8000/api/v1/auth/logout \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

---

## Role-Based Access Testing

### Test Admin Access

```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@library.test", "password": "Admin123!"}' \
  | jq -r '.access_token')

# Should succeed (200 OK)
curl -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Test Patron Access (Should Fail)

```bash
PATRON_TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "patron.reader@library.test", "password": "Patron123!"}' \
  | jq -r '.access_token')

# Should fail (403 Forbidden)
curl -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $PATRON_TOKEN"
```

### Test Staff Access

```bash
STAFF_TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "staff@library.test", "password": "Staff123!"}' \
  | jq -r '.access_token')

# Should succeed (200 OK) - staff can manage patrons
curl -X GET http://localhost:8000/api/v1/patrons \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

---

## Error Testing

### Test Invalid Credentials

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "WrongPassword123!"
  }'
```

**Response** (401):
```json
{
  "detail": "Invalid credentials"
}
```

### Test Missing Required Field

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test"
  }'
```

**Response** (422):
```json
{
  "detail": [
    {
      "loc": ["body", "password"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

### Test Invalid Token

```bash
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer invalid_token_here"
```

**Response** (401):
```json
{
  "detail": "Invalid credentials"
}
```

### Test Missing Token

```bash
curl -X GET http://localhost:8000/api/v1/users/me
```

**Response** (401):
```json
{
  "detail": "Not authenticated"
}
```

---

## Batch Testing Script

Save as `test_accounts.sh`:

```bash
#!/bin/bash

BASE_URL="http://localhost:8000/api/v1"

echo "=== LSC Library Test Accounts Testing ==="
echo ""

# Test Admin Login
echo "1. Testing Admin Login..."
ADMIN_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }')

ADMIN_TOKEN=$(echo $ADMIN_RESPONSE | jq -r '.access_token')
echo "Admin Token: $ADMIN_TOKEN"
echo ""

# Test Staff Login
echo "2. Testing Staff Login..."
STAFF_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "staff@library.test",
    "password": "Staff123!"
  }')

STAFF_TOKEN=$(echo $STAFF_RESPONSE | jq -r '.access_token')
echo "Staff Token: $STAFF_TOKEN"
echo ""

# Test Patron Login
echo "3. Testing Patron Login..."
PATRON_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patron.reader@library.test",
    "password": "Patron123!"
  }')

PATRON_TOKEN=$(echo $PATRON_RESPONSE | jq -r '.access_token')
echo "Patron Token: $PATRON_TOKEN"
echo ""

# Test Admin Can List Users
echo "4. Testing Admin Can List Users..."
USERS=$(curl -s -X GET $BASE_URL/users \
  -H "Authorization: Bearer $ADMIN_TOKEN")
USER_COUNT=$(echo $USERS | jq '.[] | length')
echo "Users Found: $USER_COUNT"
echo ""

# Test Patron Cannot List Users
echo "5. Testing Patron Cannot List Users..."
FORBIDDEN=$(curl -s -X GET $BASE_URL/users \
  -H "Authorization: Bearer $PATRON_TOKEN")
ERROR=$(echo $FORBIDDEN | jq -r '.detail' 2>/dev/null || echo "OK")
if [ "$ERROR" = "OK" ]; then
  echo "✗ FAILED - Patron should not have access"
else
  echo "✓ PASSED - Patron access denied as expected"
fi
echo ""

# Test Get Current User
echo "6. Testing Get Current User Profile..."
PROFILE=$(curl -s -X GET $BASE_URL/users/me \
  -H "Authorization: Bearer $PATRON_TOKEN")
NAME=$(echo $PROFILE | jq -r '.full_name')
echo "Current User: $NAME"
echo ""

echo "=== All Tests Completed ==="
```

Run with:
```bash
chmod +x test_accounts.sh
./test_accounts.sh
```

---

## JSON Pretty Printing

### Using jq

```bash
# Login with pretty output
curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }' | jq '.'

# Extract specific fields
curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }' | jq '.user | {id, email, role}'
```

### Using Python

```bash
curl -s http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## Testing with Headers

### View Response Headers

```bash
curl -i -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

### Custom Headers

```bash
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json" \
  -H "User-Agent: TestClient/1.0"
```

---

## Advanced Testing

### Test with Different Content Types

```bash
# JSON (default)
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@library.test", "password": "Admin123!"}'

# Form encoded
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "email=admin@library.test&password=Admin123!"
```

### Test with Request Timeout

```bash
# 5 second timeout
curl --max-time 5 \
  -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

### Test with Verbose Output

```bash
# Show request and response details
curl -v -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"

# Show only headers
curl -i -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## Performance Testing

### Concurrent Requests

```bash
# Using GNU Parallel
parallel 'curl -s http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer '$TOKEN'" ::: {1..10}

# Using Bash background jobs
for i in {1..10}; do
  curl -s http://localhost:8000/api/v1/users/me \
    -H "Authorization: Bearer $TOKEN" &
done
wait
```

### Measure Response Time

```bash
curl -w "Response time: %{time_total}s\n" \
  -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## Debugging Tips

### Check if API is Running

```bash
curl -s http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" | head -c 100
```

### Test Database Connection

```bash
# Via API (should return user data)
curl -s -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.id'

# Direct database
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "SELECT COUNT(*) FROM users;"
```

### Save Full Response to File

```bash
curl -s -X GET http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" > users_response.json

cat users_response.json | jq '.'
```

---

## Tips and Tricks

### One-liner: Full Test Flow

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '{"email":"admin@library.test","password":"Admin123!"}' | jq -r '.access_token') && curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/users/me | jq '.'
```

### Create Alias for Frequent Tests

```bash
# Add to ~/.bashrc or ~/.zshrc
alias test-login='curl -s -X POST http://localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '\''{\"email\":\"admin@library.test\",\"password\":\"Admin123!\"}'\'' | jq'
```

### Environment Variable Setup

```bash
export API_URL="http://localhost:8000/api/v1"
export ADMIN_EMAIL="admin@library.test"
export ADMIN_PASS="Admin123!"

# Use in requests
curl -X POST $API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$ADMIN_EMAIL\", \"password\": \"$ADMIN_PASS\"}"
```

---

## Common Test Patterns

### Verify Account Created Successfully

```bash
# Login to verify account works
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@library.test","password":"Admin123!"}' | jq -r '.access_token')

# Get account info
curl -s -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" | jq '.email, .role, .is_active'
```

### Test API Availability

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
# Returns: 200 (success), 401 (auth failed), 503 (server error), etc.
```

### Bulk Test Multiple Accounts

```bash
for account in admin staff patron; do
  echo "Testing $account account..."
  curl -s -X POST http://localhost:8000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$account@library.test\",\"password\":\"$(echo $account | tr '[:lower:]' '[:upper:]')123!\"}" | jq '.user.role'
done
```

---

**Base URL**: `http://localhost:8000/api/v1`
**Last Updated**: February 2, 2026
