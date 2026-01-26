# LSC Library System - Architecture Documentation

This document provides comprehensive documentation of the Little Schitt Creek Library System architecture, including API endpoints, database schema, frontend components, configuration, and CI/CD pipeline.

## Table of Contents

1. [REST API Documentation](#rest-api-documentation)
2. [Database Schema](#database-schema)
3. [Frontend Component Hierarchy](#frontend-component-hierarchy)
4. [Environment Variables & Configuration](#environment-variables--configuration)
5. [CI/CD Pipeline](#cicd-pipeline)

---

# REST API Documentation

## Overview

The Little Schitt Creek Library System is a comprehensive FastAPI-based library management system with 100+ REST endpoints covering patron management, circulation, learning courses, acquisition, reporting, and more.

**Base URL:** `/api/v1`

**Authentication:** Bearer Token (JWT) for most endpoints

**Rate Limiting:** Applied to high-traffic endpoints (limits vary: 5-120/minute)

---

## 1. Authentication Endpoints

### Register New User
- **Method:** `POST /auth/register`
- **Rate Limit:** 10/minute
- **Authentication:** None (Public)
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePass123!",
    "first_name": "John",
    "last_name": "Doe",
    "phone": "555-1234",
    "address": "123 Main St"
  }
  ```
- **Response:**
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "library_card": "LSC-ABC12345",
    "role": "PATRON",
    "is_active": true,
    "email_verified": false
  }
  ```

### Login
- **Method:** `POST /auth/login`
- **Rate Limit:** 5/minute
- **Request Body:**
  ```json
  {
    "username": "user@example.com",
    "password": "SecurePass123!"
  }
  ```
- **Response:**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "token_type": "bearer"
  }
  ```
- **Headers:** Sets `refresh_token` as httpOnly cookie

### Logout
- **Method:** `POST /auth/logout`
- **Authentication:** Required
- **Response:**
  ```json
  {
    "message": "Successfully logged out"
  }
  ```

### Refresh Access Token
- **Method:** `POST /auth/refresh`
- **Response:**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIs..."
  }
  ```

### Forgot Password
- **Method:** `POST /auth/forgot-password`
- **Rate Limit:** 3/minute
- **Request Body:**
  ```json
  {
    "email": "user@example.com"
  }
  ```
- **Response:**
  ```json
  {
    "message": "If a verified account exists with that email, a reset link has been sent."
  }
  ```

### Reset Password
- **Method:** `POST /auth/reset-password`
- **Request Body:**
  ```json
  {
    "token": "reset_token_from_email",
    "new_password": "NewSecurePass456!"
  }
  ```

### Verify Email
- **Method:** `POST /auth/verify-email`
- **Request Body:**
  ```json
  {
    "token": "verification_token_from_email"
  }
  ```

### Get Current User Profile
- **Method:** `GET /auth/me`
- **Authentication:** Required

### Update Current User Profile
- **Method:** `PUT /auth/me`
- **Authentication:** Required

---

## 2. Catalog Endpoints

### Search Catalog
- **Method:** `GET /catalog`
- **Rate Limit:** 60/minute
- **Query Parameters:**
  - `q` (str): Search query
  - `item_type` (ItemType): Book, Magazine, DVD, etc.
  - `status` (ItemStatus): available, checked_out, on_hold
  - `year_min`, `year_max` (int): Publication year range
  - `location` (str): Filter by location
  - `is_new` (bool): Show only last 30 days
  - `page`, `per_page`: Pagination
- **Response:**
  ```json
  {
    "items": [
      {
        "id": 1,
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "isbn": "978-0743273565",
        "item_type": "Book",
        "status": "available",
        "publication_year": 1925,
        "location": "Fiction - F"
      }
    ],
    "total": 150,
    "page": 1,
    "per_page": 20,
    "pages": 8
  }
  ```

### Get Item by Barcode
- **Method:** `GET /catalog/barcode/{barcode}`
- **Rate Limit:** 120/minute

### Get Catalog Item
- **Method:** `GET /catalog/{item_id}`
- **Rate Limit:** 120/minute

### Create Catalog Item (Staff)
- **Method:** `POST /catalog`
- **Authentication:** Staff/Admin

### Update Catalog Item (Staff)
- **Method:** `PATCH /catalog/{item_id}`
- **Authentication:** Staff/Admin

### Delete Catalog Item (Staff)
- **Method:** `DELETE /catalog/{item_id}`
- **Authentication:** Staff/Admin

### Get New Arrivals
- **Method:** `GET /catalog/special/new-arrivals`
- **Rate Limit:** 60/minute

---

## 3. Circulation Endpoints

### Checkout Item
- **Method:** `POST /circulation/checkout`
- **Authentication:** Required
- **Request Body:**
  ```json
  {
    "item_id": 42
  }
  ```
- **Response:**
  ```json
  {
    "id": 10,
    "user_id": 5,
    "item_id": 42,
    "status": "active",
    "checked_out_at": "2026-01-26T15:30:00Z",
    "due_date": "2026-02-16T23:59:59Z",
    "returned_at": null,
    "renewal_count": 0,
    "item_title": "The Great Gatsby",
    "item_author": "F. Scott Fitzgerald"
  }
  ```

### Return Item
- **Method:** `POST /circulation/return/{checkout_id}`
- **Authentication:** Required

### Get User's Active Checkouts
- **Method:** `GET /circulation/checkouts`
- **Authentication:** Required

### Get Checkout History
- **Method:** `GET /circulation/history`
- **Authentication:** Required
- **Query Parameters:** `limit`, `offset`

### Get User's Fines
- **Method:** `GET /circulation/fines`
- **Authentication:** Required
- **Response:**
  ```json
  [
    {
      "id": 1,
      "user_id": 5,
      "checkout_id": 10,
      "fine_type": "overdue",
      "status": "unpaid",
      "amount": 0.75,
      "amount_paid": 0.00,
      "balance": 0.75,
      "description": "Overdue by 3 day(s)"
    }
  ]
  ```

### Get Fines Summary
- **Method:** `GET /circulation/fines/summary`
- **Authentication:** Required

### Place Hold
- **Method:** `POST /circulation/holds`
- **Authentication:** Required
- **Request Body:**
  ```json
  {
    "item_id": 42
  }
  ```
- **Response:**
  ```json
  {
    "id": 5,
    "user_id": 8,
    "item_id": 42,
    "status": "pending",
    "position": 3,
    "created_at": "2026-01-26T15:30:00Z"
  }
  ```

### Get User's Active Holds
- **Method:** `GET /circulation/holds`
- **Authentication:** Required

### Cancel Hold
- **Method:** `DELETE /circulation/holds/{hold_id}`
- **Authentication:** Required

### Renew Checkout
- **Method:** `POST /circulation/renew/{checkout_id}`
- **Authentication:** Required

### Process Expired Holds (Background Job)
- **Method:** `POST /circulation/jobs/process-expired-holds`
- **Authentication:** Admin/Super Admin

### Process Overdue Fines (Background Job)
- **Method:** `POST /circulation/jobs/process-overdue-fines`
- **Authentication:** Admin/Super Admin

---

## 4. User Management Endpoints

### List All Users (Admin)
- **Method:** `GET /users`
- **Authentication:** Admin
- **Query Parameters:** `page`, `limit`, `role`, `search`

### Create User (Admin)
- **Method:** `POST /users`
- **Authentication:** Admin/Super Admin

### Get User by ID (Admin)
- **Method:** `GET /users/{user_id}`
- **Authentication:** Admin

### Update User (Admin)
- **Method:** `PUT /users/{user_id}`
- **Authentication:** Admin

### Deactivate User (Admin)
- **Method:** `DELETE /users/{user_id}`
- **Authentication:** Admin

---

## 5. Events Endpoints

### List Events
- **Method:** `GET /events`
- **Rate Limit:** 60/minute
- **Query Parameters:** `upcoming`, `category`, `audience`, `page`, `per_page`
- **Response:**
  ```json
  {
    "items": [
      {
        "id": 1,
        "title": "Summer Reading Kickoff",
        "description": "Start your summer reading adventure!",
        "start_time": "2026-06-01T10:00:00Z",
        "end_time": "2026-06-01T12:00:00Z",
        "location": "Main Library",
        "category": "Children",
        "max_attendees": 50,
        "registration_required": true,
        "registration_count": 35,
        "spots_remaining": 15
      }
    ],
    "total": 12,
    "page": 1
  }
  ```

### Get Event Details
- **Method:** `GET /events/{event_id}`
- **Rate Limit:** 120/minute

### Create Event (Staff)
- **Method:** `POST /events`
- **Authentication:** Staff/Admin

### Update Event (Staff)
- **Method:** `PUT /events/{event_id}`
- **Authentication:** Staff/Admin

### Delete Event (Staff)
- **Method:** `DELETE /events/{event_id}`
- **Authentication:** Staff/Admin

### Register for Event
- **Method:** `POST /events/{event_id}/register`
- **Request Body:**
  ```json
  {
    "patron_name": "Jane Smith",
    "patron_email": "jane@example.com",
    "patron_phone": "555-3456"
  }
  ```

### Get Event Registrations (Staff)
- **Method:** `GET /events/{event_id}/registrations`
- **Authentication:** Staff/Admin

### Cancel Registration
- **Method:** `DELETE /events/{event_id}/register/{registration_id}`
- **Query Parameters:** `patron_email` (required)

---

## 6. Staff Patron Management Endpoints

### List Patrons (Staff)
- **Method:** `GET /staff/patrons`
- **Authentication:** Staff/Admin

### Get Patron Details (Staff)
- **Method:** `GET /staff/patrons/{patron_id}`
- **Authentication:** Staff/Admin

### Update Patron (Staff)
- **Method:** `PUT /staff/patrons/{patron_id}`
- **Authentication:** Staff

### Block/Unblock Patron (Staff)
- **Method:** `POST /staff/patrons/{patron_id}/block`
- **Authentication:** Staff
- **Request Body:**
  ```json
  {
    "blocked": true,
    "reason": "Excessive overdue fines"
  }
  ```

---

## 7. Learning/Courses Endpoints

### List Courses
- **Method:** `GET /learning/courses`
- **Authentication:** Optional

### Get Course Details
- **Method:** `GET /learning/courses/{course_id}`
- **Authentication:** Optional

### Create Course (Admin)
- **Method:** `POST /learning/courses`
- **Authentication:** Admin

### Update Course (Admin)
- **Method:** `PUT /learning/courses/{course_id}`
- **Authentication:** Admin

### Delete Course (Admin)
- **Method:** `DELETE /learning/courses/{course_id}`
- **Authentication:** Admin

### Enroll in Course
- **Method:** `POST /learning/courses/{course_id}/enroll`
- **Authentication:** Required

### Get My Courses
- **Method:** `GET /learning/my-courses`
- **Authentication:** Required

### Get Lesson
- **Method:** `GET /learning/lessons/{lesson_id}`
- **Authentication:** Required

### Complete Lesson
- **Method:** `POST /learning/lessons/{lesson_id}/complete`
- **Authentication:** Required

### Get/Update Accessibility Preferences
- **Methods:** `GET/PUT /learning/preferences`
- **Authentication:** Required

---

## 8. Inventory Endpoints

### List Item Copies (Staff)
- **Method:** `GET /inventory/copies`
- **Authentication:** Staff
- **Query Parameters:** `catalog_item_id`, `condition`, `location`, `page`, `per_page`

### Get Item Copy Details (Staff)
- **Method:** `GET /inventory/copies/{copy_id}`
- **Authentication:** Staff

### Create Item Copy (Staff)
- **Method:** `POST /inventory/copies`
- **Authentication:** Staff

### Update Item Copy (Staff)
- **Method:** `PATCH /inventory/copies/{copy_id}`
- **Authentication:** Staff

### Withdraw Item Copy (Staff)
- **Method:** `POST /inventory/copies/{copy_id}/withdraw`
- **Authentication:** Staff

### Repair Item Copy (Staff)
- **Method:** `POST /inventory/copies/{copy_id}/repair`
- **Authentication:** Staff

### Get Condition History (Staff)
- **Method:** `GET /inventory/copies/{copy_id}/condition-history`
- **Authentication:** Staff

### Inventory Audits (Staff)
- **Methods:** `GET/POST /inventory/audits`
- **Methods:** `GET /inventory/audits/{audit_id}`
- **Methods:** `POST /inventory/audits/{audit_id}/scan`
- **Methods:** `POST /inventory/audits/{audit_id}/complete`

### Lookup Item by Barcode (Staff)
- **Method:** `GET /inventory/lookup/{barcode}`
- **Authentication:** Staff

---

## 9. Reporting/Analytics Endpoints

### Get Daily Stats (Staff)
- **Method:** `GET /reports/circulation/daily`
- **Authentication:** Staff

### Get Overdue Items (Staff)
- **Method:** `GET /reports/circulation/overdue`
- **Authentication:** Staff

### Get Popular Items (Staff)
- **Method:** `GET /reports/circulation/popular`
- **Authentication:** Staff

### Get Hold Stats (Staff)
- **Method:** `GET /reports/circulation/holds`
- **Authentication:** Staff

### Get Fine Stats (Staff)
- **Method:** `GET /reports/circulation/fines`
- **Authentication:** Staff

### Get Circulation Trends (Staff)
- **Method:** `GET /reports/circulation/trends`
- **Authentication:** Staff

### Get Inventory Summary (Staff)
- **Method:** `GET /reports/inventory/summary`
- **Authentication:** Staff

### Analytics Dashboard (Staff)
- **Method:** `GET /reports/analytics/dashboard`
- **Authentication:** Staff
- **Returns:** Comprehensive dashboard data including circulation, reading, patron engagement, collection health, and fines

### Additional Analytics Endpoints
- `GET /reports/analytics/circulation`
- `GET /reports/analytics/reading`
- `GET /reports/analytics/patron-engagement`
- `GET /reports/analytics/collection-health`
- `GET /reports/analytics/fines`
- `GET /reports/analytics/popular-items`
- `GET /reports/analytics/circulation-trends`
- `GET /reports/analytics/top-readers`
- `GET /reports/analytics/drifting-items`

---

## 10. Reading/Gamification Endpoints

### Get Reading Balance
- **Method:** `GET /reading/balance`
- **Authentication:** Required
- **Response:**
  ```json
  {
    "minutes_owed": 120,
    "minutes_logged": 45,
    "minutes_pending": 15,
    "balance": 60,
    "pending_logs": 2
  }
  ```

### Submit Reading Log
- **Method:** `POST /reading/log`
- **Authentication:** Required
- **Request Body:**
  ```json
  {
    "minutes": 30,
    "book_title": "The Great Gatsby",
    "book_author": "F. Scott Fitzgerald",
    "reading_date": "2026-01-25T15:00:00Z",
    "notes": "Finished Chapter 3"
  }
  ```

### Get My Reading Logs
- **Method:** `GET /reading/logs`
- **Authentication:** Required

### Get My Reading Stats
- **Method:** `GET /reading/my-stats`
- **Authentication:** Required

### Get Achievements/Badges
- **Method:** `GET /reading/achievements`
- **Authentication:** Required

### Get Community Stats
- **Method:** `GET /reading/community`
- **Authentication:** Required

### Create Reading Export/Report
- **Method:** `POST /reading/export`
- **Authentication:** Required

### Verify Reading Report (Public)
- **Method:** `GET /reading/verify/{code}`

### Staff Reading Management
- `GET /reading/pending` - Get pending logs
- `POST /reading/{log_id}/review` - Review log
- `GET /reading/stats` - Get program stats

---

## 11. Acquisition/Funds Endpoints

### List Funds (Staff)
- **Method:** `GET /acquisition/funds`
- **Authentication:** Staff

### Create Fund (Admin)
- **Method:** `POST /acquisition/funds`
- **Authentication:** Admin/Super Admin

### Get Fund Details (Staff)
- **Method:** `GET /acquisition/funds/{fund_id}`
- **Authentication:** Staff

### Update Fund (Admin)
- **Method:** `PATCH /acquisition/funds/{fund_id}`
- **Authentication:** Admin

### Rollover Funds (Admin)
- **Method:** `POST /acquisition/funds/rollover`
- **Authentication:** Admin

---

## 12. Staff Fines Management Endpoints

### List Fines (Staff)
- **Method:** `GET /staff/fines`
- **Authentication:** Staff

### Create Fine (Staff)
- **Method:** `POST /staff/fines`
- **Authentication:** Staff

### Waive Fine (Staff)
- **Method:** `POST /staff/fines/{fine_id}/waive`
- **Authentication:** Staff

### Record Payment (Staff)
- **Method:** `POST /staff/fines/{fine_id}/pay`
- **Authentication:** Staff

---

## 13. Indie Author Portal Endpoints

### Register as Indie Author
- **Method:** `POST /indie/authors/register`
- **Rate Limit:** 5/hour
- **Authentication:** Required

### Get My Author Profile
- **Method:** `GET /indie/authors/me`
- **Authentication:** Required

### Update My Author Profile
- **Method:** `PATCH /indie/authors/me`
- **Authentication:** Required

### Get Author Dashboard
- **Method:** `GET /indie/authors/me/dashboard`
- **Authentication:** Required

---

## Error Responses

All errors follow a consistent format:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "request_id": "unique-request-id",
    "details": []
  }
}
```

### Common Status Codes
- `200 OK`: Successful GET/POST/PUT/PATCH
- `201 Created`: Resource created
- `204 No Content`: Successful DELETE
- `400 Bad Request`: Validation failed
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `422 Unprocessable Entity`: Validation error
- `423 Locked`: Account locked
- `429 Too Many Requests`: Rate limit exceeded

---

## Role-Based Access Control

| Role | Description |
|------|-------------|
| PATRON | Regular user - checkout, holds, reading |
| STAFF | Library staff - manage patrons, circulation, fines |
| ADMIN | Library manager - manage staff, courses, funds |
| SUPER_ADMIN | System administrator - full access |

---

# Database Schema

## Overview

**Technology Stack:**
- **ORM:** SQLAlchemy 2.x (async-capable)
- **Database:** PostgreSQL 13+ with pgvector extension
- **Migrations:** Alembic
- **Total Entities:** 83+ model classes

---

## Core Domains

### 1. User & Access Management

```
┌─────────────────────────────────────┐
│              users                   │
├─────────────────────────────────────┤
│ id (PK)                             │
│ email (UNIQUE)                      │
│ hashed_password                     │
│ first_name, last_name               │
│ library_card (UNIQUE)               │
│ role (ENUM)                         │
│ phone, address                      │
│ is_active, email_verified           │
│ failed_login_attempts               │
│ locked_until                        │
│ created_at, updated_at              │
└─────────────────────────────────────┘
         │
         ├─── refresh_tokens (1:N)
         ├─── password_history (1:N)
         ├─── user_preferences (1:1)
         └─── permissions (N:N via role)
```

**User Roles:**
- SUPER_ADMIN, ADMIN, STAFF, PATRON, CHILD, BOOKMOBILE, HOMEBOUND

### 2. Catalog & Inventory

```
┌─────────────────────────────────────┐
│          catalog_items              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ title, author                       │
│ isbn (UNIQUE)                       │
│ item_type (ENUM)                    │
│ publication_year                    │
│ subjects, location                  │
│ status (ENUM)                       │
│ created_at, updated_at              │
└─────────────────────────────────────┘
         │
         └──── item_copies (1:N)
                    │
                    ├─── condition_changes (1:N)
                    ├─── checkouts (1:N)
                    └─── lifecycle_events (1:N)

┌─────────────────────────────────────┐
│           item_copies               │
├─────────────────────────────────────┤
│ id (PK)                             │
│ catalog_item_id (FK)                │
│ barcode (UNIQUE)                    │
│ copy_number                         │
│ condition (ENUM)                    │
│ location                            │
│ acquisition_source (ENUM)           │
│ acquisition_date                    │
│ created_at                          │
└─────────────────────────────────────┘
```

### 3. Circulation

```
┌─────────────────────────────────────┐
│            checkouts                │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ item_id (FK)                        │
│ status (ENUM)                       │
│ checked_out_at                      │
│ due_date                            │
│ returned_at                         │
│ renewal_count                       │
└─────────────────────────────────────┘
UNIQUE: (item_id) WHERE status = 'active'

┌─────────────────────────────────────┐
│              holds                  │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ item_id (FK)                        │
│ status (ENUM)                       │
│ position                            │
│ created_at                          │
│ notified_at                         │
│ expires_at                          │
└─────────────────────────────────────┘
UNIQUE: (user_id, item_id) WHERE status IN ('pending', 'ready')

┌─────────────────────────────────────┐
│              fines                  │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ checkout_id (FK, nullable)          │
│ fine_type (ENUM)                    │
│ status (ENUM)                       │
│ amount                              │
│ amount_paid                         │
│ description                         │
│ created_at                          │
└─────────────────────────────────────┘
```

### 4. Learning Platform

```
┌─────────────────────────────────────┐
│             courses                 │
├─────────────────────────────────────┤
│ id (PK)                             │
│ title, description                  │
│ access_level (ENUM)                 │
│ is_published                        │
│ created_at, updated_at              │
└─────────────────────────────────────┘
         │
         └──── modules (1:N)
                    │
                    └──── lessons (1:N)
                               │
                               ├─── lesson_variants (1:N)
                               ├─── quiz_questions (1:N)
                               └─── lesson_progress (N:N via users)

┌─────────────────────────────────────┐
│           enrollments               │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ course_id (FK)                      │
│ enrolled_at                         │
│ completed_at                        │
└─────────────────────────────────────┘
UNIQUE: (user_id, course_id)
```

### 5. Reading Programs (Gamification)

```
┌─────────────────────────────────────┐
│          reading_logs               │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ minutes                             │
│ book_title, book_author             │
│ reading_date                        │
│ notes                               │
│ status (ENUM)                       │
│ created_at                          │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│          reading_stats              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK, UNIQUE)                │
│ streak                              │
│ longest_streak                      │
│ xp                                  │
│ level                               │
│ total_approved_minutes              │
│ total_submissions                   │
│ unique_books                        │
│ last_log_date                       │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│          achievements               │
├─────────────────────────────────────┤
│ id (PK)                             │
│ slug (UNIQUE)                       │
│ name                                │
│ description                         │
│ icon                                │
│ xp                                  │
└─────────────────────────────────────┘
         │
         └──── user_achievements (N:N via users)
