# Reading Programs REST API Documentation

## Overview

The Reading Programs API provides comprehensive endpoints for managing reading programs (summer reading, winter reading, year-round programs) and tracking participant progress. The API supports program creation, participant registration, reading log tracking, and statistical reporting.

## Features

- List and filter reading programs by type, active status, and school partnership
- Create, update, and archive reading programs (staff only)
- Register participants in programs
- Track reading progress (minutes, books, pages read)
- Generate program statistics and completion metrics
- Support for school-based partnerships
- Leaderboards and achievement tracking
- Reading streak management

## API Endpoints

### Program Management

#### 1. List Reading Programs

**GET** `/api/v1/reading-programs/programs`

List all reading programs with pagination and optional filters.

**Query Parameters:**
- `active_only` (boolean, default: false) - Show only active programs
- `program_type` (enum) - Filter by type: `summer`, `winter`, `year_round`, `special`
- `limit` (integer, 1-100, default: 50) - Maximum results to return
- `offset` (integer, default: 0) - Pagination offset

**Response:**
```json
{
  "items": [
    {
      "id": 1,
      "name": "Summer Reading Challenge 2024",
      "description": "Read 12 books this summer!",
      "program_type": "summer",
      "age_group": "Children",
      "target_age_min": 8,
      "target_age_max": 12,
      "start_date": "2024-06-01",
      "end_date": "2024-08-31",
      "reading_goal_type": "books",
      "reading_goal_value": 12,
      "is_active": true,
      "is_school_program": false,
      "partner_id": null,
      "curriculum_alignment": null,
      "grade_levels": [],
      "reading_levels": [],
      "created_at": "2024-01-15T10:30:00Z",
      "created_by_id": 5,
      "registration_count": 45,
      "total_minutes_read": 3240,
      "total_books_read": 89
    }
  ],
  "total": 3,
  "limit": 50,
  "offset": 0
}
```

**curl Example:**
```bash
# List all active programs
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs?active_only=true" \
  -H "Content-Type: application/json"

# Filter by program type
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs?program_type=summer" \
  -H "Content-Type: application/json"

# Pagination
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs?limit=10&offset=0" \
  -H "Content-Type: application/json"
```

#### 2. Get Program Details

**GET** `/api/v1/reading-programs/programs/{program_id}`

Get detailed information about a specific reading program.

**Path Parameters:**
- `program_id` (integer) - The program ID

**Response:** Same as program object in list response

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs/1" \
  -H "Content-Type: application/json"
```

#### 3. Create Reading Program

**POST** `/api/v1/reading-programs/programs`

Create a new reading program. **Requires staff authentication.**

**Required Headers:**
- `Authorization: Bearer {token}` - Authentication token for staff user

**Request Body:**
```json
{
  "name": "Winter Reading Challenge 2025",
  "description": "Read 5 books this winter break",
  "program_type": "winter",
  "age_group": "Teens",
  "target_age_min": 13,
  "target_age_max": 18,
  "start_date": "2024-12-15",
  "end_date": "2025-01-15",
  "reading_goal_type": "books",
  "reading_goal_value": 5,
  "is_active": true,
  "is_school_program": false,
  "partner_id": null,
  "curriculum_alignment": null,
  "grade_levels": [],
  "reading_levels": []
}
```

**Response:** Program object (201 Created)

**curl Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -d '{
    "name": "Winter Reading Challenge 2025",
    "description": "Read 5 books this winter break",
    "program_type": "winter",
    "age_group": "Teens",
    "target_age_min": 13,
    "target_age_max": 18,
    "start_date": "2024-12-15",
    "end_date": "2025-01-15",
    "reading_goal_type": "books",
    "reading_goal_value": 5,
    "is_active": true,
    "is_school_program": false,
    "grade_levels": [],
    "reading_levels": []
  }'
```

#### 4. Update Reading Program

**PUT** `/api/v1/reading-programs/programs/{program_id}`

Update an existing reading program. **Requires staff authentication.**

**Path Parameters:**
- `program_id` (integer) - The program ID

