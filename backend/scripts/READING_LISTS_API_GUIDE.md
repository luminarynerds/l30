<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Indie Reading Lists API Guide

## Overview

The patron-created reading lists system allows library patrons to create, manage, and share curated lists of indie ebooks. This provides a social discovery mechanism for finding great indie books.

## Database Schema

### Tables Created

#### `indie_reading_lists`
- `id` (Integer, Primary Key)
- `user_id` (Integer, FK to users.id, CASCADE DELETE)
- `title` (String 200, NOT NULL) - Changed from 'name'
- `description` (Text, NULLABLE)
- `is_public` (Boolean, DEFAULT TRUE)
- `created_at` (DateTime with timezone)
- `updated_at` (DateTime with timezone)

#### `indie_reading_list_items`
- `id` (Integer, Primary Key)
- `list_id` (Integer, FK to indie_reading_lists.id, CASCADE DELETE)
- `ebook_id` (Integer, FK to indie_ebooks.id, CASCADE DELETE)
- `added_at` (DateTime with timezone)
- `notes` (Text, NULLABLE) - Changed from 'personal_note'
- `display_order` (Integer, DEFAULT 0)
- **Unique Constraint**: (list_id, ebook_id)

### Indexes
- `indie_reading_lists`: id, user_id
- `indie_reading_list_items`: id, list_id, ebook_id

## API Endpoints

### 1. GET /indie/reading-lists
**Description**: Get all public reading lists + user's private lists (if authenticated)

**Authentication**: Optional

**Response**: `list[ReadingListResponse]`

**Use Case**: Browse all available lists, combining public discovery with personal lists

```json
[
  {
    "id": 1,
    "user_id": 5,
    "title": "My TBR Pile",
    "description": "Books I plan to read",
    "is_public": true,
    "created_at": "2026-01-26T10:00:00Z",
    "updated_at": null,
    "item_count": 5
  }
]
```

### 2. GET /indie/users/me/reading-lists
**Also available at**: GET /indie/reading-lists/me

**Description**: Get current user's reading lists (both public and private)

**Authentication**: Required

**Response**: `list[ReadingListResponse]`

**Use Case**: User's personal reading list management

### 3. GET /indie/reading-lists/{list_id}
**Description**: Get detailed information about a specific reading list including all books

**Authentication**: Optional (required for private lists)

**Response**: `ReadingListDetailResponse`

**Access Control**:
- Public lists: Anyone can view
- Private lists: Only owner can view

```json
{
  "id": 1,
  "user_id": 5,
  "title": "My TBR Pile",
  "description": "Books I plan to read",
  "is_public": true,
  "created_at": "2026-01-26T10:00:00Z",
  "updated_at": null,
  "items": [
    {
      "id": 1,
      "list_id": 1,
      "ebook_id": 10,
      "added_at": "2026-01-26T10:05:00Z",
      "notes": "Can't wait to read this!",
      "display_order": 0,
      "ebook": {
        "id": 10,
        "title": "The Mystery Novel",
        "author_pen_name": "Jane Author",
        "cover_url": "https://...",
        "genre": "Mystery",
        "content_rating": "general",
        "available_copies": 3,
        "total_copies": 5,
        "average_rating": 4.5
      }
    }
  ]
}
```

### 4. POST /indie/reading-lists
**Description**: Create a new reading list

**Authentication**: Required

**Request Body**: `ReadingListCreate`

```json
{
  "title": "Summer Reading 2026",
  "description": "Light, fun books for the beach",
  "is_public": true
}
```

**Response**: `ReadingListResponse` (201 Created)

### 5. PATCH /indie/reading-lists/{list_id}
**Description**: Update a reading list's title, description, or visibility

**Authentication**: Required (must be owner)

**Request Body**: `ReadingListUpdate`

```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "is_public": false
}
```

**Response**: `ReadingListResponse`

### 6. DELETE /indie/reading-lists/{list_id}
**Description**: Delete a reading list and all its items

**Authentication**: Required (must be owner)

**Response**: 204 No Content

### 7. POST /indie/reading-lists/{list_id}/items
**Description**: Add a book to a reading list

**Authentication**: Required (must be owner)

**Request Body**: `ReadingListItemAdd`

```json
{
  "ebook_id": 15,
  "notes": "Recommended by a friend",
  "display_order": 0
}
```

**Response**: `ReadingListItemResponse` (201 Created)

**Validation**:
- Ebook must exist and be approved
- Cannot add same book twice to same list (unique constraint)

### 8. DELETE /indie/reading-lists/{list_id}/items/{ebook_id}
**Description**: Remove a book from a reading list

