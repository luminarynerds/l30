<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Frontend API Integration - Quick Reference Guide

## File Locations

| Purpose | File Path | Key Content |
|---------|-----------|-------------|
| **Primary API Client** | `/opt/l30/frontend/src/lib/api-client.ts` | `fetchApi()`, error handling, type guards |
| **API Configuration** | `/opt/l30/frontend/src/services/types.ts` | `API_BASE = '${API_BASE}'` |
| **Service Exports** | `/opt/l30/frontend/src/services/api.ts` | Re-exports all domain APIs |
| **Domain APIs (38 files)** | `/opt/l30/frontend/src/services/*-api.ts` | Specific endpoints per domain |
| **Authentication** | `/opt/l30/frontend/src/contexts/AuthContext.tsx` | Token management, session refresh |
| **Token Storage** | `/opt/l30/frontend/src/utils/tokenStore.ts` | In-memory token store |
| **Logging** | `/opt/l30/frontend/src/utils/logger.ts` | Structured logging |
| **React Query** | `/opt/l30/frontend/src/App.tsx` | Cache config, stale time |
| **Dev Server** | `/opt/l30/frontend/vite.config.ts` | Proxy setup: `/api` → `localhost:8000` |

## API Endpoints

### Base URL
```
Development: ${API_BASE} (proxied to http://localhost:8000)
Production:  https://api.example.com${API_BASE} (set via VITE_API_BASE env var)
```

### Core Endpoints
```
POST   ${API_BASE}/auth/login              - Login (email or LSC card number)
POST   ${API_BASE}/auth/logout             - Logout
POST   ${API_BASE}/auth/refresh            - Refresh token
GET    ${API_BASE}/auth/me                 - Get current user
PUT    ${API_BASE}/auth/me                 - Update profile

GET    ${API_BASE}/catalog                 - Search catalog
GET    ${API_BASE}/catalog/{id}            - Get item details

GET    ${API_BASE}/circulation/checkouts   - Get user's checkouts
GET    ${API_BASE}/circulation/holds       - Get user's holds
POST   ${API_BASE}/circulation/holds       - Place hold
DELETE ${API_BASE}/circulation/holds/{id}  - Cancel hold

GET    ${API_BASE}/events                  - Get events
POST   ${API_BASE}/events/{id}/register    - Register for event
```

## Making API Calls

### Using fetchApi (Primary Method)
```typescript
import { fetchApi, isApiError } from '@/lib/api-client'

// GET
const data = await fetchApi<ItemType>('/endpoint', { token })

// POST
const result = await fetchApi<ResultType>('/endpoint', {
  method: 'POST',
  body: { key: 'value' },
  token
})

// Error handling
try {
  const data = await fetchApi<Type>('/endpoint', { token })
} catch (error) {
  if (isApiError(error)) {
    console.log(error.status, error.detail)
  }
}
```

### Using Service Functions
```typescript
import { searchCatalog, placeHold, getEvents } from '@/services/api'

const results = await searchCatalog({ query: 'book', page: 1 })
const hold = await placeHold(token, itemId)
const events = await getEvents({ category: 'children' })
```

### Using React Query
```typescript
import { useQuery, useMutation } from '@tanstack/react-query'
import { getCatalogItem, placeHold } from '@/services/api'

// Query
const { data, isLoading, error } = useQuery({
  queryKey: ['catalog', itemId],
  queryFn: () => getCatalogItem(itemId),
})

// Mutation
const { mutate } = useMutation({
  mutationFn: () => placeHold(token, itemId),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['holds'] })
    toast.success('Hold placed!')
  },
  onError: (error) => {
    toast.error(getErrorMessage(error))
  }
})

mutate()
```

## Error Handling

### Error Types
```typescript
// All API errors extend this interface
interface ApiError extends Error {
  status: number              // HTTP status (401, 404, 500, etc)
  statusText: string         // HTTP status text
  detail?: string            // Server error message
}

// Check if error is ApiError
if (isApiError(error)) {
  if (error.status === 401) {
    // User not authenticated
  } else if (error.status === 403) {
    // User not authorized
  } else if (error.status === 404) {
    // Resource not found
  }
}
```

### Error Messages
```typescript
import { getErrorMessage } from '@/lib/api-client'

try {
  await someApiCall()
} catch (error) {
  const message = getErrorMessage(error, 'An error occurred')
  toast.error(message)
}
```

## Authentication

### How It Works
1. **Login:** User credentials → Backend returns `access_token` + sets `refresh_token` (httpOnly cookie)
2. **API Calls:** Access token sent in `Authorization: Bearer` header
3. **Token Refresh:** Every 10 minutes, automatically refresh token
4. **Session Timeout:** Show warning at 2 minutes before expiration (WCAG 2.2.1)

