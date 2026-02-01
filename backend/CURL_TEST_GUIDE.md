# Curl Testing Guide - Reading Programs Simplified Endpoints

This guide provides step-by-step curl commands to test all 4 new reading programs endpoints.

## Prerequisites

1. **Backend running:** `python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. **Environment variables set:** DATABASE_URL, SECRET_KEY, etc.
3. **Database initialized:** With migrations run
4. **Test user created:** Email: testuser@example.com, Password: TestPassword123!
5. **Reading program created:** A program must exist with id=2 (or adjust below)

## Setup Steps

### Step 1: Create a Test User (if not exists)

```bash
# Register a new user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!",
    "first_name": "Test",
    "last_name": "User"
  }'
```

Expected Response (201 Created):
```json
{
  "id": 1,
  "email": "testuser@example.com",
  "first_name": "Test",
  "last_name": "User",
  "role": "patron"
}
```

### Step 2: Get Authentication Token

```bash
# Login to get JWT token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }'
```

Expected Response (200 OK):
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "testuser@example.com",
    "role": "patron"
  }
}
```

**Save the token:**
```bash
export TOKEN="<access_token_from_response>"
```

### Step 3: Create a Reading Program (if not exists)

```bash
# First, get/create staff token (or use admin panel)
curl -X POST http://localhost:8000/api/v1/reading-programs/programs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Summer Reading Challenge 2024",
    "description": "Join us for summer reading fun!",
    "program_type": "summer",
    "age_group": "All Ages",
    "start_date": "2024-01-01",
    "end_date": "2024-12-31",
    "reading_goal_type": "minutes",
    "reading_goal_value": 1000,
    "is_active": true
  }'
```

Expected Response (201 Created):
```json
{
  "id": 2,
  "name": "Summer Reading Challenge 2024",
  "program_type": "summer",
  "start_date": "2024-01-01",
  "end_date": "2024-12-31",
  "reading_goal_type": "minutes",
  "reading_goal_value": 1000,
  "is_active": true,
  "registration_count": 0,
  "total_minutes_read": 0,
  "total_books_read": 0
}
```

**Save program ID:**
```bash
export PROGRAM_ID="2"
```

---

## Test Endpoint 1: POST /reading-programs/join

### Test 1.1: Successfully Join a Program

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/join \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"program_id\": $PROGRAM_ID}"
```

Expected Response (201 Created):
```json
{
  "id": 1,
  "user_id": 1,
  "program_id": 2,
  "registered_at": "2024-02-01T18:00:00",
  "goal_target": 1000,
  "total_minutes": 0,
  "total_books": 0,
  "total_pages": 0,
  "progress_percentage": 0.0
}
```

**Save registration ID:**
```bash
export REGISTRATION_ID="1"
```

### Test 1.2: Try to Join Again (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/join \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"program_id\": $PROGRAM_ID}"
```

Expected Response (400 Bad Request):
```json
{
  "detail": "Already registered for this program"
}
```

### Test 1.3: Join Nonexistent Program (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/join \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"program_id": 99999}'
```

Expected Response (404 Not Found):
```json
{
  "detail": "Program not found"
}
```

### Test 1.4: Join Without Authentication (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/join \
  -H "Content-Type: application/json" \
  -d "{\"program_id\": $PROGRAM_ID}"
```

Expected Response (401 Unauthorized):
```json
{
  "detail": "Not authenticated"
}
```

---

## Test Endpoint 2: GET /reading-programs/my-programs

### Test 2.1: Get My Programs After Join

```bash
curl -X GET http://localhost:8000/api/v1/reading-programs/my-programs \
  -H "Authorization: Bearer $TOKEN"
```

Expected Response (200 OK):
```json
[
  {
    "program_id": 2,
    "program_name": "Summer Reading Challenge 2024",
    "registration_id": 1,
    "total_minutes": 0,
    "total_books": 0,
    "total_pages": 0,
    "progress_percentage": 0.0,
    "goal_target": 1000,
    "days_participated": 0
  }
]
```

### Test 2.2: Get My Programs Without Authentication (Should Fail)

```bash
curl -X GET http://localhost:8000/api/v1/reading-programs/my-programs
```

Expected Response (401 Unauthorized):
```json
{
  "detail": "Not authenticated"
}
```

---

## Test Endpoint 3: GET /reading-programs/progress

### Test 3.1: Get Progress (Empty)