```

### 6. Events

```
┌─────────────────────────────────────┐
│             events                  │
├─────────────────────────────────────┤
│ id (PK)                             │
│ title, description                  │
│ start_time, end_time                │
│ location                            │
│ category, audience                  │
│ max_attendees                       │
│ registration_required               │
│ is_published                        │
│ created_at                          │
└─────────────────────────────────────┘
         │
         └──── event_registrations (1:N)
```

### 7. Acquisition & Funds

```
┌─────────────────────────────────────┐
│              funds                  │
├─────────────────────────────────────┤
│ id (PK)                             │
│ code (UNIQUE)                       │
│ name, description                   │
│ fiscal_year                         │
│ allocated_amount                    │
│ spent_amount                        │
│ encumbered_amount                   │
│ status (ENUM)                       │
│ created_at                          │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│            vendors                  │
├─────────────────────────────────────┤
│ id (PK)                             │
│ name, code                          │
│ contact_name                        │
│ email, phone                        │
│ address                             │
│ is_active                           │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│        purchase_orders              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ vendor_id (FK)                      │
│ fund_id (FK)                        │
│ status (ENUM)                       │
│ total_amount                        │
│ created_by (FK)                     │
│ approved_by (FK)                    │
│ created_at, approved_at             │
└─────────────────────────────────────┘
```

### 8. Board Management

```
┌─────────────────────────────────────┐
│          board_members              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK)                        │
│ position                            │
│ term_start, term_end                │
│ is_active                           │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│         board_meetings              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ meeting_type (ENUM)                 │
│ scheduled_date                      │
│ location                            │
│ status (ENUM)                       │
│ agenda_items (JSONB)                │
└─────────────────────────────────────┘
         │
         ├─── minutes (1:1)
         ├─── votes (1:N)
         ├─── action_items (1:N)
         └─── attendance (1:N)
