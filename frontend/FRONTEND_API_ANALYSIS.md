# Frontend API Integration Analysis - LSC Library System

## Executive Summary

The LSC frontend codebase is a mature React/TypeScript application with **comprehensive API integration patterns**, well-structured error handling, and proper security measures. The API layer uses **fetch-based client** with **centralized token management** and domain-specific service modules.

**Key Stats:**
- 38+ domain-specific API service files
- Centralized API client with standardized error handling
- React Query integration for data fetching and caching
- Token stored in-memory for XSS protection
- HttpOnly cookies for refresh token security

---

## 1. WHERE API CALLS ARE MADE

### A. API Base Configuration

**File:** `/opt/lsc/frontend/src/services/types.ts`
```typescript
export const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'
```

**Key Details:**
- Default endpoint: `/api/v1`
- Configurable via `VITE_API_BASE` environment variable
- Falls back to relative path for local development

### B. Centralized API Client

**File:** `/opt/lsc/frontend/src/lib/api-client.ts` (180 lines)

This is the PRIMARY API integration layer providing:

```typescript
// Core fetch wrapper
export async function fetchApi<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T>

// Convenience methods
export function get<T>(endpoint: string, token?: string): Promise<T>
export function post<T>(endpoint: string, body?: unknown, token?: string): Promise<T>
export function put<T>(endpoint: string, body?: unknown, token?: string): Promise<T>
export function patch<T>(endpoint: string, body?: unknown, token?: string): Promise<T>
export function del<T = void>(endpoint: string, token?: string): Promise<T>
```

**Features:**
- ✅ Automatic Bearer token injection via `Authorization` header
- ✅ JSON content-type handling
- ✅ Error parsing and standardized ApiError type
- ✅ FormData/URLSearchParams support
- ✅ Credentials include for httpOnly cookie handling
- ✅ Type-safe response parsing

### C. Domain-Specific API Services (38 modules)

All services follow this pattern:

**Example - Events API:** `/opt/lsc/frontend/src/services/events-api.ts`
```typescript
import { fetchApi, isApiError } from '@/lib/api-client'

export async function getEvents(filters: EventFilters = {}): Promise<EventsResult> {
  try {
    const params = new URLSearchParams()
    // Build params...
    return await fetchApi<EventsResult>(`/events?${params}`)
  } catch {
    throw new Error('Failed to fetch events')
  }
}
```

**Complete Service List:**
```
1. auth-api.ts              - Authentication & user management
2. catalog-api.ts           - Catalog search & item details
3. catalog-api.ts           - Catalog search & item details
4. circulation-api.ts       - Checkouts, holds, renewals, fines
5. events-api.ts            - Events, registrations, reviews
6. reading-programs-api.ts  - Reading programs & participation
7. staff-api.ts             - Staff dashboard & patron management
8. collections-api.ts       - Favorites & reading lists
9. lifecycle-api.ts         - Item lifecycle management
10. community-api.ts        - Staff bios, Ernie, cookies
11. ai-tools-api.ts         - AI assistant tools
12. analytics-api.ts        - Analytics & reporting
13. inventory-api.ts        - Inventory management
14. announcements-api.ts    - Library announcements
15. knowledge-base-api.ts   - Knowledge base articles
16. acquisition-api.ts      - Purchase orders, vendors, funds
17. training-api.ts         - Training modules, courses
18. reading-gamification-api.ts - Leaderboards, achievements
19. learning-paths-api.ts   - Learning path management
20. certificates-api.ts     - Certificate issuance
21. notifications-api.ts    - Notification management
22. cataloging-api.ts       - Z39.50 copy cataloging
23. patron-segmentation-api.ts - Patron tags & groups
24. library-agents-api.ts   - AI assistants
25. streaming-api.ts        - Hoopla, Kanopy integrations
26. indie-api.ts            - Indie author catalog
27. overdrive-api.ts        - OverDrive integration
28. gutenberg-api.ts        - Project Gutenberg integration
29. makerspace-api.ts       - Makerspace management
30. linked-data-api.ts      - Linked data features
31. privacy-api.ts          - Privacy & data deletion
32. reports-api.ts          - Report generation
33. board-api.ts            - Board management
34. edi-api.ts              - EDI messages
35. learning-paths-api.ts   - Learning paths
36. patron-communication-api.ts - Patron communication
37. homeboundApi.ts         - Homebound delivery service
38. staff-picks-api.ts      - Staff picks management
```

### D. Service Re-exports

**File:** `/opt/lsc/frontend/src/services/api.ts`

Central aggregation point that re-exports all domain APIs:
```typescript
export * from './auth-api'
export * from './catalog-api'
export * from './circulation-api'
// ... 35+ more exports
```