```bash
curl -X GET http://localhost:8000/api/v1/reading-programs/progress \
  -H "Authorization: Bearer $TOKEN"
```

Expected Response (200 OK):
```json
[
  {
    "program_id": 2,
    "program_name": "Summer Reading Challenge 2024",
    "registration_id": 1,
    "total_minutes": 0,
    "total_books": 0,
    "total_pages": 0,
    "progress_percentage": 0.0,
    "goal_target": 1000,
    "days_participated": 0
  }
]
```

---

## Test Endpoint 4: POST /reading-programs/log-reading

### Test 4.1: Log Reading Successfully

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"The Great Gatsby\",
    \"pages_read\": 80,
    \"reading_minutes\": 45,
    \"notes\": \"Finished chapter 3\"
  }"
```

Expected Response (201 Created):
```json
{
  "id": 1,
  "registration_id": 1,
  "logged_at": "2024-02-01T18:00:00",
  "books_read": 1,
  "minutes_read": 45,
  "pages_read": 80,
  "title": "The Great Gatsby",
  "author": null,
  "notes": "Finished chapter 3",
  "rating": null,
  "book_cover_url": null
}
```

### Test 4.2: Log More Reading

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"To Kill a Mockingbird\",
    \"pages_read\": 100,
    \"reading_minutes\": 60,
    \"notes\": \"Great story\"
  }"
```

Expected Response (201 Created):
```json
{
  "id": 2,
  "registration_id": 1,
  "logged_at": "2024-02-01T18:05:00",
  "books_read": 1,
  "minutes_read": 60,
  "pages_read": 100,
  "title": "To Kill a Mockingbird",
  "author": null,
  "notes": "Great story",
  "rating": null,
  "book_cover_url": null
}
```

### Test 4.3: Check Updated Progress

```bash
curl -X GET http://localhost:8000/api/v1/reading-programs/progress \
  -H "Authorization: Bearer $TOKEN"
```

Expected Response (200 OK):
```json
[
  {
    "program_id": 2,
    "program_name": "Summer Reading Challenge 2024",
    "registration_id": 1,
    "total_minutes": 105,
    "total_books": 2,
    "total_pages": 180,
    "progress_percentage": 10.5,
    "goal_target": 1000,
    "days_participated": 1
  }
]
```

### Test 4.4: Log Reading Without Registration (Should Fail)

```bash
# Create another program
PROGRAM_ID2="3"

curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID2,
    \"book_title\": \"Test Book\",
    \"pages_read\": 50,
    \"reading_minutes\": 30
  }"
```

Expected Response (404 Not Found):
```json
{
  "detail": "You are not registered for this program"
}
```

### Test 4.5: Log With Invalid Pages (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"Test Book\",
    \"pages_read\": 50000,
    \"reading_minutes\": 30
  }"
```

Expected Response (400 Bad Request):
```json
{
  "detail": "pages_read must be between 0 and 10000"
}
```

### Test 4.6: Log With Invalid Minutes (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"Test Book\",
    \"pages_read\": 50,
    \"reading_minutes\": 200
  }"
```

Expected Response (400 Bad Request):
```json
{
  "detail": "reading_minutes must be between 0 and 120"
}
```

### Test 4.7: Log With Zero Values

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"Test Book\",
    \"pages_read\": 0,
    \"reading_minutes\": 0,
    \"notes\": \"Just recording the book\"
  }"
```

Expected Response (201 Created):
```json
{
  "id": 3,
  "registration_id": 1,
  "logged_at": "2024-02-01T18:10:00",
  "books_read": 0,
  "minutes_read": 0,
  "pages_read": 0,
  "title": "Test Book",
  "author": null,
  "notes": "Just recording the book",
  "rating": null,
  "book_cover_url": null
}
```

### Test 4.8: Log Without Authentication (Should Fail)

```bash
curl -X POST http://localhost:8000/api/v1/reading-programs/log-reading \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"Test Book\",
    \"pages_read\": 50,
    \"reading_minutes\": 30
  }"
```

Expected Response (401 Unauthorized):
```json
{
  "detail": "Not authenticated"
}
```

---

## Complete Workflow Test Script

Save as `test_endpoints.sh`:

```bash
#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:8000/api/v1"

echo "=== Reading Programs Simplified Endpoints Test ==="
echo ""

# Login
echo "1. Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.access_token')
PROGRAM_ID="2"

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo -e "${RED}Failed to get token${NC}"
  echo $LOGIN_RESPONSE
  exit 1