```

### 9. Indie Author Portal

```
┌─────────────────────────────────────┐
│          indie_authors              │
├─────────────────────────────────────┤
│ id (PK)                             │
│ user_id (FK, UNIQUE)                │
│ pen_name                            │
│ bio                                 │
│ website_url                         │
│ verification_status (ENUM)          │
│ trust_level                         │
│ created_at                          │
└─────────────────────────────────────┘
         │
         └──── indie_ebooks (1:N)
                    │
                    ├─── ebook_versions (1:N)
                    ├─── ebook_borrows (1:N)
                    └─── ebook_reviews (1:N)
```

---

## Key Constraints

### Unique Constraints
- Only one active checkout per item copy
- Only one active hold per user per item
- User+course enrollment uniqueness
- User+favorite and user+list-item uniqueness

### Partial Indexes (PostgreSQL)
- Active checkouts: `WHERE status = 'active'`
- Active holds: `WHERE status IN ('pending', 'ready')`

### Cascade Deletes
- Deleting a course removes modules/lessons/enrollments
- Deleting a user removes all related data
- Deleting an ebook removes reviews, borrows, versions

### JSONB Columns
- Lesson content and variants
- Event metadata
- Quiz options and answers
- Learning path prerequisites
- Version snapshots

---

# Frontend Component Hierarchy

## Overview

**Tech Stack:**
- React 18.2 with TypeScript
- Vite 7.3 for build tooling
- React Router DOM 6 for routing
- TanStack React Query 5 for data fetching
- Tailwind CSS 3 for styling
- Lucide React for icons

---

## Directory Structure

```
/src
├── components/           # Shared UI components (28 files)
│   ├── acquisition/      # Purchase order modals
│   ├── board/           # Board management (12 files)
│   ├── charts/          # Data visualization
│   ├── learning-paths/  # Learning path components
│   └── training/        # Training system + neurodivergent subfolder
├── contexts/            # State management (5 providers)
├── features/            # Feature-based modules
│   └── accessibility/   # Accessibility feature (4,221 lines)
├── hooks/               # Custom React hooks
├── pages/               # Page components (88 files)
│   ├── board/          # Board-related pages
│   └── labs/           # AI literacy labs
├── services/            # API clients (22 files)
├── theme/              # Theme configuration
├── types/              # TypeScript definitions
├── utils/              # Utility functions
├── i18n/               # Internationalization
└── constants/          # Application constants
```

---

## Application Structure

```
App (App.tsx)
├── QueryClientProvider (TanStack React Query)
├── AuthProvider
├── OrganizationFeaturesProvider
├── AccessibilityProvider
├── PreferencesProvider
├── ErrorBoundary
└── BrowserRouter
    ├── ScrollToTop
    └── Routes
        ├── Auth Routes (no layout)
        │   ├── LoginPage
        │   ├── RegisterPage
        │   ├── ForgotPasswordPage
        │   ├── ResetPasswordPage
        │   └── VerifyEmailPage
        │
        └── Main Routes with Layout
            └── Layout
                ├── Header (Navigation)
                │   ├── Desktop Navigation
                │   │   ├── NavDropdown (Browse)
                │   │   ├── NavDropdown (Programs)
                │   │   └── AuthModals
                │   └── Mobile Navigation
                │       ├── Bottom Nav Bar
                │       └── MobileMoreMenu
                ├── Main Content (Outlet)
                │   └── [Page Components]
                └── Footer
