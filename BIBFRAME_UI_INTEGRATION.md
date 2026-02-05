# BIBFRAME UI Integration Guide

## Overview

This document outlines the implementation to hook BIBFRAME data into the public-facing LSC Library UI. The seeded BIBFRAME works will become visible to users once these changes are deployed.

## Current Status

- ✅ BIBFRAME data seeded: 10 works with instances
- ✅ Backend API endpoints created: `/api/v1/bibframe-catalog/*`
- ⏳ Frontend integration needed (this document)

## Backend API Endpoints Created

### New BIBFRAME Catalog Endpoints

All endpoints are at `/api/v1/bibframe-catalog/`

**1. Search BIBFRAME Works**
```
GET /api/v1/bibframe-catalog/search
Query Parameters:
  - q: Full-text search query (searches title, summary, genre)
  - title: Filter by title
  - genre: Filter by genre form
  - language: Filter by language code
  - publication_year: Filter by exact year
  - year_min/year_max: Publication year range
  - sort_by: relevance|title|author|year (default: relevance)
  - sort_direction: asc|desc (default: desc)
  - page: Page number (default: 1)
  - per_page: Items per page (default: 20, max: 100)

Response:
{
  "items": [
    {
      "id": 1,
      "title": "Work Title",
      "subtitle": "Optional subtitle",
      "summary": "Work summary",
      "genre_form": "Science Fiction; LGBTQ+",
      "language": "en",
      "origin_date": "2024",
      "dewey_classification": "813.6",
      "instance_count": 1,
      "item_count": 0
    }
  ],
  "total": 10,
  "page": 1,
  "per_page": 20,
  "pages": 1
}
```

**2. Get Single BIBFRAME Work**
```
GET /api/v1/bibframe-catalog/{work_id}

Response:
{
  "id": 1,
  "title": "The Ministry of Time",
  "subtitle": "Subtitle",
  "summary": "Full summary",
  "genre_form": "Science Fiction",
  "language": "en",
  "origin_date": "2024",
  "dewey_classification": "813.6",
  "lc_classification": "PS3...",
  "series_title": null,
  "series_number": null,
  "instances": [
    {
      "id": 1,
      "title": "Instance title",
      "instance_type": "print",
      "carrier_type": "volume",
      "media_type": "unmediated",
      "publisher": "LSC Library",
      "publication_date": "2024",
      "isbn_13": null,
      "isbn_10": null,
      "items": []
    }
  ]
}
```

**3. List All BIBFRAME Works**
```
GET /api/v1/bibframe-catalog/

Query Parameters:
  - page: Page number (default: 1)
  - per_page: Items per page (default: 20)

Response: Same format as search endpoint
```

## Frontend Changes Required

### 1. Update Catalog API Service

File: `/opt/lsc/frontend/src/services/catalog-api.ts`

Add new functions to query BIBFRAME endpoints:

```typescript
// Add this to the catalog-api.ts file

export interface BibframeWorkItem {
  id: number
  title: string
  subtitle: string | null
  summary: string | null
  genre_form: string | null
  language: string | null
  origin_date: string | null
  dewey_classification: string | null
  instance_count: number
  item_count: number
}

export interface BibframeSearchResult {
  items: BibframeWorkItem[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface BibframeWorkDetail {
  id: number
  title: string
  subtitle: string | null
  summary: string | null
  genre_form: string | null
  language: string | null
  origin_date: string | null
  dewey_classification: string | null
  lc_classification: string | null
  series_title: string | null
  series_number: string | null
  instances: Array<{
    id: number
    title: string
    instance_type: string
    carrier_type: string
    media_type: string
    publisher: string | null
    publication_date: string | null
    isbn_13: string | null
    isbn_10: string | null
    items: Array<{
      id: number
      barcode: string | null
      location: string | null
      call_number: string | null
      status: string
    }>
  }>
}

// Function to search BIBFRAME works
export async function searchBibframeWorks(
  q?: string,
  options?: {
    title?: string
    genre?: string
    language?: string
    publication_year?: number
    year_min?: number
    year_max?: number
    sort_by?: string
    sort_direction?: string
    page?: number
    per_page?: number
  }
): Promise<BibframeSearchResult> {
  const params = new URLSearchParams()
  if (q) params.append('q', q)
  if (options?.title) params.append('title', options.title)
  if (options?.genre) params.append('genre', options.genre)
  if (options?.language) params.append('language', options.language)
  if (options?.publication_year) params.append('publication_year', String(options.publication_year))
  if (options?.year_min) params.append('year_min', String(options.year_min))
  if (options?.year_max) params.append('year_max', String(options.year_max))
  if (options?.sort_by) params.append('sort_by', options.sort_by)
  if (options?.sort_direction) params.append('sort_direction', options.sort_direction)
  if (options?.page) params.append('page', String(options.page))
  if (options?.per_page) params.append('per_page', String(options.per_page))

  const response = await fetchApi(`/bibframe-catalog/search?${params.toString()}`)
  if (isApiError(response)) throw new Error(`Failed to search BIBFRAME: ${response.message}`)
  return response as BibframeSearchResult
}

// Function to get a single BIBFRAME work with all instances
export async function getBibframeWork(workId: number): Promise<BibframeWorkDetail> {
  const response = await fetchApi(`/bibframe-catalog/${workId}`)
  if (isApiError(response)) throw new Error(`Failed to get BIBFRAME work: ${response.message}`)
  return response as BibframeWorkDetail
}

// Function to convert BIBFRAME work to CatalogItem format for UI compatibility
export function bibframeWorkToCatalogItem(work: BibframeWorkItem): CatalogItem {
  // Map BIBFRAME genres to item_type
  const itemType = mapGenreToItemType(work.genre_form)

  return {
    id: work.id,
    title: work.title,
    author: null, // BIBFRAME uses separate contributors table
    item_type: itemType as ItemType,
    status: 'available',
    isbn: null,
    publisher: null,
    publication_year: work.origin_date ? parseInt(work.origin_date) : null,
    description: work.summary,
    subjects: work.genre_form,
    cover_url: null,
    page_count: null,
    location: null,
    barcode: null,
    created_at: new Date().toISOString(),
    director: null,
    actors: null,
    runtime_minutes: null,
    media_format: null,
    content_rating: null,
    disc_count: null,
    studio: null,
    artist: null,
    track_count: null,
    music_genre: null,
    platform: null,
    player_count: null,
    game_genre: null,
    brand: null,
    model_number: null,
    dimensions: null,
    material: null,
    kit_contents: null,
  }
}

function mapGenreToItemType(genre: string | null): string {
  if (!genre) return 'book'
  const lower = genre.toLowerCase()
  if (lower.includes('fiction') || lower.includes('novel')) return 'book'
  if (lower.includes('audio')) return 'audiobook'
  if (lower.includes('film') || lower.includes('video')) return 'dvd'
  if (lower.includes('music') || lower.includes('cd')) return 'cd'
  if (lower.includes('game')) return 'game'
  return 'book'
}
```

