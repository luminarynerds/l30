# Meta Tags Quick Start Guide

## API Endpoints

### Get Meta Tags
```
GET /api/v1/meta-tags?resource_type={type}&resource_id={id}
```

**Types:** `book`, `event`, `author`, `reading-list`

**Example:**
```bash
curl "http://localhost:8000/api/v1/meta-tags?resource_type=book&resource_id=123"
```

**Response:**
```json
{
  "resource_type": "book",
  "resource_id": 123,
  "og_title": "The Great Gatsby",
  "og_description": "A classic novel...",
  "og_image": "https://...",
  "og_url": "https://library.example.com/books/123",
  "og_type": "book",
  "og_site_name": "Little Schitt Creek Library",
  "twitter_card": "summary_large_image",
  "twitter_title": "The Great Gatsby",
  "twitter_description": "A classic novel...",
  "twitter_image": "https://...",
  "twitter_creator": "@author",
  "twitter_site": "@littleschitt",
  "resource_title": "The Great Gatsby",
  "resource_creator": "F. Scott Fitzgerald",
  "resource_image_alt": "Cover of The Great Gatsby",
  "schema_type": "Book"
}
```

### Preview Meta Tags
```
GET /api/v1/meta-tags/preview?resource_type={type}&resource_id={id}
```

Returns HTML-formatted meta tags for debugging.

## Frontend Usage - React Hook

### Basic Usage
```tsx
import { useMetaTags } from '@/hooks/useMetaTags';

export function BookPage({ bookId }: { bookId: number }) {
  const { metaTags, isLoading, error } = useMetaTags('book', bookId);

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error!</div>;

  return <h1>{metaTags?.resource_title}</h1>;
}
```

### With Callbacks
```tsx
const { metaTags } = useMetaTags('book', bookId, {
  autoInject: true,
  onSuccess: (tags) => console.log('Loaded:', tags.og_title),
  onError: (err) => console.error(err),
});
```

### Manual Control
```tsx
import { useManualMetaTags, fetchMetaTags } from '@/hooks/useMetaTags';

const { injectTags } = useManualMetaTags();

const handleCustomFetch = async () => {
  const tags = await fetchMetaTags('event', 456);
  injectTags(tags);
};
```

## Frontend Usage - Utility Functions

### Fetch and Inject
```typescript
import { fetchMetaTags, injectMetaTags } from '@/lib/meta-tags';

const tags = await fetchMetaTags('book', 123);
injectMetaTags(tags);
```

### Generate HTML (for SSR)
```typescript
import { generateMetaTagsHTML, fetchMetaTags } from '@/lib/meta-tags';

const tags = await fetchMetaTags('book', 123);
const html = generateMetaTagsHTML(tags);
// Output: <meta property="og:title" content="...">...
```

### Get Default Tags
```typescript
import { getDefaultMetaTags } from '@/lib/meta-tags';

const defaults = getDefaultMetaTags('book', 123);
```

## Backend - Service Usage

```python
from app.services.meta_tags_service import MetaTagsService
from app.core.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession

async def get_resource_meta(db: AsyncSession):
    tags = await MetaTagsService.generate_meta_tags(
        resource_type="book",
        resource_id=123,
        db=db,
        base_url="https://library.example.com"
    )
    return tags
```

## HTML Integration

### Client-Side Injection
```html
<script>
import { setupMetaTags } from '@/lib/meta-tags';

const setup = setupMetaTags();
await setup('book', 123);
</script>
```

### Server-Side Rendering
```html
<!-- In your template -->
{%- for tag in meta_tags_html %}
  {{ tag|safe }}
{%- endfor %}
```

## Supported Resource Types

| Type | Source | og:type | Data |
|------|--------|---------|------|
| `book` | CatalogItem | `book` | Title, Author, Cover, Description |
| `event` | Event | `website` | Title, Date, Location, Image |
| `author` | User | `profile` | Name, Bio, Profile Image |
| `reading-list` | ReadingList | `website` | Name, Creator, Items, Description |

## Common Integration Points

### Book Detail Page
```tsx
export function BookDetail({ id }: { id: number }) {
  const { metaTags } = useMetaTags('book', id);
  // Meta tags auto-injected into document head
  return <BookContent />;
}
```

### Event Page
```tsx
export function EventDetail({ id }: { id: number }) {
  const { metaTags } = useMetaTags('event', id);
  return <EventContent />;
}
```

### Author Profile
```tsx
export function AuthorProfile({ id }: { id: number }) {
  const { metaTags } = useMetaTags('author', id);
  return <AuthorContent />;
}
```

### Reading List Page
```tsx
export function ReadingListDetail({ id }: { id: number }) {
  const { metaTags } = useMetaTags('reading-list', id);
  return <ReadingListContent />;
}
```

## Configuration

Default values in `MetaTagsService`:
- **Site Name:** Little Schitt Creek Library
- **Twitter:** @littleschitt
- **Default Image:** https://library.example.com/default-og-image.jpg

To customize, edit `/opt/lsc/backend/app/services/meta_tags_service.py`:
```python
DEFAULT_SITE_NAME = "Your Library Name"
DEFAULT_TWITTER_SITE = "@yourhandle"
```

## Rate Limiting

- **Limit:** 120 requests per minute
- **Applied to:** All meta tag endpoints
- **Per:** IP address

## Error Handling

The API gracefully handles errors:
- Missing resource → Returns default meta tags with `resource_found: false`
- Database error → Logs error, returns defaults
- Frontend error → Falls back to default tags automatically

## Testing

### Quick Test
```bash
# Test book
curl "http://localhost:8000/api/v1/meta-tags?resource_type=book&resource_id=1"

# Test preview
curl "http://localhost:8000/api/v1/meta-tags/preview?resource_type=book&resource_id=1"
```

### Browser Console
```javascript
import { fetchMetaTags } from './lib/meta-tags.ts';
const tags = await fetchMetaTags('book', 123);
console.log(tags);
```

## Performance Tips

1. **Cache frequently accessed resources:** The API supports caching
2. **Batch requests:** Consider batching multiple tag fetches
3. **Preload on navigation:** Use React Router's loaders
4. **Lazy load:** Only fetch when needed

## Social Media Results

When you share a link with properly set meta tags:

### Facebook
- Displays og:title, og:description, og:image
- Shows og:url as canonical link

### Twitter
- Displays twitter:title, twitter:description, twitter:image
- Uses card type from twitter:card
- Shows @twitter:creator and @twitter:site

### LinkedIn
- Uses og:title, og:description, og:image
- Respects og:url for canonicalization

## SEO Benefits

Properly set meta tags improve:
- Social media click-through rates (CTR)
- Search engine visibility
- Rich snippet display
- Knowledge graph integration (with schema.org)

## Files Location

### Backend
- API: `/opt/lsc/backend/app/api/v1/meta_tags.py`
- Service: `/opt/lsc/backend/app/services/meta_tags_service.py`
- Schema: `/opt/lsc/backend/app/schemas/meta_tags.py`

### Frontend
- Utilities: `/opt/lsc/frontend/src/lib/meta-tags.ts`
- Hook: `/opt/lsc/frontend/src/hooks/useMetaTags.ts`

## Support

For issues or enhancements:
1. Check `/opt/lsc/META_TAGS_IMPLEMENTATION.md` for details
2. Review API responses for resource_found status
3. Check browser console for client-side errors
4. Check server logs for backend errors