```

---

## Page Components (88 Total)

### Public Pages
- HomePage, CatalogPage, CatalogItemPage
- EventsPage, ReadingProgramsPage
- DigitalResourcesPage, AIToolsPage
- AboutUsPage, ContactPage, FAQPage
- AccessibilityPage, PrivacyPage

### Learning System
- LearnPage, LearnCatalogPage
- CourseDetailPage, LessonViewerPage
- LearningSettingsPage, AchievementsPage
- LearningPathsPage, LearningPathDetailPage
- Labs: AISaidWhatLab, WhoWroteThisLab, FixThisPromptLab, RealOrFakeLab

### Staff Pages
- StaffDashboardPage, StaffCirculationPage
- StaffCatalogingPage, StaffAcquisitionPage
- StaffInventoryPage, StaffPatronsPage
- CirculationReportsPage, ReadToReducePage
- StaffTrainingDashboard, StaffIndieReviewPage

### Board Management
- BoardMembersPage, BoardMeetingsPage
- MeetingDetailPage, BoardDocumentsPage, BoardMinutesPage

### Admin Pages
- AdminUsersPage, EventManagementPage
- AdminLearningPathsPage, AdminAISettingsPage
- AdminOrganizationFeaturesPage
- StrategicPlanPage, StrategicAdminPage
- FinancialReportsPage, AcquisitionManagementPage

### Indie Author
- IndieCatalogPage, IndieAuthorRegisterPage
- IndieAuthorDashboardPage, IndieBookFormPage

---

## State Management

### Context Providers

```typescript
// AuthContext
const { user, isAuthenticated, login, logout } = useAuth()