**Request Body:** Same as create (all fields required)

**Response:** Updated program object

**curl Example:**
```bash
curl -X PUT "http://localhost:8000/api/v1/reading-programs/programs/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -d '{
    "name": "Summer Reading Challenge 2024 - Updated",
    "description": "Read 12 books this summer!",
    "program_type": "summer",
    "age_group": "Children",
    "target_age_min": 8,
    "target_age_max": 12,
    "start_date": "2024-06-01",
    "end_date": "2024-08-31",
    "reading_goal_type": "books",
    "reading_goal_value": 12,
    "is_active": true,
    "is_school_program": false,
    "grade_levels": [],
    "reading_levels": []
  }'
```

#### 5. Archive Program

**DELETE** `/api/v1/reading-programs/programs/{program_id}`

Archive (soft delete) a reading program. Sets `is_active` to false. **Requires staff authentication.**

**Path Parameters:**
- `program_id` (integer) - The program ID

**Response:** 204 No Content

**curl Example:**
```bash
curl -X DELETE "http://localhost:8000/api/v1/reading-programs/programs/1" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Registration Management

#### 6. Register for Program

**POST** `/api/v1/reading-programs/join`

Register the authenticated user in a reading program.

**Required Headers:**
- `Authorization: Bearer {token}` - User authentication token

**Request Body:**
```json
{
  "program_id": 1,
  "goal_target": null
}
```

**Response:**
```json
{
  "id": 42,
  "user_id": 123,
  "program_id": 1,
  "registered_at": "2024-01-20T14:30:00Z",
  "goal_target": null,
  "total_minutes": 0,
  "total_books": 0,
  "total_pages": 0,
  "progress_percentage": 0.0
}
```

**curl Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/join" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "program_id": 1,
    "goal_target": null
  }'
```

#### 7. Get Program Registrations

**GET** `/api/v1/reading-programs/registrations`

Get all registrations for a program. **Requires staff authentication.**

**Query Parameters:**
- `program_id` (integer) - The program ID
- `limit` (integer, 1-500, default: 50) - Maximum results
- `offset` (integer, default: 0) - Pagination offset

**Response:** List of registration objects

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/registrations?program_id=1&limit=25" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

#### 8. Get Registration Details

**GET** `/api/v1/reading-programs/registrations/{registration_id}`

Get detailed progress for a specific registration. Users can view their own, staff can view any.

**Path Parameters:**
- `registration_id` (integer) - The registration ID

**Response:** Registration object with progress details

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/registrations/42" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

#### 9. Get My Registrations

**GET** `/api/v1/reading-programs/my-programs`

Get all programs the authenticated user is registered in.

**Required Headers:**
- `Authorization: Bearer {token}` - User authentication token

**Response:**
```json
[
  {
    "id": 42,
    "user_id": 123,
    "program_id": 1,
    "registered_at": "2024-01-20T14:30:00Z",
    "goal_target": null,
    "total_minutes": 320,
    "total_books": 5,
    "total_pages": 1250,
    "progress_percentage": 41.7
  }
]
```

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/my-programs" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

### Reading Log Management

#### 10. Log Reading Activity

**POST** `/api/v1/reading-programs/log-reading`

Log reading activity for a registered program. Creates a reading log entry.

**Required Headers:**
- `Authorization: Bearer {token}` - User authentication token

**Request Body:**
```json
{
  "registration_id": 42,
  "books_read": 1,
  "minutes_read": 45,
  "pages_read": 150,
  "title": "The Great Gatsby",
  "author": "F. Scott Fitzgerald",
  "notes": "Finished chapter 3",
  "rating": 5,
  "book_cover_url": "https://example.com/covers/gatsby.jpg"
}
```

**Response:** Log entry object

**curl Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 1,
    "minutes_read": 45,
    "pages_read": 150,
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "notes": "Finished chapter 3",
    "rating": 5
  }'