**Authentication**: Required (must be owner)

**URL Parameters**:
- `list_id`: Reading list ID
- `ebook_id`: ID of ebook to remove (not item_id!)

**Response**: 204 No Content

### 9. GET /indie/reading-lists/public
**Description**: Browse public reading lists with pagination

**Authentication**: Optional

**Query Parameters**:
- `page` (default: 1)
- `per_page` (default: 20, max: 100)

**Response**: `PublicListsResponse`

```json
{
  "lists": [
    {
      "id": 1,
      "title": "My TBR Pile",
      "description": "Books I plan to read",
      "creator_name": "John Doe",
      "created_at": "2026-01-26T10:00:00Z",
      "item_count": 5
    }
  ],
  "total": 10,
  "page": 1,
  "per_page": 20,
  "pages": 1
}
```

### 10. GET /indie/ebooks/{ebook_id}/in-lists
**Description**: Check which of the user's reading lists contain a specific ebook

**Authentication**: Required

**Response**:

```json
{
  "ebook_id": 15,
  "in_lists": [
    {
      "list_id": 1,
      "list_title": "My TBR Pile",
      "added_at": "2026-01-26T10:05:00Z"
    }
  ],
  "count": 1
}
```

## Common Workflows

### Create and Populate a Reading List

1. Create the list:
```bash
POST /indie/reading-lists
{
  "title": "Cozy Mysteries",
  "description": "Perfect for winter evenings",
  "is_public": true
}
```

2. Add books:
```bash
POST /indie/reading-lists/1/items
{
  "ebook_id": 10,
  "notes": "First in the series"
}

POST /indie/reading-lists/1/items
{
  "ebook_id": 12,
  "notes": "Sequel - read second"
}
```

### Browse and Discover

1. Get all public lists:
```bash
GET /indie/reading-lists
```

2. View a specific list's books:
```bash
GET /indie/reading-lists/5
```

3. Add a book you discovered to your own list:
```bash
POST /indie/reading-lists/1/items
{
  "ebook_id": 42,
  "notes": "Found in Jane's 'Hidden Gems' list"
}
```

### Manage Privacy

Make a list private:
```bash
PATCH /indie/reading-lists/1
{
  "is_public": false
}
```

Make it public again:
```bash
PATCH /indie/reading-lists/1
{
  "is_public": true
}
```

## Migration Commands

### Apply Migration
```bash
cd /opt/l30/backend
alembic upgrade head
```

### Rollback Migration
```bash
alembic downgrade -1
```

### Check Current Version
```bash
alembic current
```

## Seeding Test Data

Run the seed script to create sample reading lists:

```bash
cd /opt/l30/backend
python3 scripts/seed_indie_reading_lists.py
```

This creates:
- **"My TBR Pile"** (Public) - 5 books
- **"Comfort Reads"** (Public) - 4 books
- **"Mystery Marathon 2026"** (Public) - 5 books
- **"Books That Made Me Cry"** (Private) - 3 books
- **"Hidden Gems"** (Public) - 4 books

## Testing

Run the test script to verify all functionality:

```bash
cd /opt/l30/backend
python3 scripts/test_indie_reading_lists.py
```

Tests include:
- Count all lists (public/private)
- List details and book contents
- User list ownership
- Popular books across lists
- Unique constraint verification
- Cascade delete configuration
- Field name verification

## Security & Permissions

### Owner-Only Operations
- Create list: Any authenticated user
- Update list: Owner only
- Delete list: Owner only
- Add items: Owner only
- Remove items: Owner only

### View Permissions
- Public lists: Anyone (authenticated or not)
- Private lists: Owner only
- 401 if not authenticated when required
- 403 if authenticated but not owner

## Data Validation

### Title
- Required
- 1-200 characters

### Description
- Optional
- No length limit (Text field)

### Notes (per item)
- Optional
- Max 1000 characters

### Ebook Addition
- Must be approved indie ebook
- Cannot add same book twice (unique constraint)
- Must exist in database

## Performance Considerations

### Indexes
All frequently queried fields are indexed:
- `user_id` for user's lists
- `list_id` for list items
- `ebook_id` for finding lists containing a book

### Eager Loading
The API uses `selectinload()` to avoid N+1 queries when fetching:
- List items with lists
- Ebooks with list items
- Authors with ebooks

## Future Enhancements

Potential features to consider:
- List collaboration (multiple owners)
- List cloning/forking
- Comments on lists
- Like/follow lists
- Sort lists by popularity
- Search within lists
- Export lists (CSV, PDF)
- Recommended lists based on reading history