// PreferencesContext
const { preferences, updatePreferences } = usePreferences()

// OrganizationFeaturesContext
const { features } = useOrganizationFeatures()

// AccessibilityContext
const { settings, updateSetting } = useAccessibility()

// NeurodivergentSettingsContext
const { settings, updateSetting } = useNeurodivergentSettings()
```

---

## Accessibility Feature Module

```
features/accessibility/
├── context/AccessibilityContext.tsx
├── components/
│   ├── AccessibilityPanel.tsx
│   ├── AccessibilityButton.tsx
│   ├── controls/
│   │   ├── ButtonGroup.tsx
│   │   └── ToggleSwitch.tsx
│   └── sections/
│       ├── LanguageSection.tsx
│       ├── FontSection.tsx
│       ├── SpacingSection.tsx
│       ├── ThemeSection.tsx
│       └── ColorBlindSection.tsx
├── hooks/
│   ├── useAccessibility.ts
│   ├── useSettingsPersistence.ts
│   └── useColorBlindMode.ts
├── config/
│   ├── defaults.config.ts
│   └── theme.config.ts
└── types/accessibility.types.ts
```

**Supported Settings:**
- Font Size (normal, large, x-large)
- Line Spacing (normal, relaxed, loose)
- Dyslexia-friendly font
- Theme (light, dark, system, sepia, high-contrast)
- Color Blind Modes (4 types)
- Reduce Motion
- Reading Guide
- Focus Mode

---

## API Services (22 files)

```
services/
├── api.ts (base exports)
├── auth-api.ts
├── catalog-api.ts
├── events-api.ts
├── circulation-api.ts
├── inventory-api.ts
├── acquisition-api.ts
├── analytics-api.ts
├── training-api.ts
├── learning-paths-api.ts
├── staff-api.ts
├── indie-api.ts
├── community-api.ts
├── ai-tools-api.ts
└── ...
```

---

## Custom Hooks

```typescript
// Branding utilities
const branding = useBranding()

