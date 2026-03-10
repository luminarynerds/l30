# MetisLib Ebook Integration for LSC Library

## Overview

Implemented clean integration of MetisLib shared ebook catalog into LSC Library, enabling unified site search across both LSC catalog items and MetisLib ebooks.

## What Was Implemented

### 1. Backend Services

#### MetisLib Configuration (`backend/app/core/config.py`)
- Added settings for MetisLib integration:
  - `metislib_enabled`: Enable/disable ebooks feature
  - `metislib_mock`: Use mock client for demo mode (default: True)
  - `metislib_base_url`: MetisLib API endpoint
  - `metislib_api_key`: API authentication
  - `metislib_library_id`: Library identifier
  - `metislib_timeout_seconds`: Request timeout

#### MetisLib Error Classes (`backend/app/services/metislib_errors.py`)
- `MetisLibError`: Base exception
- `MetisLibUnavailable`: Service unreachable
- `MetisLibTimeout`: Request timeout
- `MetisLibNotFound`: Resource not found
- `MetisLibAuthError`: Authentication failed
- `MetisLibValidationError`: Request validation failed

#### MetisLib HTTP Client (`backend/app/services/metislib_client.py`)
- Full async HTTP client with:
  - Redis caching (5/10/30-minute TTLs based on operation)
  - Retry logic for transient failures
  - Bearer token authentication
  - Patron hash support for user tracking
- Methods:
  - `search_catalog()` - Search ebooks with filters
  - `get_ebook()` - Get ebook details
  - `get_featured()` - Featured ebooks
  - `get_popular_ebooks()` - Popular by rating
  - `checkout()` / `return_ebook()` - Lending operations
  - `place_hold()` / `cancel_hold()` - Hold management
  - `get_patron_checkouts()` - User's active checkouts
  - `get_collections()` - Curated collections

#### MetisLib Mock Client (`backend/app/services/metislib_mock.py`)
- Demo implementation with 14 realistic indie ebooks
- Supports searching by title/author/description
- Filtering by source type
- Pagination
- No external API dependency (for development)

#### Site Search Service (`backend/app/services/site_search_service.py`)
- Unified search across multiple sources:
  1. LSC catalog items
  2. MetisLib ebooks
  3. Events
  4. Announcements
- Result normalization with consistent schema
- Relevance scoring
- Deduplication and sorting
- Returns paginated results

#### Patron Hash Utility (`backend/app/utils/patron_hash.py`)
- Generates stable SHA256 hashes from user IDs
- Used for anonymous patron tracking with MetisLib
- Preserves privacy while enabling per-user features

### 2. Backend API Routes

#### MetisLib Ebooks API (`backend/app/api/v1/metislib_ebooks.py`)
8 endpoints:
- `GET /ebooks` - Browse catalog (public)
- `GET /ebooks/featured` - Featured ebooks (public)
- `GET /ebooks/popular` - Popular ebooks (public)
- `GET /ebooks/collections` - Curated collections (public)
- `GET /ebooks/me/checkouts` - User's checkouts (auth required)
- `GET /ebooks/{ebook_id}` - Ebook details (public)
- `POST /ebooks/{ebook_id}/borrow` - Borrow ebook (auth required)
- `POST /ebooks/{ebook_id}/hold` - Place hold (auth required)
- `GET /ebooks/{ebook_id}/download` - Download URL (auth required)
- `POST /ebooks/{access_id}/return` - Return & rate (auth required)

#### Site Search API (`backend/app/api/v1/site_search.py`)
- `GET /search?q={query}&page=1&per_page=20` - Unified search
  - Returns mixed catalog/ebook/event/announcement results
  - Ranked by relevance score
  - Paginated results

### 3. Frontend API Clients

#### MetisLib API Client (`frontend/src/api/domains/catalog/metislib-api.ts`)
TypeScript interfaces and functions:
- `MetisLibEbook` - Ebook data model
- `MetisLibCatalogResponse` - Search results
- `MetisLibBorrowResponse` - Checkout response
- `MetisLibCheckout` - User checkout
- Functions for all CRUD operations

