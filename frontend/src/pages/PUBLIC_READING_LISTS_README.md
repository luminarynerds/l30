# Public Reading Lists Browse Page

## Overview

The `PublicReadingListsPage.tsx` component provides a comprehensive interface for patrons to discover and browse public reading lists created by other library users. This page implements advanced search, filtering, sorting, and pagination features with full dark mode and responsive design support.

## Features

### Search & Discovery
- **Full-text search** across list names, descriptions, and creator names
- **Real-time search parameter management** via URL query params
- **Clear search functionality** with single-click clearing

### Filtering & Sorting
- **Multiple sort options:**
  - Newest First (default)
  - Most Shared
  - Most Popular
  - Alphabetical (A-Z)
- **Accessible dropdown UI** with keyboard navigation
- **URL state persistence** for all filters

### Pagination
- **Page-based navigation** with 12 items per page
- **Previous/Next buttons** for sequential browsing
- **Page number buttons** for quick jumping
- **Pagination info display** showing current position and totals

### Content Display
- **List preview cards** showing:
  - List name and creator info
  - Item count
  - Share count with visual badge
  - Creation date
  - Breakdown of shares by platform (Facebook, X, Email)
  - Description preview (line-clamped to 2 lines)

### Special Sections
- **Trending Now** section displayed when no search query
- **Loading skeleton cards** for better perceived performance
- **Empty state messaging** with helpful guidance

### Responsive Design
- **Mobile-first approach** with optimized layouts for all screen sizes
- **Responsive grid:** 1 column (mobile) → 2 columns (tablet) → 3 columns (desktop)
- **Adaptive typography** and spacing
- **Touch-friendly controls** with appropriate sizing

### Accessibility Features
- **Semantic HTML** with proper headings and landmarks
- **ARIA labels** for all interactive elements
- **Keyboard navigation** support
- **Screen reader announcements** for page updates
- **High contrast support** for dark mode
- **Focus indicators** for keyboard navigation

### Dark Mode Support
- **Full dark theme support** using the `dark` class on document root
- **Color scheme detection** from document root
- **Consistent color variables:**
  - `earth-950`, `earth-900`, `earth-800`, etc. for backgrounds
  - `earth-600`, `earth-700` for borders and states
  - `lsc-orange` and `lsc-orange-light` for accents
  - `gray-400`, `gray-500` for text in dark mode
  - Corresponding light mode colors

## Technical Details

### Component Structure
- **Main component:** `PublicReadingListsPage` - Page container with hero section
- **ListCard:** Individual list preview card component
- **EmptyState:** Messaging when no results found
- **ListCardSkeleton:** Loading placeholder

### API Integration
- **Backend endpoint:** `GET /api/v1/reading-lists/public`
- **Query parameters:**
  - `search`: Search term (optional)
  - `sort`: Sort option (newest|most_shared|most_popular|alphabetical)
  - `page`: Page number (1-indexed)
  - `per_page`: Items per page (default: 12)
- **Response structure:**
  ```typescript
  {
    success: boolean
    data: PublicReadingListPreview[]
    pagination: {
      total_count: number
      page: number
      per_page: number
      total_pages: number
      has_next: boolean
      has_previous: boolean
    }
    filters: {
      search: string | null
      sort: string
      creator_id: number | null
    }
  }
  ```

### State Management
- **URL-based state** using `useSearchParams` for persistence
- **React Query** for server state management with 5-minute cache
- **Local state** for UI interaction (search input, dropdown toggle)

### Performance Optimizations
- **Code splitting** via lazy loading
- **Query caching** with React Query
- **N+1 query prevention** in backend (share statistics batched)
- **Responsive image loading** ready for future enhancements

## Usage

### Basic Navigation
1. Click "Public Reading Lists" in the Browse menu
2. Browse trending lists or use search to find specific lists
3. Use sort dropdown to change ordering
4. Navigate through pages using pagination controls

### Search Examples
- Search by list name: "Fantasy Books"
- Search by creator: "Sarah"
- Search by topic: "Science Fiction"

### URL Format
```
/public-reading-lists
/public-reading-lists?search=mystery
/public-reading-lists?sort=most_shared&page=2
/public-reading-lists?search=fantasy&sort=alphabetical&page=1
```

