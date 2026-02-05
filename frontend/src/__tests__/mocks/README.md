# MSW Mock Handlers

Mock Service Worker (MSW) handlers for testing frontend components with API mocking.

## Files

### `handlers-seeded-data.ts`

Comprehensive MSW handlers matching all seeded data from backend seed scripts.

**Coverage:**
- Catalog items (20+ diverse items)
- Events (5+ upcoming events)
- Reading programs (3+ programs)
- Rooms (4+ rooms with full amenities)
- Staff directory (4+ staff members)
- Database subscriptions (6+ databases)
- Collections (4+ collections)
- Announcements (2+ banners)
- Authentication (login, logout, refresh)
- User profile endpoints

**Usage:**

```typescript
import { setupServer } from 'msw/node'
import { seedDataHandlers } from '@/__tests__/mocks/handlers-seeded-data'

// Set up server with handlers
const server = setupServer(...seedDataHandlers)

// In beforeAll
beforeAll(() => server.listen())

// In afterEach
afterEach(() => server.resetHandlers())

// In afterAll
afterAll(() => server.close())
```

### `handlers.ts` (Existing)

Original MSW handlers for staff analytics, at-risk patrons, events, reviews, etc.

**Usage:**

```typescript
import { handlers } from '@/__tests__/mocks/handlers'

const server = setupServer(...handlers)
```

## Creating Custom Handlers

To create handlers matching specific seeded data:

```typescript
import { http, HttpResponse } from 'msw'

export const customHandlers = [
  http.get('/api/v1/custom', () => {
    return HttpResponse.json({
      items: [
        { id: 1, name: 'Item 1' },
        { id: 2, name: 'Item 2' },
      ],
      total: 2,
    })
  }),
]
```

## Combining Handlers

Use multiple handler sets together:

```typescript
import { setupServer } from 'msw/node'
import { handlers as defaultHandlers } from './handlers'
import { seedDataHandlers } from './handlers-seeded-data'

// Combine handlers (seeded data handlers override defaults)
const server = setupServer(
  ...defaultHandlers,
  ...seedDataHandlers,
)
```

## Testing with Seeded Data

### Example: Testing Catalog Page with Seeded Items

```typescript
import { render, screen, waitFor } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { seedDataHandlers } from '@/__tests__/mocks/handlers-seeded-data'
import CatalogPage from '@/pages/CatalogPage'

const server = setupServer(...seedDataHandlers)

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

it('displays seeded catalog items', async () => {
  render(<CatalogPage />)

  await waitFor(() => {
    expect(screen.getByText('Seeded Book 1')).toBeInTheDocument()
  })
})
```

### Example: Overriding Handler Response

```typescript
server.use(
  http.get('/api/v1/catalog', () => {
    return HttpResponse.json({
      items: [
        { id: 1, title: 'Custom Item' },
      ],
      total: 1,
    })
  })
)
```

## Data Matching

The seeded data handlers return data structures matching:
- `backend/tests/test_seeded_data_loading.py` - Expected minimum counts
- `backend/scripts/seed_*.py` - Actual seeded data structure
- `frontend/src/__tests__/utils/mock-helpers.ts` - Type definitions

## API Endpoints Covered

### Catalog
- `GET /api/v1/catalog` - List all items
- `GET /api/v1/catalog/:id` - Get specific item

### Events
- `GET /api/v1/events` - List events
- `GET /api/v1/events/:id` - Get specific event

### Reading Programs
- `GET /api/v1/reading-programs` - List programs
- `GET /api/v1/reading-programs/:id` - Get specific program

### Rooms
- `GET /api/v1/rooms` - List rooms
- `GET /api/v1/rooms/:id` - Get specific room

### Staff
- `GET /api/v1/staff` - List staff
- `GET /api/v1/staff/:id` - Get specific staff member

### Database Subscriptions
- `GET /api/v1/databases` - List databases
- `GET /api/v1/databases/:id` - Get specific database

### Collections
- `GET /api/v1/collections` - List collections
- `GET /api/v1/collections/:id` - Get specific collection

### Announcements
- `GET /api/v1/announcements` - List announcements

### Authentication
- `POST /api/v1/login` - User login
- `POST /api/v1/logout` - User logout
- `POST /api/v1/refresh` - Refresh token

### Users
- `GET /api/v1/users/me` - Current user profile
- `GET /api/v1/users/:id` - Get specific user

### Health
- `GET /api/v1/health` - API health check

## Debugging

Enable logging to see all MSW requests:

```typescript
// In test setup
server.listen({ onUnhandledRequest: 'warn' })
```

View network calls in your test output when a request doesn't have a matching handler.

## References

- [MSW Documentation](https://mswjs.io/)
- [MSW API Reference](https://mswjs.io/docs/api/)
- Seeded Data: `docs/SEEDED_DATA_LOADING_CHECKLIST.md`
- Test Utilities: `src/__tests__/utils/mock-helpers.ts`
