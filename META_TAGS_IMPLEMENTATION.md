# Dynamic Open Graph and Twitter Card Meta Tags Implementation

## Overview

This document describes the implementation of dynamic meta tags for social sharing in the Little Schitt Creek Library system. The system generates optimized Open Graph (OG) and Twitter Card meta tags for books, events, authors, and reading lists to enhance social media sharing and search engine optimization (SEO).

## Architecture

### Backend Components

#### 1. API Endpoint: `/api/v1/meta-tags`

**Endpoint Details:**
- **Method:** GET
- **Query Parameters:**
  - `resource_type` (required): One of `book`, `event`, `author`, or `reading-list`
  - `resource_id` (required): Numeric ID of the resource
- **Rate Limit:** 120 requests per minute

**Response Format:**
```json
{
  "resource_type": "book",
  "resource_id": 123,
  "og_title": "The Great Gatsby",
  "og_description": "A classic novel about wealth, love, and the American Dream",
  "og_image": "https://example.com/covers/great-gatsby.jpg",
  "og_url": "https://library.example.com/books/123",
  "og_type": "book",
  "og_site_name": "Little Schitt Creek Library",
  "twitter_card": "summary_large_image",
  "twitter_title": "The Great Gatsby",
  "twitter_description": "A classic novel about wealth, love, and the American Dream",
  "twitter_image": "https://example.com/covers/great-gatsby.jpg",
  "twitter_creator": "@fscottfitzgerald",
  "twitter_site": "@littleschitt",
  "resource_title": "The Great Gatsby",
  "resource_creator": "F. Scott Fitzgerald",
  "resource_image_alt": "Cover of The Great Gatsby",
  "schema_type": "Book"
}
```

**Example Requests:**
```bash
# Book meta tags
GET /api/v1/meta-tags?resource_type=book&resource_id=123

# Event meta tags
GET /api/v1/meta-tags?resource_type=event&resource_id=456

# Author meta tags
GET /api/v1/meta-tags?resource_type=author&resource_id=789

# Reading list meta tags
GET /api/v1/meta-tags?resource_type=reading-list&resource_id=111
```

#### 2. Preview Endpoint: `/api/v1/meta-tags/preview`

Returns meta tags formatted as HTML elements, useful for debugging and development.

**Response Format:**
```json
{
  "html_meta_tags": [
    "<meta property=\"og:title\" content=\"...\">",
    "<meta property=\"og:description\" content=\"...\">",
    ...
  ],
  "html_preview": "<meta property=\"og:title\" content=\"...\">\\n<meta property=\"og:description\" content=\"...\">\\n...",
  "meta_tags": { /* Full meta tags response */ }
}
```

### Backend Implementation Files

#### 1. `/opt/lsc/backend/app/schemas/meta_tags.py`
Pydantic models for request/response validation:
- `OpenGraphTags`: OG-specific meta tags
- `TwitterCardTags`: Twitter Card-specific meta tags
- `MetaTagsResponse`: Complete response with all tags
- `MetaTagsNotFoundResponse`: Fallback response when resource not found

#### 2. `/opt/lsc/backend/app/services/meta_tags_service.py`
Business logic for generating meta tags:
- `MetaTagsService`: Main service class with static methods
  - `generate_meta_tags()`: Main entry point
  - `_generate_book_meta_tags()`: Generate for books
  - `_generate_event_meta_tags()`: Generate for events
  - `_generate_author_meta_tags()`: Generate for author profiles
  - `_generate_reading_list_meta_tags()`: Generate for reading lists
  - `_get_default_meta_tags()`: Fallback with sensible defaults

**Key Features:**
- Truncates descriptions to 155 characters for optimal display
- Extracts cover images or uses defaults
- Handles missing data gracefully
- Provides fallback meta tags with library branding
- Includes JSON-LD structured data support

#### 3. `/opt/lsc/backend/app/api/v1/meta_tags.py`
FastAPI router with endpoints:
- `GET /meta-tags`: Generate dynamic meta tags
- `GET /meta-tags/preview`: Preview as HTML elements

**Characteristics:**
- Comprehensive API documentation
- Error handling with graceful degradation
- Request ID tracking for debugging
- Rate limiting integration
- Structured logging

### Frontend Components