```

#### 11. Get My Reading Logs

**GET** `/api/v1/reading-programs/log-entries/my`

Get all reading log entries for the authenticated user.

**Query Parameters:**
- `limit` (integer, default: 50)
- `offset` (integer, default: 0)

**Response:** List of log entry objects

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/log-entries/my" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

### Statistics and Leaderboards

#### 12. Get Program Statistics

**GET** `/api/v1/reading-programs/statistics/{program_id}`

Get aggregate statistics for a reading program.

**Path Parameters:**
- `program_id` (integer) - The program ID

**Response:**
```json
{
  "program_id": 1,
  "program_name": "Summer Reading Challenge 2024",
  "total_participants": 45,
  "active_participants": 38,
  "total_minutes_read": 3240,
  "total_books_read": 89,
  "completion_rate": 72.5,
  "program_type": "summer",
  "start_date": "2024-06-01",
  "end_date": "2024-08-31"
}
```

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/statistics/1" \
  -H "Content-Type: application/json"
```

#### 13. Get Program Leaderboard

**GET** `/api/v1/reading-programs/programs/{program_id}/leaderboard`

Get leaderboard for a program (ranked by books, minutes, pages, or achievements).

**Query Parameters:**
- `metric` (enum) - Ranking metric: `books`, `minutes`, `pages`, `achievements` (default: `books`)
- `limit` (integer, 1-100, default: 50)

**Response:** Leaderboard with ranked entries

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs/1/leaderboard?metric=books&limit=20" \
  -H "Content-Type: application/json"
```

#### 14. Get Reading Progress

**GET** `/api/v1/reading-programs/progress/{registration_id}`

Get detailed progress information for a registration including log entries and achievements.

**Path Parameters:**
- `registration_id` (integer) - The registration ID

**Response:**
```json
{
  "registration": { ... },
  "program": { ... },
  "log_entries": [ ... ],
  "achievements": [ ... ],
  "total_minutes": 320,
  "total_books": 5,
  "total_pages": 1250,
  "days_participated": 12,
  "completion_percentage": 41.7
}
```

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/progress/42" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

#### 15. Get Reading Streak

**GET** `/api/v1/reading-programs/registrations/{registration_id}/streak`

Get current and longest reading streaks for a registration.

**Path Parameters:**
- `registration_id` (integer) - The registration ID

**Response:**
```json
{
  "current_streak": 12,
  "longest_streak": 25,
  "last_log_date": "2024-01-20",
  "streak_at_risk": false
}
```

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/registrations/42/streak" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

#### 16. Get Badge Progress

**GET** `/api/v1/reading-programs/registrations/{registration_id}/badges`

Get progress toward all available badges/achievements.

**Path Parameters:**
- `registration_id` (integer) - The registration ID

**Response:** List of badge objects with progress

**curl Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/registrations/42/badges" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

## Authentication

All staff-only endpoints require Bearer token authentication:

```
Authorization: Bearer {token}
```

Obtain a token by logging in through the authentication endpoint:

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "staff_user",
    "password": "password"
  }'
```

## Error Responses

Standard error response format:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Reading program with ID 999 not found",
    "details": {}
  }
}
```

Common HTTP Status Codes:
- `200 OK` - Successful GET request
- `201 Created` - Successful POST/creation
- `204 No Content` - Successful DELETE
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Staff access required
- `404 Not Found` - Resource not found
- `409 Conflict` - User already registered in program
- `422 Unprocessable Entity` - Validation error

## Examples by Use Case

### Create a Summer Reading Program

```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/programs" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -d '{
    "name": "Summer Reading Challenge 2025",
    "description": "Read 12 books this summer and earn prizes!",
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
    "grade_levels": [],
    "reading_levels": []
  }'
```

### Register a User in a Program

```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/join" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "program_id": 1,
    "goal_target": null
  }'
```

### Log a Reading Session

```bash
curl -X POST "http://localhost:8000/api/v1/reading-programs/log-reading" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "registration_id": 42,
    "books_read": 1,
    "minutes_read": 60,
    "pages_read": 180,
    "title": "Where the Red Fern Grows",
    "author": "Wilson Rawls",
    "notes": "Finished the book! Very touching story.",
    "rating": 5
  }'
