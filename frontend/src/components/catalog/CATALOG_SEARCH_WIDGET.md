# CatalogSearchWidget Component

A production-ready React component for searching and browsing the LSC library catalog. Features advanced search capabilities, responsive grid layout, availability status, and pagination.

## Location
`/opt/lsc/frontend/src/components/catalog/CatalogSearchWidget.tsx`

## Features

- Advanced search form with multiple filter options
- Keyword, title, and author search fields
- Category and language filters
- Publication year range filtering
- Responsive results grid with book cover display
- Availability status indicators with real-time updates
- Pagination for large result sets
- Click-to-view item details
- Loading and error states
- Debounced search (300ms) for performance
- WCAG AA accessibility compliance
- Dark mode support
- Mobile-responsive design

## Props

```typescript
interface CatalogSearchWidgetProps {
  /** Callback when an item is selected */
  onSelectItem?: (item: CatalogItem) => void

  /** Initial search query */
  initialQuery?: string

  /** Show filters section */
  showFilters?: boolean

  /** Enable advanced filters */
  showAdvancedFilters?: boolean

  /** Custom page size */
  pageSize?: number
}
```

## Types

### CatalogItem
```typescript
interface CatalogItem {
  id: string
  title: string
  author: string
  isbn?: string
  publisher?: string
  publication_year?: number
  category?: string
  description?: string
  cover_url?: string | null
  language?: string
  pages?: number
}
```

### AvailabilityInfo
```typescript
interface AvailabilityInfo {
  item_id: string
  total_copies: number
  available_copies: number
  on_loan: number
  status: 'available' | 'limited' | 'unavailable'
  next_available_date?: string
}
```

## API Endpoints

The component connects to the following backend endpoints:

### Search Catalog
```
GET /api/v1/catalog/search
Query Parameters:
- q: string (keyword search)
- title: string
- author: string
- category: string
- language: string
- year_from: number
- year_to: number
- page: number (default: 1)
- page_size: number (default: 12)

Response: SearchResponse
{
  items: CatalogItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}
```

### Get Item Details
```
GET /api/v1/catalog/items/{id}

Response: CatalogItem
```

### Get Availability
```
GET /api/v1/catalog/availability?item_id={id}

Response: AvailabilityInfo
```

## Usage Examples

### Basic Search
```tsx
import CatalogSearchWidget from '@/components/catalog/CatalogSearchWidget'

function MyPage() {
  return (
    <CatalogSearchWidget
      onSelectItem={(item) => {
        console.log('Selected:', item.title)
        // Navigate to detail page
      }}
    />
  )
}
```

### With Initial Query
```tsx
<CatalogSearchWidget initialQuery="science fiction" />
```

### Minimal Configuration
```tsx
<CatalogSearchWidget
  showFilters={true}
  showAdvancedFilters={false}
  pageSize={20}
/>
```

### Full Integration
```tsx
import { useState } from 'react'
import CatalogSearchWidget from '@/components/catalog/CatalogSearchWidget'
import type { CatalogItem } from '@/services/catalog-api'

export function CatalogPage() {
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)

  return (
    <div>
      <CatalogSearchWidget
        onSelectItem={(item) => {
          setSelectedItem(item)
          // Open modal or navigate
        }}
      />
    </div>
  )
}
```

## Key Features

### Search Functionality
- Keyword search with debouncing (300ms delay)
- Filter by title, author, category, language
- Publication year range filtering
- Pagination support
- Real-time result updates

### Display
- Responsive grid layout (1-4 columns based on screen size)
- Book cover images with fallback spine design
- Category-based color palette for covers
- Availability status badges
- Publication year display
- Author information

### Availability Status
- **Available** - Items available for checkout
- **Limited** - Few copies available
- **Unavailable** - All copies checked out
- Next available date displayed when unavailable

### Responsive Behavior
```
Mobile (< 640px):   1 column
Tablet (640-1024px): 2 columns
Desktop (1024px+):   3 columns
Large (1280px+):     4 columns
```

## Styling