#### 1. `/opt/lsc/frontend/src/lib/meta-tags.ts`
Core utility functions:
- `fetchMetaTags()`: Fetch meta tags from API with fallback
- `fetchMetaTagsPreview()`: Get HTML preview
- `injectMetaTags()`: Inject tags into document head
- `generateMetaTagsHTML()`: Generate HTML string for SSR
- `getDefaultMetaTags()`: Get default tags
- `setupMetaTags()`: Easy setup wrapper
- `escapeHTML()`: XSS prevention

**Features:**
- Removes existing managed meta tags before injecting new ones
- Injects JSON-LD structured data
- Updates document title
- Includes security measures (HTML escaping)
- Works both client-side and server-side

#### 2. `/opt/lsc/frontend/src/hooks/useMetaTags.ts`
React hook for component integration:
- `useMetaTags()`: Automatic meta tag management
- `useManualMetaTags()`: Manual control variant

**Features:**
- Loading and error states
- Automatic fetch and injection
- Callback support for success/error
- Updates on dependency changes
- Fallback to default tags on error

## Database Queries

The service executes targeted queries for each resource type:

### Books
```python
SELECT * FROM catalog_items WHERE id = ? AND item_type = 'book'
```
- Retrieves: title, author, description, cover_url

### Events
```python
SELECT * FROM events WHERE id = ? AND is_published = true
```
- Retrieves: title, description, location, is_virtual, image_url

### Authors
```python
SELECT * FROM users WHERE id = ? AND role IN (PATRON, STAFF, ADMIN)
```
- Retrieves: first_name, last_name, (optionally: bio from profile)

### Reading Lists
```python
SELECT * FROM reading_lists
WHERE id = ? AND is_public = true
JOIN users ON reading_lists.user_id = users.id
```
- Retrieves: name, description, user info, item count

## Usage Examples

### Backend - Python
```python
from app.services.meta_tags_service import MetaTagsService
from app.core.database import get_db

# Generate meta tags
async with AsyncSession() as session:
    meta_tags = await MetaTagsService.generate_meta_tags(
        resource_type="book",
        resource_id=123,
        db=session,
        base_url="https://library.example.com"
    )
    print(meta_tags.og_title)
```

### Frontend - React Hook
```tsx
import { useMetaTags } from '@/hooks/useMetaTags';

export function BookDetail({ bookId }: { bookId: number }) {
  const { metaTags, isLoading, error } = useMetaTags('book', bookId, {
    autoInject: true,
    onSuccess: (tags) => console.log('Meta tags updated:', tags),
    onError: (error) => console.error('Failed to load meta tags:', error),
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h1>{metaTags?.resource_title}</h1>
      <p>{metaTags?.og_description}</p>
    </div>
  );
}
```

### Frontend - Utility Functions
```tsx
import { fetchMetaTags, injectMetaTags, generateMetaTagsHTML } from '@/lib/meta-tags';

// Fetch and inject
const tags = await fetchMetaTags('book', 123);
injectMetaTags(tags);

// Generate HTML for SSR
const html = generateMetaTagsHTML(tags);
// Output: <meta property="og:title" content="...">...

// Get preview
const preview = await fetchMetaTagsPreview('event', 456);
console.log(preview.html_preview);
```

## Resource-Specific Behavior

### Books
- **og:type:** `book`
- **twitter:card:** `summary_large_image`
- **Data Source:** CatalogItem model
- **Includes:**
  - Title from catalog_items.title
  - Author from catalog_items.author
  - Description from catalog_items.description (truncated)
  - Cover image from catalog_items.cover_url or default

### Events
- **og:type:** `website` (or `event` with structured data)
- **twitter:card:** `summary_large_image`
- **Data Source:** Event model
- **Includes:**
  - Event title
  - Event description (truncated)
  - Event location and virtual status
  - Event image from events.image_url or default

### Authors
- **og:type:** `profile`
- **twitter:card:** `summary` (smaller)
- **Data Source:** User model
- **Includes:**
  - Author name (first + last)
  - Generic description
  - Profile image or avatar

### Reading Lists
- **og:type:** `website`
- **twitter:card:** `summary`
- **Data Source:** ReadingList model with user relationship
- **Includes:**
  - List name
  - List description
  - Creator name (from relationship)
  - Item count
  - Generic list image

