# Catalog API

## Overview

The Catalog API provides endpoints for searching, browsing, and managing library catalog items. Public endpoints allow anyone to browse the catalog, while management endpoints require staff authentication.

**Base Path:** `/api/v1/catalog`

## Table of Contents

1. [Search Catalog](#search-catalog)
2. [Get Item by ID](#get-item-by-id)
3. [Get Item by Barcode](#get-item-by-barcode)
4. [Advanced Search](#advanced-search)
5. [New Arrivals](#new-arrivals)
6. [Create Item (Staff)](#create-item-staff)
7. [Update Item (Staff)](#update-item-staff)
8. [Delete Item (Staff)](#delete-item-staff)
9. [Export MARC (Staff)](#export-marc-staff)

---

## Search Catalog

Search and browse library catalog with filtering and pagination.

**Endpoint:** `GET /api/v1/catalog` or `GET /api/v1/catalog/items`

**Rate Limit:** 60 requests/minute

**Authentication:** None (public endpoint)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | No | Search query (searches title, author, ISBN, subjects) |
| `item_type` | string | No | Filter by type: `book`, `dvd`, `audiobook`, `magazine`, `ebook` |
| `status` | string | No | Filter by status: `available`, `checked_out`, `on_hold`, `lost`, `damaged` |
| `year_min` | integer | No | Minimum publication year |
| `year_max` | integer | No | Maximum publication year |
| `location` | string | No | Filter by physical location |
| `is_new` | boolean | No | Show only new arrivals (last 30 days) |
| `page` | integer | No | Page number (default: 1, min: 1) |
| `per_page` | integer | No | Items per page (default: 20, min: 1, max: 100) |

### Response

**Success (200 OK):**
```json
{
  "items": [
    {
      "id": 1,
      "title": "Python Programming for Beginners",
      "author": "John Smith",
      "item_type": "book",
      "status": "available",
      "isbn": "978-0-123456-78-9",
      "publisher": "Tech Books Publishing",
      "publication_year": 2023,
      "description": "A comprehensive guide to learning Python programming...",
      "subjects": "Programming, Python, Computer Science",
      "cover_url": "https://covers.example.com/python-book.jpg",
      "page_count": 450,
      "location": "Adult Non-Fiction - Computer Science",
      "barcode": "30001000001234",
      "call_number": "005.133 SMI",
      "dewey_decimal": "005.133",
      "lc_classification": "QA76.73.P98",
      "cataloging_status": "complete",
      "cataloged_at": "2023-12-01T10:00:00Z",
      "cataloged_by_id": 5,
      "created_at": "2023-11-30T14:20:00Z",
      "updated_at": "2023-12-01T10:00:00Z"
    }
  ],
  "total": 150,
  "page": 1,
  "per_page": 20,
  "pages": 8
}
```

### Examples

**Basic Search:**
```bash
curl -X GET "http://localhost:8000/api/v1/catalog?q=python"
```

**Filter by Type:**
```bash
curl -X GET "http://localhost:8000/api/v1/catalog?item_type=book&status=available"
```

**Publication Year Range:**
```bash
curl -X GET "http://localhost:8000/api/v1/catalog?q=science&year_min=2020&year_max=2024"
```

**New Arrivals:**
```bash
curl -X GET "http://localhost:8000/api/v1/catalog?is_new=true&per_page=50"
```

**Paginated Results:**
```bash
curl -X GET "http://localhost:8000/api/v1/catalog?q=fiction&page=2&per_page=20"
```

### Notes

- Results are cached for 5 minutes to improve performance
- Search is case-insensitive
- Special SQL characters (%, _) are escaped to prevent injection
- Empty query returns all items (paginated)
- Both `/catalog` and `/catalog/items` endpoints are identical

---

## Get Item by ID

Retrieve detailed information about a specific catalog item.

**Endpoint:** `GET /api/v1/catalog/{item_id}`

**Rate Limit:** 120 requests/minute

**Authentication:** None (public endpoint)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `item_id` | integer | Yes | Catalog item ID |

### Response

**Success (200 OK):**
```json
{
  "id": 1,
  "title": "Python Programming for Beginners",
  "author": "John Smith",
  "item_type": "book",
  "status": "available",
  "isbn": "978-0-123456-78-9",
  "publisher": "Tech Books Publishing",
  "publication_year": 2023,
  "description": "A comprehensive guide to learning Python programming from scratch. Covers fundamentals, data structures, OOP, and web development.",
  "subjects": "Programming, Python, Computer Science",
  "cover_url": "https://covers.example.com/python-book.jpg",
  "page_count": 450,
  "location": "Adult Non-Fiction - Computer Science",
  "barcode": "30001000001234",
  "call_number": "005.133 SMI",
  "dewey_decimal": "005.133",
  "lc_classification": "QA76.73.P98",
  "cataloging_status": "complete",
  "cataloged_at": "2023-12-01T10:00:00Z",
  "cataloged_by_id": 5,
  "created_at": "2023-11-30T14:20:00Z",
  "updated_at": "2023-12-01T10:00:00Z"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found"
}
```

### cURL Example

```bash
curl -X GET "http://localhost:8000/api/v1/catalog/1"
```

---

## Get Item by Barcode

Look up a catalog item by its barcode. Used for self-checkout and staff operations.

**Endpoint:** `GET /api/v1/catalog/barcode/{barcode}`

**Rate Limit:** 120 requests/minute

**Authentication:** None (public endpoint)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `barcode` | string | Yes | Item barcode |

### Response

**Success (200 OK):**
```json
{
  "id": 1,
  "title": "Python Programming for Beginners",
  "author": "John Smith",
  "item_type": "book",
  "status": "available",
  "isbn": "978-0-123456-78-9",
  "barcode": "30001000001234",
  "location": "Adult Non-Fiction - Computer Science",
  "created_at": "2023-11-30T14:20:00Z"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found with that barcode"
}
```

### cURL Example

```bash
curl -X GET "http://localhost:8000/api/v1/catalog/barcode/30001000001234"
```

### Use Cases

- Self-checkout kiosks
- Staff checkout/checkin workstations
- Inventory management
- Quick item lookup

---

## Advanced Search

Perform complex searches with Boolean operators and field-specific queries.

**Endpoint:** `POST /api/v1/catalog/advanced-search`

**Rate Limit:** 60 requests/minute

**Authentication:** None (public endpoint)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number (default: 1) |
| `per_page` | integer | No | Items per page (default: 20, max: 100) |

### Request Body

```json
{
  "queries": [
    {
      "field": "title",
      "value": "python",
      "operator": "AND"
    },
    {
      "field": "author",
      "value": "smith",
      "operator": "OR"
    },
    {
      "field": "subject",
      "value": "programming",
      "operator": "AND"
    }
  ],
  "filters": {
    "item_type": "book",
    "status": "available",
    "publication_year_min": 2020,
    "publication_year_max": 2024,
    "location": "Adult Fiction"
  }
}
```

**Query Fields:**
- `field` (string, required): One of `title`, `author`, `subject`, `isbn`, `publisher`
- `value` (string, required): Search term
- `operator` (string, optional): One of `AND`, `OR`, `NOT` (default: `AND`)

**Filter Fields (all optional):**
- `item_type`: Item type enum value
- `status`: Item status enum value
- `publication_year_min`: Minimum year
- `publication_year_max`: Maximum year
- `location`: Location string

### Response

**Success (200 OK):**
```json
{
  "items": [...],
  "total": 45,
  "page": 1,
  "per_page": 20,
  "pages": 3,
  "search_params": {
    "queries": [...],
    "filters": {...}
  }
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "At least one search query is required"
}
```

```json
{
  "detail": "Invalid field: category. Supported: title, author, subject, isbn, publisher"
}
```

### Examples

**AND Query (all conditions must match):**
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "title", "value": "python", "operator": "AND"},
      {"field": "subject", "value": "programming", "operator": "AND"}
    ]
  }'
```

**OR Query (any condition can match):**
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "author", "value": "smith", "operator": "OR"},
      {"field": "author", "value": "jones", "operator": "OR"}
    ]
  }'
```

**NOT Query (exclude results):**
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "subject", "value": "fiction", "operator": "AND"},
      {"field": "author", "value": "unpopular", "operator": "NOT"}
    ]
  }'
```

**With Filters:**
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "subject", "value": "science", "operator": "AND"}
    ],
    "filters": {
      "item_type": "book",
      "status": "available",
      "publication_year_min": 2020
    }
  }'
```

### Notes

- Operators apply between consecutive queries
- NOT operator negates the current field condition
- All search terms are case-insensitive
- Special characters are properly escaped

---

## New Arrivals

Get recently added items sorted by newest first.

**Endpoint:** `GET /api/v1/catalog/special/new-arrivals`

**Rate Limit:** 60 requests/minute

**Authentication:** None (public endpoint)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `days` | integer | No | Days back to look (default: 30, min: 1, max: 90) |
| `page` | integer | No | Page number (default: 1) |
| `per_page` | integer | No | Items per page (default: 20, max: 100) |

### Response

**Success (200 OK):**
```json
{
  "items": [
    {
      "id": 250,
      "title": "Latest Bestseller",
      "author": "Popular Author",
      "item_type": "book",
      "status": "available",
      "created_at": "2024-01-20T10:00:00Z",
      ...
    }
  ],
  "total": 15,
  "page": 1,
  "per_page": 20,
  "pages": 1,
  "days": 30
}
```

### cURL Example

```bash
# Last 30 days (default)
curl -X GET "http://localhost:8000/api/v1/catalog/special/new-arrivals"

# Last 7 days
curl -X GET "http://localhost:8000/api/v1/catalog/special/new-arrivals?days=7"

# Last 90 days, paginated
curl -X GET "http://localhost:8000/api/v1/catalog/special/new-arrivals?days=90&per_page=50"
```

### Notes

- Items are sorted by creation date (newest first)
- Useful for "New Arrivals" display on website
- Can also use `is_new=true` parameter on main search endpoint

---

## Create Item (Staff)

Add a new item to the catalog.

**Endpoint:** `POST /api/v1/catalog`

**Authentication:** Required (Staff or Admin role)

### Request Body

```json
{
  "title": "New Book Title",
  "author": "Author Name",
  "item_type": "book",
  "isbn": "978-1-234567-89-0",
  "publisher": "Publisher Name",
  "publication_year": 2024,
  "description": "Book description here...",
  "subjects": "Fiction, Adventure, Young Adult",
  "cover_url": "https://covers.example.com/book.jpg",
  "page_count": 320,
  "location": "Young Adult Fiction"
}
```

**Required Fields:**
- `title` (string): 1-500 characters

**Optional Fields:**
- `author` (string): Max 255 characters
- `item_type` (string): One of `book`, `dvd`, `audiobook`, `magazine`, `ebook` (default: `book`)
- `isbn` (string): Max 20 characters
- `publisher` (string): Max 255 characters
- `publication_year` (integer): Publication year
- `description` (string): Max 10,000 characters
- `subjects` (string): Comma-separated, max 1,000 characters
- `cover_url` (string): Max 2,048 characters
- `page_count` (integer): Number of pages
- `location` (string): Physical location, max 500 characters

### Response

**Success (200 OK):**
```json
{
  "id": 251,
  "title": "New Book Title",
  "author": "Author Name",
  "item_type": "book",
  "status": "available",
  "isbn": "978-1-234567-89-0",
  "barcode": null,
  "created_at": "2024-01-28T15:30:00Z",
  ...
}
```

**Error (403 Forbidden):**
```json
{
  "detail": "Staff or admin role required"
}
```

**Error (500 Internal Server Error):**
```json
{
  "detail": "Failed to create catalog item"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/catalog" \
  -H "Authorization: Bearer <staff_access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "New Book Title",
    "author": "Author Name",
    "item_type": "book",
    "isbn": "978-1-234567-89-0",
    "publication_year": 2024,
    "location": "Adult Fiction"
  }'
```

### Notes

- Default status is `available`
- Barcode is not auto-generated (must be assigned later)
- Catalog search cache is automatically invalidated
- Cataloging fields can be added later via update

---

## Update Item (Staff)

Update an existing catalog item.

**Endpoint:** `PATCH /api/v1/catalog/{item_id}`

**Authentication:** Required (Staff or Admin role)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `item_id` | integer | Yes | Catalog item ID |

### Request Body

All fields are optional (partial updates supported):

```json
{
  "title": "Updated Title",
  "author": "Updated Author",
  "status": "available",
  "location": "New Location",
  "description": "Updated description...",
  "cover_url": "https://covers.example.com/new-cover.jpg"
}
```

**Updatable Fields:**
- `title` (string): 1-500 characters
- `author` (string): Max 255 characters
- `item_type` (string): Item type enum
- `status` (string): One of `available`, `checked_out`, `on_hold`, `lost`, `damaged`, `in_repair`, `withdrawn`
- `isbn` (string): Max 20 characters
- `publisher` (string): Max 255 characters
- `publication_year` (integer)
- `description` (string): Max 10,000 characters
- `subjects` (string): Max 1,000 characters
- `cover_url` (string): Max 2,048 characters
- `page_count` (integer)
- `location` (string): Max 500 characters

### Response

**Success (200 OK):**
```json
{
  "id": 1,
  "title": "Updated Title",
  "author": "Updated Author",
  "status": "available",
  "updated_at": "2024-01-28T16:00:00Z",
  ...
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found"
}
```

### cURL Example

```bash
curl -X PATCH "http://localhost:8000/api/v1/catalog/1" \
  -H "Authorization: Bearer <staff_access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "location": "Adult Fiction - Mystery",
    "description": "Updated description with more details..."
  }'
```

### Notes

- Only provided fields are updated
- Catalog search cache is automatically invalidated
- Status changes should typically be handled by circulation system
- `updated_at` timestamp is automatically set

---

## Delete Item (Staff)

Remove an item from the catalog.

**Endpoint:** `DELETE /api/v1/catalog/{item_id}`

**Authentication:** Required (Staff or Admin role)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `item_id` | integer | Yes | Catalog item ID |

### Response

**Success (200 OK):**
```json
{
  "ok": true
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found"
}
```

### cURL Example

```bash
curl -X DELETE "http://localhost:8000/api/v1/catalog/251" \
  -H "Authorization: Bearer <staff_access_token>"
```

### Notes

- Permanently deletes the item from the database
- Cannot be undone
- Consider setting status to `withdrawn` instead for archival purposes
- Catalog search cache is automatically invalidated

---

## Export MARC (Staff)

Export catalog items in MARC21 format for library system integration.

### Export Single Item

**Endpoint:** `GET /api/v1/catalog/{item_id}/marc`

**Rate Limit:** 30 requests/minute

**Authentication:** Required (Staff or Admin role)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `format` | string | No | Export format: `binary`, `marcxml`, or `dc` (default: `binary`) |

**Formats:**
- `binary`: MARC21 binary format (.mrc)
- `marcxml`: MARCXML format
- `dc`: Dublin Core XML format

### Response

**Success (200 OK):**
Returns file download with appropriate media type:
- MARC21: `application/marc`
- MARCXML: `application/xml`
- Dublin Core: `application/xml`

**Headers:**
```
Content-Disposition: attachment; filename=LSC-CAT-00000001.mrc
Content-Type: application/marc
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Invalid format. Use 'binary', 'marcxml', or 'dc'"
}
```

### cURL Examples

```bash
# MARC21 binary
curl -X GET "http://localhost:8000/api/v1/catalog/1/marc?format=binary" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o item-1.mrc

# MARCXML
curl -X GET "http://localhost:8000/api/v1/catalog/1/marc?format=marcxml" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o item-1.xml

# Dublin Core
curl -X GET "http://localhost:8000/api/v1/catalog/1/marc?format=dc" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o item-1-dc.xml
```

### Export Batch

**Endpoint:** `GET /api/v1/catalog/export/marc`

**Rate Limit:** 10 requests/minute

**Authentication:** Required (Staff or Admin role)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `format` | string | No | Export format: `binary` or `marcxml` (default: `binary`) |
| `item_type` | string | No | Filter by item type |
| `status` | string | No | Filter by status |
| `location` | string | No | Filter by location |
| `limit` | integer | No | Max items to export (default: 100, max: 1000) |

### Response

**Success (200 OK):**
Returns file download with batch MARC records.

**Headers:**
```
Content-Disposition: attachment; filename=LSC-catalog-export-150-records.mrc
Content-Type: application/marc
```

**Error (404 Not Found):**
```json
{
  "detail": "No items found matching criteria"
}
```

### cURL Examples

```bash
# Export all available books (max 100)
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?item_type=book&status=available" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o catalog-export.mrc

# Export 500 items in MARCXML format
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?format=marcxml&limit=500" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o catalog-export.xml

# Export items from specific location
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?location=Adult%20Fiction" \
  -H "Authorization: Bearer <staff_access_token>" \
  -o adult-fiction-export.mrc
```

### Use Cases

- ILS (Integrated Library System) migration
- Backup and archival
- Sharing catalog data with consortiums
- Z39.50 server integration
- Discovery system indexing

---

## Common Workflows

### Patron Browse and Search

```bash
# 1. Browse all available books
curl -X GET "http://localhost:8000/api/v1/catalog?item_type=book&status=available&per_page=50"

# 2. Search for specific topic
curl -X GET "http://localhost:8000/api/v1/catalog?q=python+programming"

# 3. View item details
curl -X GET "http://localhost:8000/api/v1/catalog/42"

# 4. Check new arrivals
curl -X GET "http://localhost:8000/api/v1/catalog/special/new-arrivals?days=7"
```

### Staff Cataloging Workflow

```bash
# 1. Create new item
curl -X POST "http://localhost:8000/api/v1/catalog" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "New Book",
    "author": "Author Name",
    "isbn": "978-1-234567-89-0"
  }'

# 2. Update with additional details
curl -X PATCH "http://localhost:8000/api/v1/catalog/251" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Full description...",
    "location": "Adult Fiction",
    "cover_url": "https://..."
  }'

# 3. Export for backup
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?limit=1000" \
  -H "Authorization: Bearer <token>" \
  -o backup-$(date +%Y%m%d).mrc
```