This provides single import: `import { getEvents, searchCatalog, placeHold } from '@/services/api'`

### E. React Query Integration

**File:** `/opt/lsc/frontend/src/App.tsx`
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Providers... */}
    </QueryClientProvider>
  )
}
```

**Usage in Components:**
```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['catalog', itemId],
  queryFn: () => getCatalogItem(itemId),
})

const { mutate } = useMutation({
  mutationFn: (data) => placeHold(token, itemId),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['holds'] })
})
```

---

## 2. ERROR HANDLING & LOGGING

### A. Centralized Error Handling

**File:** `/opt/lsc/frontend/src/lib/api-client.ts`

```typescript
export interface ApiError extends Error {
  status: number
  statusText: string
  detail?: string
}

function createApiError(status: number, statusText: string, detail?: string): ApiError {
  const message = detail || statusText || `Request failed with status ${status}`
  const error = new Error(message) as ApiError
  error.name = 'ApiError'
  error.status = status
  error.statusText = statusText
  error.detail = detail
  return error
}

async function parseErrorResponse(res: Response): Promise<string | undefined> {
  try {
    const data = await res.json()
    return data.detail || data.message || data.error
  } catch {
    return undefined
  }
}
```

### B. Service-Level Error Handling

**Pattern in Services:** `/opt/lsc/frontend/src/services/circulation-api.ts`

```typescript
export async function getMyHolds(token: string): Promise<Hold[]> {
  try {
    return await fetchApi<Hold[]>('/circulation/holds', { token })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to view your holds.')
      }
      throw new Error(error.detail || 'Failed to fetch your holds')
    }
    throw new Error('Failed to fetch holds')
  }
}
```

**Status-Specific Error Handling Examples:**
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Permission denied
- `404 Not Found` - Resource doesn't exist
- `409 Conflict` - Business logic violation (e.g., item already in hold)
- `423 Locked` - Account lockout
- `429 Too Many Requests` - Rate limiting

### C. Logging Utility

**File:** `/opt/lsc/frontend/src/utils/logger.ts`

```typescript
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

class Logger {
  private logLevel: LogLevel = LogLevel.INFO

  setLevel(level: LogLevel) {
    this.logLevel = level
  }

  debug(message: string, ...args: unknown[]) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(`[DEBUG] ${message}`, ...args)
    }
  }

  error(message: string, ...args: unknown[]) {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(`[ERROR] ${message}`, ...args)
    }
  }
}

export const logger = new Logger()

// Automatically set to DEBUG in development
if (import.meta.env.MODE === 'development') {
  logger.setLevel(LogLevel.DEBUG)
}
```

### D. Toast Notifications for User Feedback

**Pattern Used Throughout:**
```typescript
import toast from 'react-hot-toast'