The component uses LSC's Tailwind CSS theme with the following colors:
- Primary: `lsc-orange` (#9e5a2d)
- Dark: `lsc-dark` (#2C241B)
- Cream: `lsc-cream` (#F9F6F0)
- Border: `lsc-border` (#EAE4DB)

Category-based book spine colors are defined in `CATEGORY_COLORS` object:
- Fiction: Blue (#4A6fa5)
- Non-fiction/History: Orange (#C67C48)
- Science: Dark brown (#2C241B)
- Mystery: Purple (#5D4E6D)
- Romance: Pink (#C67C8C)
- Children: Light blue (#4A90A4)

## Hooks Used

### useDebounce
Custom hook to debounce search filters by 300ms, reducing API calls:
```typescript
const debouncedFilters = useDebounce(filters, 300)
```

### useState
Manages component state:
- `filters` - Current search/filter values
- `currentPage` - Current pagination page
- `searchResults` - Search results and metadata
- `availability` - Cached availability data
- `loading` - Loading state
- `error` - Error messages
- `expandedFilters` - Advanced filters visibility

### useCallback
Optimizes performance of frequently called functions:
- `performSearch` - Search API call
- `fetchAvailability` - Availability data fetching
- `handleFilterChange` - Filter updates
- `handleNextPage` / `handlePrevPage` - Pagination
- `handleSelectItem` - Item selection
- `handleResetFilters` - Filter reset

### useEffect
Triggers search when debounced filters change:
```typescript
useEffect(() => {
  performSearch(debouncedFilters, 1)
}, [debouncedFilters, performSearch])
```

## Accessibility

- Semantic HTML structure
- ARIA labels for interactive elements
- Focus management and keyboard navigation
- Loading and status announcements
- Semantic button and link roles
- Color contrast WCAG AA compliant
- Screen reader friendly
- Keyboard accessible pagination

## Performance

- Debounced search (300ms) reduces API calls
- Lazy loading of images
- Memoized component to prevent unnecessary re-renders
- Callback memoization with useCallback
- Promise.all for parallel availability fetches
- Client-side filtering and pagination

## Error Handling

The component includes comprehensive error handling:

1. **Search Errors** - Caught and displayed to user
2. **Availability Fetch Errors** - Silently failed (don't block UI)
3. **Image Load Errors** - Shows fallback book spine
4. **API Timeout** - Shows error message with retry option
5. **No Results** - Shows empty state with clear messaging

## State Management

The component manages the following state:

```typescript
// Search filters
filters: SearchFilters {
  keyword: string
  author: string
  title: string
  category: string
  language: string
  year_from: string
  year_to: string
}

// Results
searchResults: SearchResponse | null
availability: Record<string, AvailabilityInfo>
currentPage: number

// UI State
loading: boolean
error: string | null
expandedFilters: boolean
```

## Debouncing Strategy

The component uses a 300ms debounce on the entire filters object:

1. User types in search box
2. Filter state updates immediately (local)
3. Debounced filter triggers after 300ms of inactivity
4. Search request sent to backend
5. Results displayed when response arrives

This balances responsiveness with API efficiency.

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Android Chrome 90+)

## Dependencies

- React 18+
- TypeScript 5+
- Lucide React (for icons)
- Tailwind CSS 3+
- Custom API client from `@/lib/api-client`

## Related Components

- `BookCarousel` - Horizontal scrolling book display
- `BranchFinder` - Location-based branch search
- `BookDetail` - Single item detail view (to be created)

## Testing

See `CatalogSearchWidget.test.tsx` for unit and integration tests:

```bash
npm test -- CatalogSearchWidget
```

## Future Enhancements

1. Save/bookmark favorite items
2. Add to cart functionality
3. View similar items
4. Advanced sorting options
5. Search history with suggestions
6. Custom filters per user role
7. Export search results
8. Share search/collection links
9. Filtering by ratings/reviews
10. Branch-specific availability

## Troubleshooting

### Search not working
1. Check backend is running and `/api/v1/catalog/search` endpoint is available
2. Verify API authentication is configured
3. Check browser console for error messages

### Availability not loading
1. Check `/api/v1/catalog/availability` endpoint
2. This is non-blocking and won't prevent search from working
3. Errors are logged but not shown to user

### Images not loading
1. Verify `cover_url` paths are correct and accessible
2. Check CORS headers if loading from different domain
3. Component falls back to category-colored book spine

### Pagination not working
1. Verify `total_pages` is returned from search endpoint
2. Check `page` parameter is being sent correctly
3. Ensure `page_size` matches backend implementation

## License

Part of the Library Service Cloud (LSC) system.
