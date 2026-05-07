<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Collections API Reference

Quick reference guide for using the curated collections API.

## Base URL
All endpoints are under: `/api/v1/indie`

---

## Public Endpoints (No Authentication)

### 1. List All Collections
Get all public collections with item counts.

```http
GET /api/v1/indie/collections
```

**Response**: `200 OK`
```json
[
  {
    "id": 1,
    "name": "BookTok Favorites",
    "description": "Trending books loved by the BookTok community...",
    "slug": "booktok-favorites",
    "collection_type": "curated",
    "is_public": true,
    "created_by_id": 1,
    "created_at": "2026-01-26T10:00:00Z",
    "updated_at": null,
    "display_order": 1,
    "cover_image_url": null,
    "item_count": 4
  }
]
```

### 2. Get Collection Details
Get a specific collection with all its books.

```http
GET /api/v1/indie/collections/{slug}
```

**Parameters**:
- `slug` (path) - Collection slug (e.g., "booktok-favorites")

**Response**: `200 OK`
```json
{
  "id": 1,
  "name": "BookTok Favorites",
  "description": "Trending books loved by the BookTok community...",
  "slug": "booktok-favorites",
  "collection_type": "curated",
  "is_public": true,
  "created_by_id": 1,
  "created_at": "2026-01-26T10:00:00Z",
  "updated_at": null,
  "display_order": 1,
  "cover_image_url": null,
  "item_count": 4,
  "items": [
    {
      "id": 1,
      "collection_id": 1,
      "ebook_id": 42,
      "display_order": 0,
      "curator_note": "Reader favorite with exceptional ratings!",
      "added_at": "2026-01-26T10:00:00Z",
      "ebook_title": "Quantum Dreams",
      "ebook_description": "A mind-bending sci-fi adventure...",
      "ebook_cover_url": "https://example.com/covers/quantum-dreams.jpg",
      "ebook_genre": "Science Fiction",
      "author_id": 5,
      "author_pen_name": "Jane Smith",
      "average_rating": 4.8,
      "rating_count": 127,
      "available_copies": 3,
      "total_copies": 5
    }
  ]
}
```

**Errors**:
- `404 Not Found` - Collection with given slug not found

---

## Admin Endpoints (Requires Staff/Admin Role)

### 3. Create Collection
Create a new curated collection.

```http
POST /api/v1/indie/admin/collections
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body**:
```json
{
  "name": "Mystery & Thriller Picks",
  "description": "Edge-of-your-seat indie mysteries and thrillers",
  "slug": "mystery-thriller-picks",
  "collection_type": "curated",
  "is_public": true,
  "display_order": 15,
  "cover_image_url": "https://example.com/covers/mystery-collection.jpg"
}
```

**Fields**:
- `name` (required, string, 2-200 chars) - Collection name
- `description` (optional, string, max 5000 chars) - Description
- `slug` (required, string, 2-100 chars) - URL-friendly identifier (lowercase, hyphens)
- `collection_type` (optional, string, default: "curated") - Type of collection
- `is_public` (optional, boolean, default: true) - Public visibility
- `display_order` (optional, integer, default: 0) - Sort order
- `cover_image_url` (optional, string, max 500 chars) - Cover image URL

**Response**: `201 Created`
```json
{
  "id": 5,
  "name": "Mystery & Thriller Picks",
  "slug": "mystery-thriller-picks",
  "description": "Edge-of-your-seat indie mysteries and thrillers",
  "collection_type": "curated",
  "is_public": true,
  "created_by_id": 2,
  "created_at": "2026-01-26T15:30:00Z",
  "updated_at": null,
  "display_order": 15,
  "cover_image_url": "https://example.com/covers/mystery-collection.jpg",
  "item_count": 0
}
```

**Errors**:
- `400 Bad Request` - Invalid data or slug already exists
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not a staff/admin user

### 4. Update Collection
Update collection metadata.

```http
PATCH /api/v1/indie/admin/collections/{collection_id}
Authorization: Bearer {token}
Content-Type: application/json
```

**Parameters**:
- `collection_id` (path) - Collection ID

**Request Body** (all fields optional):
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "is_public": true,
  "display_order": 5,
  "cover_image_url": "https://example.com/new-cover.jpg"
}
```

**Response**: `200 OK`
```json
{
  "id": 5,
  "name": "Updated Name",
  "description": "Updated description",
  // ... full collection response
}
```

**Errors**:
- `404 Not Found` - Collection not found
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not a staff/admin user

### 5. Add Book to Collection
Add an approved ebook to a collection.

```http
POST /api/v1/indie/admin/collections/{collection_id}/items
Authorization: Bearer {token}
Content-Type: application/json
```

**Parameters**:
- `collection_id` (path) - Collection ID

**Request Body**:
```json
{
  "ebook_id": 42,
  "display_order": 0,
  "curator_note": "A must-read indie thriller with unexpected twists!"
}
```

**Fields**:
- `ebook_id` (required, integer) - ID of approved ebook to add
- `display_order` (optional, integer, default: 0) - Order within collection
- `curator_note` (optional, string, max 2000 chars) - Curator's note

**Response**: `201 Created`
```json
{
  "id": 15,
  "collection_id": 5,
  "ebook_id": 42,
  "display_order": 0,
  "curator_note": "A must-read indie thriller with unexpected twists!",
  "added_at": "2026-01-26T15:45:00Z",
  "ebook_title": "Quantum Dreams",
  "ebook_description": "A mind-bending sci-fi adventure...",
  "ebook_cover_url": "https://example.com/covers/quantum-dreams.jpg",
  "ebook_genre": "Science Fiction",
  "author_id": 5,
  "author_pen_name": "Jane Smith",
  "average_rating": 4.8,
  "rating_count": 127,
  "available_copies": 3,
  "total_copies": 5
}
```