## Backend Enhancements

The backend `reading_lists_public.py` includes critical performance optimizations:

### N+1 Query Prevention
Instead of loading share statistics per list (N+1 problem):
```python
# OLD: 1 main query + N queries for share stats = N+1 queries
for row in rows:
    share_stats = await db.execute(select(ShareStatistics)...)

# NEW: 1 main query + 1 batch query = O(2) queries
list_ids = [row[0].id for row in rows]
share_stats = await db.execute(select(ShareStatistics).where(...in_(list_ids)))
share_stats_dict = {stat.resource_id: stat for stat in share_stats}
```

### Query Parameters
- `search` (optional): Searches list names, descriptions, and creator names
- `sort` (default: newest): newest, most_popular, alphabetical, most_shared
- `creator_id` (optional): Filter by specific creator
- `page` (default: 1): Page number for pagination
- `per_page` (default: 20, range: 5-100): Items per page

### Response Fields
- `id`: List ID
- `name`: List title
- `description`: List description
- `creator`: Creator object with id, name, avatar
- `item_count`: Number of items in the list
- `share_count`: Total number of shares
- `share_stats`: Breakdown by platform (Facebook, Twitter, Email, Total)
- `created_at`: ISO 8601 timestamp
- `updated_at`: ISO 8601 timestamp

## Testing Checklist

- [ ] Navigate to Public Reading Lists page from header
- [ ] Search for lists and verify results update
- [ ] Clear search functionality works
- [ ] Sort dropdown opens/closes correctly
- [ ] Sort changes update results in correct order
- [ ] Pagination controls enable/disable appropriately
- [ ] Previous/Next buttons navigate correctly
- [ ] Page numbers allow jumping to specific pages
- [ ] Trending lists display when no search query
- [ ] Loading skeletons appear during data fetch
- [ ] Empty state shows when no results
- [ ] Dark mode colors display correctly
- [ ] Responsive layouts adjust on different screen sizes
- [ ] Mobile bottom nav functions correctly
- [ ] All ARIA labels present and appropriate
- [ ] Keyboard navigation works through all controls
- [ ] Share stats display correctly for lists with shares

## Navigation Integration

The page is integrated into the main navigation via `Layout.tsx`:

```typescript
const browseItems = [
  { to: '/catalog', label: t('navigation.catalog'), icon: BookOpen },
  { to: '/public-reading-lists', label: 'Public Reading Lists', icon: Heart }, // ← Here
  // ... other items
]
```

- **Route:** `/public-reading-lists`
- **Path:** `/frontend/src/pages/PublicReadingListsPage.tsx`
- **Icon:** Heart (lucide-react)
- **Label:** "Public Reading Lists"
- **Navigation type:** Browse dropdown menu

## Future Enhancements

1. **Creator filter dropdown** using `/reading-lists/public/search/creators`
2. **Individual list detail view** using `/reading-lists/public/{list_id}/preview`
3. **Share button integration** for social sharing
4. **List rating/reviews** section
5. **Tags/categories** filter
6. **Recently added lists** widget
7. **Subscribe to creator** functionality
8. **Export list as PDF/CSV**

## Related Files

- **Frontend component:** `/opt/lsc/frontend/src/pages/PublicReadingListsPage.tsx`
- **Backend API:** `/opt/lsc/backend/app/api/v1/reading_lists_public.py`
- **Navigation layout:** `/opt/lsc/frontend/src/components/Layout.tsx`
- **Route configuration:** `/opt/lsc/frontend/src/components/AppRoutes.tsx`
- **Models:**
  - `/opt/lsc/backend/app/models/reading_list.py`
  - `/opt/lsc/backend/app/models/social_sharing.py`

## API Documentation

See `/opt/lsc/backend/app/api/v1/reading_lists_public.py` for:
- `/api/v1/reading-lists/public` - Browse and search public lists
- `/api/v1/reading-lists/public/search/creators` - Find creators with public lists
- `/api/v1/reading-lists/public/{list_id}/preview` - Get detailed list preview
- `/api/v1/reading-lists/public/stats/trending` - Get trending lists