try {
  await placeHold(token, itemId)
  toast.success('Hold placed successfully!')
} catch (error) {
  toast.error(getErrorMessage(error))
}
```

---

## 3. API ENDPOINT CONFIGURATION

### A. Development Server Configuration

**File:** `/opt/lsc/frontend/vite.config.ts`

```typescript
export default defineConfig({
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',  // Backend development server
        changeOrigin: true,
      },
    },
  },
})
```

**What This Does:**
- Requests to `/api/*` are proxied to `http://localhost:8000/api/*`
- `changeOrigin: true` rewrites the Host header to the target
- Avoids CORS issues in development

### B. Environment Variable Configuration

**File:** `/opt/lsc/frontend/src/services/types.ts`

```typescript
export const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'
```

**Configuration Methods:**
1. **Default:** Uses relative path `/api/v1`
2. **Environment Variable:** Set `VITE_API_BASE` (e.g., `https://api.example.com/v1`)
3. **Development:** Proxy via vite handles `/api` → `localhost:8000`

### C. Endpoint Structure

All endpoints follow REST convention with `/api/v1` base:

```
GET    /api/v1/catalog                    - Search catalog
GET    /api/v1/catalog/{id}               - Get item details
POST   /api/v1/events/{id}/register       - Register for event
GET    /api/v1/circulation/checkouts      - Get user checkouts
POST   /api/v1/circulation/holds          - Place hold
GET    /api/v1/auth/me                    - Get current user
POST   /api/v1/auth/login                 - Login
POST   /api/v1/auth/logout                - Logout
POST   /api/v1/auth/refresh               - Refresh token
```

---

## 4. CORS & REQUEST-RELATED ISSUES

### A. CORS Configuration

**Development:**
- ✅ Handled by Vite proxy (vite.config.ts)
- Requests to `/api/*` proxied to backend
- No CORS headers needed in dev

**Production:**
- Backend must send proper CORS headers:
  ```
  Access-Control-Allow-Origin: https://frontend.example.com
  Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH
  Access-Control-Allow-Headers: Content-Type, Authorization
  Access-Control-Allow-Credentials: true
  ```

### B. Credentials Handling

**File:** `/opt/lsc/frontend/src/lib/api-client.ts` (line 92)

```typescript
const request: RequestInit = {
  ...fetchOptions,
  headers,
  credentials: 'include',  // Required for httpOnly cookie handling
}
```

**What This Does:**
- Sends cookies with every request (including httpOnly refresh tokens)
- Required for backend to verify session via cookies
- CORS must include `Access-Control-Allow-Credentials: true`

### C. HttpOnly Cookie Management

**Authentication Flow:**
1. **Login:** Backend returns `access_token` (in response body) + sets `refresh_token` (httpOnly cookie)
2. **API Calls:** 
   - Access token sent via `Authorization: Bearer` header
   - Refresh token automatically sent in Cookie header (httpOnly)
3. **Token Refresh:** 
   - Backend validates refresh_token from cookies
   - Returns new access_token in response body
   - Sets new refresh_token in httpOnly cookie

**Security Benefits:**
- ✅ Access token in memory only (cannot be stolen by XSS)
- ✅ Refresh token in httpOnly cookie (cannot be accessed by JavaScript)
- ✅ Automatic cookie transmission by browser

### D. Potential CORS Issues & Solutions

**Issue 1: Missing `Access-Control-Allow-Credentials`**
```
Error: "Response to preflight request doesn't pass access control check"
Solution: Add header to backend CORS config
```

**Issue 2: Wildcard origin with credentials**
```
Error: "Cannot use wildcard in Access-Control-Allow-Origin with credentials"
Solution: Specify exact origin (not "*") when credentials:true
```

**Issue 3: Content-Type mismatch**
```
Error: Preflight request fails for application/json
Solution: Ensure backend allows "Content-Type" in allowed headers
```

---

## 5. TOKEN MANAGEMENT & AUTHENTICATION

### A. Token Store (Memory-Based)

**File:** `/opt/lsc/frontend/src/utils/tokenStore.ts`

```typescript
let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function clearAccessToken(): void {
  accessToken = null
}
```

**Why In-Memory Storage:**
- ✅ XSS-proof (inaccessible to malicious scripts)
- ✅ Cannot be stolen via localStorage inspection
- ✅ Cleared on page reload (session expires naturally)

### B. Authentication Context

**File:** `/opt/lsc/frontend/src/contexts/AuthContext.tsx`

**Token Refresh Strategy:**
```typescript
// Refresh 10 minutes before expiration
const REFRESH_INTERVAL_MS = 10 * 60 * 1000

// Show session timeout warning 2 minutes before expiration (WCAG 2.2.1)
const TIMEOUT_WARNING_MS = 2 * 60 * 1000

const doRefreshToken = async (): Promise<string | null> => {
  try {
    const response = await refreshAccessToken()
    const newToken = response.access_token
    setToken(newToken)
    setAccessToken(newToken)  // Update memory store
    return newToken
  } catch (error) {
    clearAuth()  // Session expired
    return null
  }
}
```

**Session Management:**
- Access tokens: 15 minutes (set by backend)
- Refresh interval: 10 minutes
- Warning shown: 2 minutes before expiration
- User can extend or will be logged out

---

## 6. KEY FINDINGS & POTENTIAL ISSUES

### Strengths ✅

1. **Centralized API Client** - Single source of truth for all HTTP calls
2. **Strong TypeScript Types** - Full type safety for requests/responses
3. **Error Type Guards** - `isApiError()` for proper error discrimination
4. **Token Security** - In-memory storage + httpOnly cookies
5. **React Query Integration** - Proper caching and data invalidation patterns
6. **Session Management** - Automatic token refresh with user notifications
7. **Comprehensive Service Coverage** - 38 domain-specific API modules
8. **Status-Specific Error Messages** - User-friendly messages per HTTP status

### Issues Found ⚠️

1. **Duplicate API Helper Code**
   - **Files:** 
     - `/opt/lsc/frontend/src/components/training/QuizPlayer.tsx` (line 63-80)
     - `/opt/lsc/frontend/src/components/training/api.ts` (custom fetch wrappers)
     - `/opt/lsc/frontend/src/services/api.ts` (old default export)
   - **Issue:** Multiple implementations of fetch wrapper
   - **Fix:** Use `lib/api-client.ts` everywhere, remove duplicates

2. **Inconsistent Error Handling**
   - Some services throw strings, others throw objects
   - Some use `isApiError()`, others use generic catch
   - **Fix:** Standardize on `isApiError()` check pattern

3. **Privacy API Uses Direct Fetch**
   - **File:** `/opt/lsc/frontend/src/services/privacy-api.ts`
   - Uses direct `fetch()` instead of `fetchApi()`
   - **Issue:** Inconsistent error handling, doesn't use centralized client
   - **Fix:** Migrate to `fetchApi()` helper

4. **Missing Error Context in Some Functions**
   - Example: `getRelatedEvents()` returns empty array on any error
   - **Issue:** Caller can't distinguish between empty result vs. actual error
   - **Fix:** Return error state or throw with proper error details

5. **React Query Configuration Conservative**
   - 5-minute stale time might be too long for some data
   - Global retry: 1 might cause issues for some operations
   - **Recommendation:** Use per-query configuration for different data types

6. **Token Refresh Happens Even on Page Redirect**
   - **Issue:** If user navigates away, refresh timer continues
   - **Current:** Relies on cleanup in useEffect
   - **Recommendation:** Add activity tracking to detect real inactivity

### Configuration Gaps ⚠️

1. **No Error Boundary for API Failures**
   - Individual components handle errors, but no global fallback
   - **Recommendation:** Add error boundary wrapper for unexpected errors

2. **Missing Request Timeout Configuration**
   - `fetch()` doesn't have built-in timeout
   - **Recommendation:** Implement AbortController with 30-60s timeout

3. **No Request Deduplication**
   - Multiple components may request same data simultaneously
   - **Currently:** React Query helps, but could be more explicit
   - **Recommendation:** Implement request memoization

4. **No Offline Detection**
   - No offline indicator or queue for requests
   - **Recommendation:** Add offline mode for read-only operations

---

## 7. CRITICAL API ENDPOINTS (By Frequency)

**Most Frequently Called:**
1. `/auth/me` - User profile verification
2. `/auth/refresh` - Token refresh (every 10 minutes)
3. `/catalog` - Search catalog
4. `/circulation/checkouts` - Get user's items
5. `/circulation/holds` - Get user's holds
6. `/events` - Get upcoming events
7. `/users/profile` - User preferences

**Potentially Problematic Endpoints:**
1. `/catalog/covers/populate` - Long-running operation
2. `/auth/forgot-password` - Rate limited
3. `/circulation/renewal/*` - May trigger multiple calls
4. `/users/export` - Large data transfer

---

## 8. RECOMMENDATIONS (Priority Order)

### P0 - Critical
1. ✅ Migrate `privacy-api.ts` to use `fetchApi()` helper
2. ✅ Remove duplicate fetch implementations from training components
3. ✅ Add request timeout handling (AbortController)
4. ✅ Document CORS requirements for deployment

### P1 - High Priority
5. ✅ Add global error boundary for unhandled API errors
6. ✅ Implement offline detection and offline queue
7. ✅ Add request deduplication/memoization
8. ✅ Create per-endpoint retry configuration

### P2 - Medium Priority
9. ✅ Add activity tracking for more accurate session timeout
10. ✅ Implement request logging for debugging
11. ✅ Add API performance metrics
12. ✅ Create API health check endpoint

---

## FILE SUMMARY

| File Path | Purpose | Type | Lines |
|-----------|---------|------|-------|
| `/opt/lsc/frontend/src/lib/api-client.ts` | **Primary API client** | Core | 180 |
| `/opt/lsc/frontend/src/services/types.ts` | API base URL config | Config | 7 |
| `/opt/lsc/frontend/src/services/api.ts` | Service re-exports | Aggregation | 136 |
| `/opt/lsc/frontend/src/services/*-api.ts` | Domain-specific APIs | Services | 38 files |
| `/opt/lsc/frontend/src/contexts/AuthContext.tsx` | Auth & token mgmt | Context | 200+ |
| `/opt/lsc/frontend/src/utils/tokenStore.ts` | Token storage | Utility | 33 |
| `/opt/lsc/frontend/src/utils/logger.ts` | Logging utility | Utility | 55 |
| `/opt/lsc/frontend/vite.config.ts` | Dev server config | Config | 50 |
| `/opt/lsc/frontend/src/App.tsx` | React Query setup | App | 36 |

---

## CONCLUSION

The LSC frontend has a **well-designed API integration layer** with:
- Centralized fetch client (`lib/api-client.ts`)
- Comprehensive error handling
- Proper token management (in-memory + httpOnly cookies)
- React Query caching
- Domain-specific service modules

**Main improvements needed:**
1. Eliminate duplicate fetch code in components
2. Add request timeout handling
3. Implement offline support
4. Add global error boundaries

**Deployment checklist:**
- [ ] Configure backend CORS headers properly
- [ ] Set `VITE_API_BASE` environment variable (if not using relative paths)
- [ ] Verify token refresh endpoint works correctly
- [ ] Test httpOnly cookie transmission
- [ ] Set up error logging/monitoring
- [ ] Configure request timeout (30-60 seconds)
