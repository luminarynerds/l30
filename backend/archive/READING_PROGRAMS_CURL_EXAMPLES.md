# Reading Programs API - Curl Examples

Complete curl command examples organized by use case for testing the Reading Programs REST API.

## Prerequisites

Replace these placeholders with actual values:
- `YOUR_BASE_URL` = `http://localhost:8000` (or your deployment URL)
- `YOUR_STAFF_TOKEN` = Valid JWT token for staff/admin user
- `YOUR_USER_TOKEN` = Valid JWT token for regular user
- `PROGRAM_ID` = ID of a reading program (e.g., 1)
- `REGISTRATION_ID` = ID of a registration (e.g., 42)

## Getting Tokens

### Staff Login
```bash
curl -X POST "YOUR_BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "staff_user",
    "password": "staff_password"
  }' | jq -r '.access_token'
```

### User Login
```bash
curl -X POST "YOUR_BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "regular_user",
    "password": "user_password"
  }' | jq -r '.access_token'
```

Store tokens in variables:
```bash
STAFF_TOKEN=$(curl -s -X POST "YOUR_BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "staff_user", "password": "staff_password"}' | jq -r '.access_token')

USER_TOKEN=$(curl -s -X POST "YOUR_BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "regular_user", "password": "user_password"}' | jq -r '.access_token')

BASE_URL="http://localhost:8000"
```

## 1. Program Management Examples

### List All Programs
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json"
```

### List Active Programs Only
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?active_only=true" \
  -H "Content-Type: application/json"
```

### Filter Programs by Type
```bash
# Summer programs
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?program_type=summer" \
  -H "Content-Type: application/json"

# Winter programs
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?program_type=winter" \
  -H "Content-Type: application/json"

# Year-round programs
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?program_type=year_round" \
  -H "Content-Type: application/json"
```

### Paginate Programs
```bash
# Get first 25 programs
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?limit=25&offset=0" \
  -H "Content-Type: application/json"

# Get next page
curl -X GET "$BASE_URL/api/v1/reading-programs/programs?limit=25&offset=25" \
  -H "Content-Type: application/json"
```

### Get Specific Program Details
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1" \
  -H "Content-Type: application/json"
```

### Create a New Summer Reading Program (Staff Only)
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{
    "name": "Summer Reading Challenge 2025",
    "description": "Read 12 books this summer and earn cool prizes!",
    "program_type": "summer",
    "age_group": "Children",
    "target_age_min": 8,
    "target_age_max": 12,
    "start_date": "2025-06-01",
    "end_date": "2025-08-31",
    "reading_goal_type": "books",
    "reading_goal_value": 12,
    "is_active": true,
    "is_school_program": false,
    "partner_id": null,
    "curriculum_alignment": null,
    "grade_levels": [],
    "reading_levels": []
  }'
```

### Create a School Partnership Program (Staff Only)
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{
    "name": "Lincoln Elementary Reading Initiative",
    "description": "Reading program for Lincoln Elementary students",
    "program_type": "year_round",
    "age_group": "Children",
    "target_age_min": 9,
    "target_age_max": 10,
    "start_date": "2024-09-01",
    "end_date": "2025-06-30",
    "reading_goal_type": "minutes",
    "reading_goal_value": 100,
    "is_active": true,
    "is_school_program": true,
    "partner_id": 5,
    "curriculum_alignment": "Language Arts",
    "grade_levels": ["4", "5"],
    "reading_levels": ["4.0", "4.5", "5.0"]
  }'
```

### Create a Teen/Young Adult Program
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{
    "name": "Teen Book Club Challenge",
    "description": "Join teens across the city in reading exciting books",
    "program_type": "year_round",
    "age_group": "Teens",
    "target_age_min": 13,
    "target_age_max": 18,
    "start_date": "2024-01-01",
    "end_date": "2025-12-31",
    "reading_goal_type": "books",
    "reading_goal_value": 10,
    "is_active": true,
    "is_school_program": false,
    "grade_levels": ["9", "10", "11", "12"],
    "reading_levels": ["8.0", "9.0", "10.0"]
  }'
```

### Update a Program (Staff Only)
```bash
curl -X PUT "$BASE_URL/api/v1/reading-programs/programs/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{
    "name": "Summer Reading Challenge 2025 - Extended",
    "description": "Read 12 books this summer and earn cool prizes! Extended through Sept 30.",
    "program_type": "summer",
    "age_group": "Children",
    "target_age_min": 8,
    "target_age_max": 12,
    "start_date": "2025-06-01",
    "end_date": "2025-09-30",
    "reading_goal_type": "books",
    "reading_goal_value": 12,
    "is_active": true,
    "is_school_program": false,
    "grade_levels": [],
    "reading_levels": []
  }'
```

### Archive a Program (Staff Only - Soft Delete)
```bash
curl -X DELETE "$BASE_URL/api/v1/reading-programs/programs/1" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

## 2. Registration Management Examples

### Register for a Program (Current User)
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/join" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "program_id": 1,
    "goal_target": null
  }'
```