// Accessibility helper
const focusTrapRef = useFocusTrap()

// Form auto-save
const { save, status } = useAutoSave(form)
```

---

# Environment Variables & Configuration

## Quick Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | **YES** | - | PostgreSQL connection string |
| `SECRET_KEY` | **YES** | - | JWT signing key (32+ chars) |
| `REDIS_URL` | No | redis://redis:6379/0 | Redis connection |
| `DEBUG` | No | false | Enable debug mode |
| `ENVIRONMENT` | No | development | deployment environment |
| `CORS_ORIGINS` | No | localhost URLs | Allowed CORS origins |
| `SENDGRID_API_KEY` | No | "" | Email service API key |
| `SENTRY_DSN` | No | "" | Error tracking DSN |

---

## Core Settings

### DATABASE_URL
```bash
DATABASE_URL=postgresql+asyncpg://lsc:password@database:5432/lsc_library
```
- **Required:** YES
- **Format:** `postgresql+asyncpg://user:pass@host:port/database`

### SECRET_KEY
```bash
SECRET_KEY=your-very-long-random-secret-key-here
```
- **Required:** YES
- **Minimum:** 32 characters
- **Generate:** `python -c "import secrets; print(secrets.token_urlsafe(32))"`

### Authentication Settings
```bash
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION_MINUTES=15
PASSWORD_MIN_LENGTH=8
```