**Errors**:
- `400 Bad Request` - Book already in collection or invalid data
- `404 Not Found` - Collection or ebook not found (or ebook not approved)
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not a staff/admin user

### 6. Remove Book from Collection
Remove a book from a collection.

```http
DELETE /api/v1/indie/admin/collections/{collection_id}/items/{ebook_id}
Authorization: Bearer {token}
```

**Parameters**:
- `collection_id` (path) - Collection ID
- `ebook_id` (path) - Ebook ID to remove

**Response**: `204 No Content`

**Errors**:
- `404 Not Found` - Collection or item not found
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not a staff/admin user

---

## Collection Types

Recommended values for `collection_type`:
- `curated` - Manually curated by staff
- `auto` - Automatically generated (e.g., "New Releases")
- `seasonal` - Seasonal collections (e.g., "Summer Reading 2026")
- `genre` - Genre-specific collections
- `featured` - Featured/highlighted collections

---

## Slug Format

Slugs must be:
- Lowercase letters, numbers, and hyphens only
- No spaces or special characters
- Unique across all collections
- URL-friendly

**Valid examples**:
- `booktok-favorites`
- `new-indie-releases-2026`
- `staff-picks-winter`
- `hidden-gems`

**Invalid examples**:
- `BookTok Favorites` (spaces, uppercase)
- `new_releases` (underscores)
- `favorites!` (special characters)

---

## Ordering

### Collection Order
Collections are ordered by:
1. `display_order` (ascending) - manual ordering
2. `created_at` (descending) - newest first for same display_order

### Item Order Within Collection
Items are ordered by:
1. `display_order` (ascending) - manual ordering
2. `added_at` (descending) - most recent first for same display_order

---

## Error Responses

All endpoints return standard error responses:

```json
{
  "detail": "Error message describing what went wrong"
}
```

Common status codes:
- `400 Bad Request` - Invalid input data
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## Authentication

Admin endpoints require a valid JWT token in the Authorization header:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

To obtain a token:
1. Login via `/api/v1/auth/login`
2. Use returned access token
3. Token must belong to a user with STAFF, ADMIN, or SUPER_ADMIN role

---

## Example Workflows

### Create a New Collection with Books

1. **Create collection**:
```bash
curl -X POST "http://localhost:8000/api/v1/indie/admin/collections" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sci-Fi Classics",
    "slug": "sci-fi-classics",
    "description": "Essential science fiction reads"
  }'
# Returns: {"id": 10, ...}
```

2. **Add books** (repeat for each book):
```bash
curl -X POST "http://localhost:8000/api/v1/indie/admin/collections/10/items" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ebook_id": 42,
    "display_order": 0,
    "curator_note": "A masterpiece of the genre"
  }'
```

3. **Verify**:
```bash
curl "http://localhost:8000/api/v1/indie/collections/sci-fi-classics"
```

### Update Collection Order

```bash
# Move collection to top (display_order = 0)
curl -X PATCH "http://localhost:8000/api/v1/indie/admin/collections/10" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"display_order": 0}'
```

### Remove Book and Add Different One

```bash
# Remove book
curl -X DELETE "http://localhost:8000/api/v1/indie/admin/collections/10/items/42" \
  -H "Authorization: Bearer $TOKEN"

# Add different book
curl -X POST "http://localhost:8000/api/v1/indie/admin/collections/10/items" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ebook_id": 99,
    "display_order": 0
  }'
```

---

## Rate Limiting

Public endpoints are subject to standard rate limits:
- 100 requests per minute per IP
- Admin endpoints: 60 requests per minute per user

Exceeded rate limits return `429 Too Many Requests`.

---

## Best Practices

1. **Use descriptive names**: Make collection names clear and engaging
2. **Write helpful descriptions**: Explain what makes the collection special
3. **Order thoughtfully**: Use display_order to control visibility
4. **Add curator notes**: Provide context for why each book is included
5. **Test slugs**: Verify slugs are URL-friendly before creating
6. **Update regularly**: Keep seasonal collections current
7. **Monitor performance**: Large collections may need pagination

---

## Frontend Integration Tips

### Display Collections List
```javascript
fetch('/api/v1/indie/collections')
  .then(res => res.json())
  .then(collections => {
    collections.forEach(col => {
      console.log(`${col.name}: ${col.item_count} books`);
    });
  });
```

### Show Collection Details
```javascript
fetch(`/api/v1/indie/collections/${slug}`)
  .then(res => res.json())
  .then(collection => {
    console.log(`Collection: ${collection.name}`);
    collection.items.forEach(item => {
      console.log(`  - ${item.ebook_title} by ${item.author_pen_name}`);
    });
  });
```

### Admin: Create Collection
```javascript
const newCollection = {
  name: "Staff Picks",
  slug: "staff-picks",
  description: "Our favorite indie books this month",
  is_public: true
};

fetch('/api/v1/indie/admin/collections', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(newCollection)
})
  .then(res => res.json())
  .then(collection => console.log('Created:', collection.id));
```

---

## Support

For issues or questions:
- Check logs: `/opt/l30/backend/logs/`
- Review implementation: `/opt/l30/backend/docs/COLLECTIONS_IMPLEMENTATION_SUMMARY.md`
- Run tests: `python3 scripts/test_collections_endpoints.py`