## Error Handling & Fallbacks

1. **Missing Resource:** Returns default meta tags with `resource_found: false`
2. **Database Error:** Logs error and returns default meta tags
3. **API Error:** Frontend falls back to default tags
4. **Missing Fields:** Uses sensible defaults (e.g., generic image, truncated description)

## Security Considerations

1. **XSS Prevention:** All user-generated content is HTML-escaped
2. **Rate Limiting:** 120 requests/minute per IP
3. **Input Validation:** Query parameters validated with regex patterns
4. **Safe Defaults:** Falls back to library branding instead of exposing errors

## Performance

1. **Caching:** Consider adding Redis caching for high-traffic resources
2. **Indexing:** Queries use indexed columns (id, is_published)
3. **Rate Limiting:** Prevents abuse
4. **Async Operations:** All database operations are async

## Future Enhancements

1. **Caching Layer:** Add Redis/Memcached for frequently accessed resources
2. **Custom Creator Fields:** Support custom Twitter handles for resources
3. **Dynamic Images:** Generate custom social images with titles/previews
4. **Multilingual Support:** Generate tags in multiple languages
5. **Analytics:** Track social sharing metrics
6. **Preview Image Generation:** Create dynamic preview images server-side
7. **Schema.org Support:** Expand structured data for all resource types

## Configuration

### Default Values
- **Site Name:** "Little Schitt Creek Library"
- **Twitter Handle:** "@littleschitt"
- **Default Image:** "https://library.example.com/default-og-image.jpg"
- **Description Truncation:** 155 characters

### Customization
Edit `MetaTagsService` class constants:
```python
DEFAULT_SITE_NAME = "Little Schitt Creek Library"
DEFAULT_TWITTER_SITE = "@littleschitt"
DEFAULT_OG_IMAGE = "https://library.example.com/default-og-image.jpg"
DEFAULT_DESCRIPTION = "Discover books, events, and more..."
```

## Testing

### API Testing
```bash
# Test book meta tags
curl "http://localhost:8000/api/v1/meta-tags?resource_type=book&resource_id=1"

# Test with preview
curl "http://localhost:8000/api/v1/meta-tags/preview?resource_type=event&resource_id=1"
```

### Frontend Testing
```typescript
// Test in browser console
import { fetchMetaTags, injectMetaTags } from './lib/meta-tags';

const tags = await fetchMetaTags('book', 123);
console.log(tags);
injectMetaTags(tags);
```

## Integration Points

1. **Reading Pages:** Call `useMetaTags('book', bookId)` on book detail pages
2. **Event Pages:** Call `useMetaTags('event', eventId)` on event pages
3. **Author Pages:** Call `useMetaTags('author', authorId)` on author profiles
4. **List Pages:** Call `useMetaTags('reading-list', listId)` on reading list pages
5. **SSR Integration:** Use `generateMetaTagsHTML()` in server-side render logic

## Files Modified

### Backend
- `/opt/lsc/backend/app/api/v1/meta_tags.py` (NEW)
- `/opt/lsc/backend/app/services/meta_tags_service.py` (NEW)
- `/opt/lsc/backend/app/schemas/meta_tags.py` (NEW)
- `/opt/lsc/backend/app/api/v1/__init__.py` (MODIFIED - added meta_tags import)
- `/opt/lsc/backend/app/main.py` (MODIFIED - added meta_tags router)

### Frontend
- `/opt/lsc/frontend/src/lib/meta-tags.ts` (NEW)
- `/opt/lsc/frontend/src/hooks/useMetaTags.ts` (NEW)

## Commits

- `6c488218`: Implement comprehensive privacy audit logging for LSC Library (includes meta_tags implementation)
- `60df0cad`: Add meta_tags module to API imports
- `3a21294f`: Add meta_tags router registration to main app

## Related Standards

- [Open Graph Protocol](https://ogp.me/)
- [Twitter Card Documentation](https://developer.twitter.com/en/docs/twitter-for-websites/cards/overview/abouts-cards)
- [JSON-LD Schema.org](https://schema.org/)
- [SEO Best Practices](https://developers.google.com/search/docs/beginner/seo-starter-guide)