---

## Email Configuration

```bash
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@littleschitt.com
```

---

## Monitoring

```bash
SENTRY_DSN=https://key@sentry.io/project_id
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1
```

---

## Logging

```bash
LOG_LEVEL=INFO              # DEBUG, INFO, WARNING, ERROR, CRITICAL
LOG_FORMAT=json             # json or text
```

---

## Virus Scanning

```bash
VIRUS_SCAN_ENABLED=true
VIRUS_SCAN_FAIL_ON_ERROR=true
CLAMAV_SOCKET=/var/run/clamav/clamd.sock
```

---

## AI/LLM

```bash
OLLAMA_BASE_URL=http://localhost:11434
```

---

## Docker Settings

```bash
# Development
DB_USER=lsc
DB_PASSWORD=your_password
DB_NAME=lsc_library

# Production
REDIS_PASSWORD=secure_redis_password
JWT_SECRET=production_jwt_secret
WORKERS=4
DOMAIN=littleschitt.com
```

---

## Frontend Environment

```bash
VITE_API_BASE=/api/v1
NODE_ENV=production
```

---

# CI/CD Pipeline

## Overview

The system uses GitHub Actions for CI/CD with Docker containerization.

**Platform:** GitHub Actions
**Container:** Docker & Docker Compose
**Deployment:** Automated via scripts with validation