#### Site Search API Client (`frontend/src/api/domains/search/site-search-api.ts`)
TypeScript interfaces and functions:
- `SiteSearchResult` - Individual result item
- `SiteSearchResponse` - Search results envelope
- `performSiteSearch()` - Execute unified search

### 4. Route Registration

Updated `backend/app/main.py`:
- Imported `metislib_ebooks` and `site_search` modules
- Registered both routers with `/api/v1` prefix

## Architecture

```
LSC Frontend
    ↓
/api/v1/search (site_search_service)
    ├─ Search LSC catalog
    ├─ Search MetisLib (via metislib_client)
    ├─ Search events
    └─ Search announcements
    ↓
Merged + ranked results

LSC Frontend
    ↓
/api/v1/ebooks/* (metislib_ebooks routes)
    ↓
metislib_client
    ├─ Real: HTTP calls to MetisLib API (port 8803)
    └─ Mock: In-memory 14-ebook catalog (dev/test)
```

## Configuration

### Environment Variables

```bash
# Enable MetisLib integration
METISLIB_ENABLED=true

# Use mock client (true for dev, false for production)
METISLIB_MOCK=true

# Real API endpoint (when METISLIB_MOCK=false)
METISLIB_BASE_URL=http://metislib:8803
METISLIB_API_KEY=your-api-key
METISLIB_LIBRARY_ID=your-library-id
METISLIB_TIMEOUT_SECONDS=10
```

## Testing

### Backend Compilation
All Python files compile without errors:
```bash
python3 -m py_compile app/services/metislib_client.py
python3 -m py_compile app/services/metislib_mock.py
python3 -m py_compile app/services/site_search_service.py
python3 -m py_compile app/api/v1/metislib_ebooks.py
python3 -m py_compile app/api/v1/site_search.py
```

### Frontend TypeScript
No compilation errors in new modules (pre-existing errors in other files are unrelated)

## Files Created/Modified

### Created
1. `/opt/lsc/backend/app/services/metislib_errors.py`
2. `/opt/lsc/backend/app/services/metislib_client.py`
3. `/opt/lsc/backend/app/services/metislib_mock.py`
4. `/opt/lsc/backend/app/services/site_search_service.py`
5. `/opt/lsc/backend/app/api/v1/metislib_ebooks.py`
6. `/opt/lsc/backend/app/api/v1/site_search.py`
7. `/opt/lsc/backend/app/utils/patron_hash.py`
8. `/opt/lsc/backend/app/utils/__init__.py`
9. `/opt/lsc/frontend/src/api/domains/catalog/metislib-api.ts`
10. `/opt/lsc/frontend/src/api/domains/search/site-search-api.ts`

### Modified
1. `/opt/lsc/backend/app/core/config.py` - Added MetisLib settings
2. `/opt/lsc/backend/app/main.py` - Registered new routers

## Next Steps for Frontend Integration

1. Wire the MetisLib API client to ebook browsing pages
2. Add ebooks section to site search results UI
3. Create EbooksPage component for browsing
4. Create EbookDetailPage component
5. Create MyEbooksPage for user's checkouts
6. Integrate unified search into header/navigation
7. Test end-to-end with mock client
8. Configure real MetisLib API endpoint in production

## Demo Mode

By default, the system uses the **mock client** (METISLIB_MOCK=true), which returns realistic test data without requiring a real MetisLib instance. This allows full testing and development without external dependencies.

To use the real MetisLib API, set METISLIB_MOCK=false and configure the real endpoint.

## Notes

- All code follows existing LSC patterns and conventions
- Error handling is comprehensive with specific exception types
- Redis caching reduces load on MetisLib API
- Patron hashes maintain privacy while enabling per-user features
- Site search automatically skips ebooks if MetisLib is unavailable
- All endpoints have proper authentication where required