### Token Storage
```typescript
// Access token stored in memory (XSS-safe)
import { getAccessToken, setAccessToken } from '@/utils/tokenStore'

const token = getAccessToken()  // Used by API client
setAccessToken(newToken)        // Called by AuthContext on login/refresh
```

### Session Management
```typescript
import { useAuth } from '@/contexts/AuthContext'

const { user, token, isAuthenticated, login, logout, refreshUser } = useAuth()

// Login with card number (LSC prefix) or email
await login('LSC123456', 'password')  // Card login
await login('user@example.com', 'password')  // Email login

// Logout (clears token from memory)
await logout()

// Refresh user data on app load
await refreshUser()
```

## React Query Configuration

```typescript
// Cache settings (in App.tsx)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // 5 minutes - consider per-query
      retry: 1,                        // Retry once on failure
      refetchOnWindowFocus: false,    // Don't refetch on window focus
    },
  },
})
```

### Per-Query Configuration
```typescript
// Different stale times for different data types
useQuery({
  queryKey: ['user'],
  queryFn: () => getMe(token),
  staleTime: Infinity,  // User data changes rarely
  gcTime: 24 * 60 * 60 * 1000,  // Cache for 24 hours
})

useQuery({
  queryKey: ['availability'],
  queryFn: () => checkAvailability(),
  staleTime: 0,  // Always refetch
  retry: 3,      // Retry 3 times for critical data
})
```

## Common Issues & Solutions

### Issue: CORS Error in Production
**Error:** "Response to preflight request doesn't pass access control check"

**Solution:** Backend must send:
```
Access-Control-Allow-Origin: https://frontend.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
```

### Issue: Credentials Not Sent
**Error:** Refresh token not being sent with request

**Solution:** All API calls include `credentials: 'include'` automatically
- Ensure backend sets httpOnly cookie correctly
- Check CORS config includes `Access-Control-Allow-Credentials: true`

### Issue: Token Refresh Fails
**Error:** "Failed to refresh token"

**Solution:**
1. Check refresh endpoint: `POST ${API_BASE}/auth/refresh`
2. Ensure httpOnly cookie contains valid refresh_token
3. Check token hasn't expired completely (beyond lifetime, not just access token)

### Issue: API Base Wrong in Production
**Error:** Requests go to wrong server

**Solution:** Set environment variable:
```bash
VITE_API_BASE=https://api.production.com${API_BASE} npm run build
```

Or in `.env.production`:
```
VITE_API_BASE=https://api.production.com${API_BASE}
```

## Service Modules

### Authentication
- `auth-api.ts` - Login, register, token refresh, password reset

### Content
- `catalog-api.ts` - Search and item details
- `indie-api.ts` - Indie author catalog
- `gutenberg-api.ts` - Project Gutenberg integration

### User Actions
- `circulation-api.ts` - Checkouts, holds, renewals
- `collections-api.ts` - Favorites and reading lists
- `reading-programs-api.ts` - Reading program participation

### Events & Community
- `events-api.ts` - Events and registrations
- `community-api.ts` - Staff bios and announcements

### Staff Features
- `staff-api.ts` - Dashboard, patron management
- `reports-api.ts` - Report generation
- `analytics-api.ts` - Usage analytics

### Advanced Features
- `learning-paths-api.ts` - Course management
- `training-api.ts` - Staff training
- `board-api.ts` - Board management
- `privacy-api.ts` - Data deletion and export

## Development Tips

### Debug API Calls
```typescript
// In development, set log level
if (import.meta.env.DEV) {
  logger.setLevel(LogLevel.DEBUG)
}

// Log API calls
logger.debug('Fetching catalog item', itemId)
```

### Monitor React Query
```typescript
// Use React Query DevTools (add to dependencies)
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

// In App component
<ReactQueryDevtools initialIsOpen={false} />
```

### Test API Calls
```typescript
// Mock in tests
vi.mock('@/services/api', () => ({
  getCatalogItem: vi.fn(() => Promise.resolve(mockItem))
}))

// Or use MSW (Mock Service Worker)
import { http, HttpResponse } from 'msw'

const handlers = [
  http.get('${API_BASE}/catalog/:id', () => {
    return HttpResponse.json(mockItem)
  })
]
```

## Deployment Checklist

- [ ] Set `VITE_API_BASE` environment variable
- [ ] Configure backend CORS headers
- [ ] Test token refresh endpoint
- [ ] Verify httpOnly cookies are set
- [ ] Check error logging is working
- [ ] Test authentication flow end-to-end
- [ ] Verify all service endpoints are accessible
- [ ] Load test `/auth/refresh` endpoint
- [ ] Monitor error rates post-deployment
- [ ] Set up error tracking (Sentry, etc)

---

**For detailed information, see:** `/opt/l30/frontend/FRONTEND_API_ANALYSIS.md`