```

### Get User's Program Progress

```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/my-programs" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

### View Program Leaderboard

```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/programs/1/leaderboard?metric=books&limit=10" \
  -H "Content-Type: application/json"
```

### Get Program Statistics for Staff Report

```bash
curl -X GET "http://localhost:8000/api/v1/reading-programs/statistics/1" \
  -H "Content-Type: application/json"
```

## Schema Details

### ReadingProgram

- `id` (integer): Unique program identifier
- `name` (string, 1-200 chars): Program name
- `description` (string): Program description
- `program_type` (enum): `summer`, `winter`, `year_round`, or `special`
- `age_group` (string): Target age group description
- `target_age_min` (integer): Minimum target age
- `target_age_max` (integer): Maximum target age
- `start_date` (date): Program start date (ISO 8601)
- `end_date` (date): Program end date (ISO 8601)
- `reading_goal_type` (string): `minutes`, `books`, or `pages`
- `reading_goal_value` (integer): Target goal value
- `is_active` (boolean): Whether program is currently active
- `is_school_program` (boolean): Whether this is a school partnership
- `partner_id` (integer): School/partner organization ID
- `curriculum_alignment` (string): Curriculum area if school program
- `grade_levels` (array): Applicable grade levels
- `reading_levels` (array): Reading level ranges
- `created_at` (datetime): Program creation timestamp
- `created_by_id` (integer): Staff user who created program
- `registration_count` (integer): Number of registered participants
- `total_minutes_read` (integer): Sum of all logged minutes
- `total_books_read` (integer): Sum of all books logged

### ReadingRegistration

- `id` (integer): Unique registration identifier
- `user_id` (integer): Registered user's ID
- `program_id` (integer): Program ID
- `registered_at` (datetime): Registration timestamp
- `goal_target` (integer, optional): Personal goal override
- `total_minutes` (integer): Total minutes logged
- `total_books` (integer): Total books logged
- `total_pages` (integer): Total pages logged
- `progress_percentage` (float): Percentage of goal completed

### ReadingLogEntry

- `id` (integer): Log entry identifier
- `registration_id` (integer): Associated registration
- `logged_at` (datetime): When logged
- `books_read` (integer): Number of books read
- `minutes_read` (integer): Minutes spent reading
- `pages_read` (integer): Number of pages read
- `title` (string): Book title
- `author` (string): Book author
- `notes` (string): User notes about the reading
- `rating` (integer, 1-5): User's book rating
- `book_cover_url` (string): URL to book cover image

## Database Tables

The Reading Programs feature uses these tables:

- `reading_programs` - Program definitions
- `reading_registrations` - User-program associations
- `reading_log_entries` - Individual reading sessions
- `reading_achievements` - Earned badges/achievements
- `shared_reading_lists` - Curated reading lists for schools
- `shared_reading_list_items` - Books in reading lists
- `school_badges` - School-specific achievement badges
- `school_badges_earned` - Earned school badges
- `family_reading_challenges` - Family engagement challenges
- `family_challenge_registrations` - Family challenge participation
- `take_home_reading_bundles` - Curated take-home book bundles
- `bundle_distributions` - Bundle distribution tracking
- `teacher_training_modules` - Professional development modules
- `training_completions` - Teacher training progress
- `reading_ambassador_certifications` - Teacher certifications
- `librarian_consultation_slots` - Librarian scheduling
- `consultation_attendees` - Consultation attendance

## Performance Considerations

- List endpoints use batch queries to prevent N+1 query problems
- Pagination is recommended for large result sets
- Statistics endpoints are optimized with aggregation queries
- Consider caching leaderboard results if accessed frequently
- Streaks are calculated efficiently using indexed queries

## Future Enhancements

- WebSocket support for real-time leaderboard updates
- Scheduled notifications for reading reminders
- Integration with external reading tracking services
- Advanced achievement/badge system with customizable criteria
- Parent/guardian progress notifications
- Bulk import of reading logs from CSV
- Reading list recommendations based on program type