### Register with Personal Goal Override
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/join" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "program_id": 1,
    "goal_target": 15
  }'
```

### Get User's Program Registrations
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/my-programs" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### View All Registrations for a Program (Staff Only)
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/registrations?program_id=1" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### View All Registrations with Pagination (Staff Only)
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/registrations?program_id=1&limit=25&offset=0" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### Get Specific Registration Details
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/registrations/42" \
  -H "Authorization: Bearer $USER_TOKEN"
```

## 3. Reading Log Examples

### Log a Reading Session
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 1,
    "minutes_read": 45,
    "pages_read": 150,
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "notes": "Finished chapter 3, really enjoying it!",
    "rating": 5,
    "book_cover_url": "https://example.com/covers/gatsby.jpg"
  }'
```

### Log Reading Without Book Details
```bash
curl -X POST "$BASE_URL/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 0,
    "minutes_read": 30,
    "pages_read": 45,
    "notes": "Read library newsletter"
  }'
```

### Log Multiple Short Sessions
```bash
# Morning reading
curl -X POST "$BASE_URL/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 0,
    "minutes_read": 20,
    "pages_read": 30,
    "notes": "Morning reading before school"
  }'

# Evening reading
curl -X POST "$BASE_URL/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 0,
    "minutes_read": 25,
    "pages_read": 40,
    "notes": "Evening reading before bed"
  }'
```

### Get User's Reading Logs
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/log-entries/my" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### Get Reading Logs with Pagination
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/log-entries/my?limit=10&offset=0" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### Get All Reading Logs for Staff Review
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/log-entries" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

## 4. Progress and Statistics Examples

### Get Detailed Progress for a Registration
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/progress/42" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### Get All User's Progress Information
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/progress" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### Get Program Statistics
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/statistics/1" \
  -H "Content-Type: application/json"
```

### View Program Leaderboard - Books Read
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1/leaderboard?metric=books&limit=20" \
  -H "Content-Type: application/json"
```

### View Program Leaderboard - Minutes Read
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1/leaderboard?metric=minutes&limit=20" \
  -H "Content-Type: application/json"
```

### View Program Leaderboard - Pages Read
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1/leaderboard?metric=pages&limit=20" \
  -H "Content-Type: application/json"
```

### View Program Leaderboard - Achievements
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1/leaderboard?metric=achievements&limit=20" \
  -H "Content-Type: application/json"
```

### Get Top 10 Readers
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/programs/1/leaderboard?metric=books&limit=10" \
  -H "Content-Type: application/json"
```

## 5. Achievement and Streak Examples

### Get Reading Streak Information
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/registrations/42/streak" \
  -H "Authorization: Bearer $USER_TOKEN"
```

### Get Badge/Achievement Progress
```bash
curl -X GET "$BASE_URL/api/v1/reading-programs/registrations/42/badges" \
  -H "Authorization: Bearer $USER_TOKEN"
```

## 6. Useful Bash Script Examples

### Complete Workflow Example
```bash
#!/bin/bash

BASE_URL="http://localhost:8000"

# 1. Login as staff
echo "Logging in as staff..."
STAFF_TOKEN=$(curl -s -X POST "$BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "staff", "password": "password"}' | jq -r '.access_token')

# 2. Create a program
echo "Creating program..."
PROGRAM=$(curl -s -X POST "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{
    "name": "Test Summer Reading 2025",
    "program_type": "summer",
    "start_date": "2025-06-01",
    "end_date": "2025-08-31",
    "reading_goal_type": "books",
    "reading_goal_value": 10,
    "is_active": true,
    "is_school_program": false,
    "grade_levels": [],
    "reading_levels": []
  }')

PROGRAM_ID=$(echo $PROGRAM | jq -r '.id')
echo "Program created with ID: $PROGRAM_ID"

# 3. Login as user
echo "Logging in as user..."
USER_TOKEN=$(curl -s -X POST "$BASE_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "user", "password": "password"}' | jq -r '.access_token')

# 4. User registers for program
echo "Registering user for program..."
REGISTRATION=$(curl -s -X POST "$BASE_URL/api/v1/reading-programs/join" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d "{\"program_id\": $PROGRAM_ID, \"goal_target\": null}")

REGISTRATION_ID=$(echo $REGISTRATION | jq -r '.id')
echo "User registered with registration ID: $REGISTRATION_ID"

# 5. Log reading activity
echo "Logging reading activity..."
for i in {1..5}; do
  curl -s -X POST "$BASE_URL/api/v1/reading-programs/log-reading" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $USER_TOKEN" \
    -d "{
      \"registration_id\": $REGISTRATION_ID,
      \"books_read\": 1,
      \"minutes_read\": 45,
      \"pages_read\": 150,
      \"title\": \"Book $i\",
      \"author\": \"Author Name\",
      \"rating\": 4
    }" > /dev/null
  echo "  Logged book $i"
done

# 6. Check progress
echo "Checking user progress..."
curl -s -X GET "$BASE_URL/api/v1/reading-programs/my-programs" \
  -H "Authorization: Bearer $USER_TOKEN" | jq '.[0] | {
    program_id,
    total_books,
    total_minutes,
    progress_percentage
  }'

# 7. View leaderboard
echo "Top readers:"
curl -s -X GET "$BASE_URL/api/v1/reading-programs/programs/$PROGRAM_ID/leaderboard?metric=books&limit=5" \
  -H "Content-Type: application/json" | jq '.entries[].{rank, display_name, total_books}'

echo "Workflow complete!"
```