### 2. Update CatalogPage Component

File: `/opt/lsc/frontend/src/pages/CatalogPage.tsx`

Modify the component to use BIBFRAME data. The key change is to call `searchBibframeWorks` instead of `searchCatalog`:

```typescript
// Replace the search function call in CatalogPage.tsx
// Old:
// const { data, isLoading, error } = useQuery(...)
//   searchCatalog(...)

// New:
// const { data, isLoading, error } = useQuery(..., () =>
//   searchBibframeWorks(searchQuery, {
//     title: filters.title || undefined,
//     genre: filters.format || undefined,
//     year_min: filters.yearMin || undefined,
//     year_max: filters.yearMax || undefined,
//     sort_by: sortBy,
//     sort_direction: sortDirection,
//     page: currentPage,
//     per_page: itemsPerPage
//   })
// )

// Then convert results using:
// const items = data?.items.map(work => bibframeWorkToCatalogItem(work)) || []
```

### 3. Update CatalogItemPage Component

File: `/opt/lsc/frontend/src/pages/CatalogItemPage.tsx`

Modify to load BIBFRAME work details instead of catalog items:

```typescript
// In CatalogItemPage.tsx, replace getCatalogItem with:
// const { data: work } = useQuery(
//   ['bibframe-work', workId],
//   () => getBibframeWork(workId),
//   { enabled: !!workId }
// )

// The work object contains:
// - title, subtitle, summary
// - genre_form, language, origin_date
// - instances[] array with publisher, publication_date, ISBN
// - items[] array (holdings/copies available)
```

## Implementation Steps

1. **Add BIBFRAME functions to catalog-api.ts**
   - Copy the interfaces and functions above
   - Update imports if needed

2. **Update CatalogPage.tsx**
   - Replace `searchCatalog` call with `searchBibframeWorks`
   - Update the data transformation to convert BibframeWorkItem → CatalogItem

3. **Update CatalogItemPage.tsx**
   - Replace `getCatalogItem` call with `getBibframeWork`
   - Extract work details for display

4. **Test & Verify**
   - Search should show the 10 seeded books
   - Clicking on a book should show BIBFRAME work details

## Migration Path (Full)

For a complete migration (not just UI display):

1. Update search/list endpoints to query BIBFRAME by default
2. Keep legacy catalog_items table as fallback
3. Update holds/checkouts logic to use BIBFRAME items
4. Migrate authority linking (contributors, subjects) relationships
5. Update circulation system to work with BIBFRAME items

This phased approach allows gradual migration without breaking existing functionality.

## Notes

- BIBFRAME is FRBR-compliant: Works → Instances → Items
  - **Work**: The intellectual content (e.g., "The Ministry of Time")
  - **Instance**: A specific manifestation (e.g., Print edition 2024)
  - **Item**: Physical copy available at library (barcode, location)

- Current seeded data has 10 works, 10 instances, 0 items
- Item/copy-level holdings need to be seeded separately if desired

- The author/contributor mapping requires joining with `bibframe_work_contributors` table
- The subject mapping requires joining with `bibframe_work_subjects` table

## Troubleshooting

If the backend is having import errors:
```
ImportError: cannot import name 'require_role' from 'app.core.authorization'
```

This is a pre-existing issue in `branches.py`. Fix it by checking the `authorization.py` file exports.

---

**Created**: 2026-02-04
**BIBFRAME Implementation Status**: Backend ✅ | Frontend ⏳