fi

echo -e "${GREEN}Token obtained${NC}"
echo ""

# Join program
echo "2. Joining reading program..."
JOIN_RESPONSE=$(curl -s -X POST $BASE_URL/reading-programs/join \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"program_id\": $PROGRAM_ID}")

REGISTRATION_ID=$(echo $JOIN_RESPONSE | jq -r '.id')
if [ "$REGISTRATION_ID" != "null" ] && [ ! -z "$REGISTRATION_ID" ]; then
  echo -e "${GREEN}Successfully joined program (Registration ID: $REGISTRATION_ID)${NC}"
else
  echo -e "${RED}Failed to join program${NC}"
  echo $JOIN_RESPONSE
fi
echo ""

# Get my programs
echo "3. Getting my programs..."
MY_PROGRAMS=$(curl -s -X GET $BASE_URL/reading-programs/my-programs \
  -H "Authorization: Bearer $TOKEN")

PROGRAM_COUNT=$(echo $MY_PROGRAMS | jq '. | length')
echo -e "${GREEN}Retrieved $PROGRAM_COUNT program(s)${NC}"
echo $MY_PROGRAMS | jq '.'
echo ""

# Log reading
echo "4. Logging reading activity..."
LOG_RESPONSE=$(curl -s -X POST $BASE_URL/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"The Great Gatsby\",
    \"pages_read\": 80,
    \"reading_minutes\": 45,
    \"notes\": \"Finished chapter 3\"
  }")

LOG_ID=$(echo $LOG_RESPONSE | jq -r '.id')
if [ "$LOG_ID" != "null" ] && [ ! -z "$LOG_ID" ]; then
  echo -e "${GREEN}Successfully logged reading (Log ID: $LOG_ID)${NC}"
else
  echo -e "${RED}Failed to log reading${NC}"
  echo $LOG_RESPONSE
fi
echo ""

# Log more reading
echo "5. Logging more reading activity..."
curl -s -X POST $BASE_URL/reading-programs/log-reading \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"program_id\": $PROGRAM_ID,
    \"book_title\": \"To Kill a Mockingbird\",
    \"pages_read\": 100,
    \"reading_minutes\": 60
  }" > /dev/null

echo -e "${GREEN}Additional reading logged${NC}"
echo ""

# Get progress
echo "6. Getting progress..."
PROGRESS=$(curl -s -X GET $BASE_URL/reading-programs/progress \
  -H "Authorization: Bearer $TOKEN")

echo -e "${GREEN}Progress retrieved${NC}"
echo $PROGRESS | jq '.[]'
echo ""

echo -e "${GREEN}=== All tests completed ===${NC}"
```

Run with:
```bash
chmod +x test_endpoints.sh
./test_endpoints.sh
```

---

## Expected Output Summary

After running all tests, you should see:
- Join: 201 Created (1st time), 400 Bad Request (2nd time)
- My Programs: 200 OK with 1 program
- Progress: 200 OK with progress details
- Log Reading: 201 Created for each log entry
- Progress After Logging: 200 OK with updated stats

---

## Troubleshooting

### Issue: "Not authenticated"
**Solution:** Ensure token is included in Authorization header and hasn't expired

### Issue: "Program not found"
**Solution:** Verify program_id exists in database, adjust PROGRAM_ID in commands

### Issue: "You are not registered for this program"
**Solution:** Join the program first using the /join endpoint

### Issue: "Already registered for this program"
**Solution:** This is expected when trying to join twice - use a different program_id

### Issue: "Program is not active"
**Solution:** Verify program's is_active flag is true and dates are current

### Issue: CORS error
**Solution:** Backend CORS is configured for localhost by default

---

## Database Query to Verify Results

```sql
-- Check registrations
SELECT * FROM reading_registrations WHERE user_id = (SELECT id FROM users WHERE email = 'testuser@example.com');

-- Check log entries
SELECT le.* FROM reading_log_entries le
JOIN reading_registrations rr ON le.registration_id = rr.id
WHERE rr.user_id = (SELECT id FROM users WHERE email = 'testuser@example.com');

-- Check totals
SELECT
  SUM(le.minutes_read) as total_minutes,
  SUM(le.books_read) as total_books,
  SUM(le.pages_read) as total_pages
FROM reading_log_entries le
JOIN reading_registrations rr ON le.registration_id = rr.id
WHERE rr.user_id = (SELECT id FROM users WHERE email = 'testuser@example.com');
```