---

## Workflows

### 1. ci.yml - Frontend Core Tests
- **Triggers:** Push/PR to main
- **Jobs:** Test, Type Check, Lint

### 2. backend-tests.yml - Backend Testing
- **Triggers:** Push/PR to main/develop (backend/** paths)
- **Services:** PostgreSQL, Redis
- **Jobs:** pytest with coverage → Codecov

### 3. frontend-build.yml - Frontend Build
- **Triggers:** Push/PR to main/develop (frontend/** paths)
- **Jobs:** Type check, Lint, Build, Test
- **Artifacts:** frontend/dist/

### 4. lint.yml - Code Quality
- **Backend:** flake8, black, isort, mypy
- **Frontend:** ESLint, TypeScript

### 5. security-scan.yml - Security Scanning
- **Schedule:** Weekly on Sunday
- **Tools:** pip-audit, safety, TruffleHog, Bandit

### 6. public-pages-tests.yml - Comprehensive Testing
- **Unit Tests:** Jest/Vitest
- **E2E Tests:** Playwright
- **Accessibility:** jest-axe
- **Performance:** Lighthouse CI
- **Links:** Linkinator

---

## Docker Configuration

### Development
```yaml
services:
  database: pgvector:pg16
  redis: redis:7-alpine
  backend: Development build
  frontend: Vite dev server
  nginx: Development config
```

### Production
```yaml
services:
  database:
    image: pgvector:pg16-alpine
    resources: 2 CPUs, 2GB RAM

  redis:
    image: redis:7-alpine
    resources: 1 CPU, 512MB RAM

  backend:
    build: Dockerfile.prod
    workers: 4
    resources: 2 CPUs, 1GB RAM

  frontend:
    build: Dockerfile.prod
    resources: 1 CPU, 512MB RAM

  nginx:
    ports: 80, 443
    ssl: /etc/letsencrypt
```

---

## Deployment Scripts

### validate-deployment.sh
Validates:
- Docker installed
- Project structure
- Environment variables
- SSL certificates
- Firewall rules

### deploy.sh
```bash
./scripts/deploy.sh                    # Uses .env.production
./scripts/deploy.sh .env.staging       # Custom env file
```

**Steps:**
1. Pre-deployment validation
2. Stop current services
3. Build Docker images (no-cache)
4. Start services
5. Run database migrations
6. Health checks
7. Log analysis

### health-check.sh
```bash
./scripts/health-check.sh                          # Local
./scripts/health-check.sh https://littleschitt.com # Remote
```

**Checks:**
- Docker service status
- Container health
- Database/Redis connectivity
- API endpoints
- SSL certificates
- Security headers
- Resource usage

### backup-restore.sh
```bash
./scripts/backup-restore.sh backup-db    # PostgreSQL dump
./scripts/backup-restore.sh backup-all   # DB + Redis
./scripts/backup-restore.sh restore-db /path/to/backup.sql.gz
```

---

## Pipeline Flow

```
Code Push
    ↓
GitHub Actions
├── ci.yml (frontend tests)
├── backend-tests.yml (backend tests)
├── lint.yml (code quality)
├── security-scan.yml (security)
└── public-pages-tests.yml (E2E, a11y)
    ↓
All Checks Pass?
    ↓
PR Merged to main
    ↓
Manual Deployment
    ↓
validate-deployment.sh
    ↓
deploy.sh
├── Stop services
├── Build images
├── Start containers
├── Run migrations
└── Health checks
    ↓
health-check.sh (verify)
    ↓
Application Live
    ↓
backup-restore.sh (scheduled)
```

---

## Test Coverage

| Test Type | Framework | Workflow |
|-----------|-----------|----------|
| Backend Unit | pytest | backend-tests.yml |
| Frontend Unit | Jest/Vitest | public-pages-tests.yml |
| E2E | Playwright | public-pages-tests.yml |
| Accessibility | jest-axe | public-pages-tests.yml |
| Security | Bandit | security-scan.yml |
| Dependencies | pip-audit | security-scan.yml |
| Secrets | TruffleHog | security-scan.yml |
| Performance | Lighthouse | public-pages-tests.yml |

---

## Summary Statistics

| Metric | Count |
|--------|-------|
| API Endpoints | 100+ |
| Database Entities | 83+ |
| Frontend Pages | 88 |
| GitHub Workflows | 6 |
| Environment Variables | 40+ |
| Docker Services | 5 |