### Batch Registration Script
```bash
#!/bin/bash

BASE_URL="http://localhost:8000"
PROGRAM_ID=1
STAFF_TOKEN="your_staff_token"
USER_IDS=(123 124 125 126 127 128)

echo "Registering $((${#USER_IDS[@]})) users for program $PROGRAM_ID..."

for USER_ID in "${USER_IDS[@]}"; do
  # Get user token (assuming token endpoint)
  TOKEN=$(curl -s -X POST "$BASE_URL/api/v1/auth/user/$USER_ID/token" \
    -H "Authorization: Bearer $STAFF_TOKEN" | jq -r '.access_token')

  # Register user
  RESULT=$(curl -s -X POST "$BASE_URL/api/v1/reading-programs/join" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"program_id\": $PROGRAM_ID, \"goal_target\": null}")

  if echo $RESULT | jq -e '.id' > /dev/null 2>&1; then
    echo "  ✓ User $USER_ID registered"
  else
    echo "  ✗ User $USER_ID failed: $(echo $RESULT | jq -r '.detail // .error.message')"
  fi
done

echo "Batch registration complete!"
```

### Statistics Report Script
```bash
#!/bin/bash

BASE_URL="http://localhost:8000"
PROGRAM_ID=1

echo "=== PROGRAM STATISTICS REPORT ==="
echo ""

# Get program info
PROGRAM=$(curl -s -X GET "$BASE_URL/api/v1/reading-programs/programs/$PROGRAM_ID" \
  -H "Content-Type: application/json")

echo "Program: $(echo $PROGRAM | jq -r '.name')"
echo "Type: $(echo $PROGRAM | jq -r '.program_type')"
echo "Period: $(echo $PROGRAM | jq -r '.start_date') to $(echo $PROGRAM | jq -r '.end_date')"
echo ""

# Get statistics
STATS=$(curl -s -X GET "$BASE_URL/api/v1/reading-programs/statistics/$PROGRAM_ID" \
  -H "Content-Type: application/json")

echo "Total Participants: $(echo $STATS | jq '.total_participants')"
echo "Active Participants: $(echo $STATS | jq '.active_participants')"
echo "Total Books Read: $(echo $STATS | jq '.total_books_read')"
echo "Total Minutes Read: $(echo $STATS | jq '.total_minutes_read')"
echo "Completion Rate: $(echo $STATS | jq '.completion_rate')%"
echo ""

# Get top 5 readers
echo "=== TOP 5 READERS ==="
LEADERBOARD=$(curl -s -X GET "$BASE_URL/api/v1/reading-programs/programs/$PROGRAM_ID/leaderboard?metric=books&limit=5" \
  -H "Content-Type: application/json")

echo $LEADERBOARD | jq -r '.entries[] | "\(.rank). \(.display_name) - \(.total_books) books"'

echo ""
echo "Report generated: $(date)"
```

## Tips and Tricks

### Pretty Print JSON Response
```bash
curl ... | jq '.'
```

### Extract Specific Field
```bash
curl ... | jq -r '.id'
```

### Save Response to File
```bash
curl ... -o response.json
```

### Test with Dry Run (No Changes)
```bash
# Use GET instead of POST/PUT
curl -X GET "$BASE_URL/api/v1/reading-programs/programs" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### Check Response Headers
```bash
curl -i ...
```

### Follow Redirects
```bash
curl -L ...
```

### Set Custom User Agent
```bash
curl -A "MyApp/1.0" ...
```

### Verbose Output
```bash
curl -v ...
```

## Common Issues and Solutions

### "401 Unauthorized"
```bash
# Verify token is not expired
# Check token format has "Bearer " prefix
# Ensure token is for correct user type (staff vs regular)
```

### "403 Forbidden"
```bash
# Verify user has staff role for admin endpoints
# Check organization permissions
# Use staff token for staff-only endpoints
```

### "404 Not Found"
```bash
# Verify the ID exists
# Check for archived programs (is_active=false)
# Ensure correct API version in path (/api/v1/)
```

### "422 Unprocessable Entity"
```bash
# Check date format: YYYY-MM-DD for dates
# Verify end_date is after start_date
# Ensure all required fields are provided
# Check field value constraints
```

### JSON Parsing Errors
```bash
# Pretty print to see actual response: curl ... | jq '.'
# Check Content-Type header is application/json
# Verify response contains valid JSON
```
