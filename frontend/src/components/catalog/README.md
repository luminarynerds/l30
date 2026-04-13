# Catalog Components

This directory contains the L/30 Library Catalog UI components.

## Components

### CatalogSearchWidget

A production-ready React component for searching and browsing the library catalog.

**File:** `CatalogSearchWidget.tsx` (688 lines)

**Features:**
- Advanced search with keyword, title, author filtering
- Category and language filters
- Publication year range filtering
- Responsive results grid with book covers
- Availability status indicators
- Pagination support
- Debounced search (300ms)
- WCAG AA accessibility
- Dark mode support
- Mobile-responsive design

**Props:**
```typescript
interface CatalogSearchWidgetProps {
  onSelectItem?: (item: CatalogItem) => void
  initialQuery?: string
  showFilters?: boolean
  showAdvancedFilters?: boolean
  pageSize?: number
}
```

**Example:**
```tsx
import CatalogSearchWidget from '@/components/catalog/CatalogSearchWidget'

function App() {
  return (
    <CatalogSearchWidget
      onSelectItem={(item) => {
        window.location.href = `/catalog/${item.id}`
      }}
    />
  )
}
```

## Backend API Endpoints

The components connect to these endpoints:

- `GET ${API_BASE}/catalog/search` - Search catalog items with filters and pagination
- `GET ${API_BASE}/catalog/items/{id}` - Get single item details
- `GET ${API_BASE}/catalog/availability` - Get item availability status

## Files

- **CatalogSearchWidget.tsx** (688 lines)
  - Main component with search, filtering, pagination, and availability
  - Complete TypeScript types
  - Comprehensive error handling
  - Accessibility features
  - Performance optimizations

- **CatalogSearchWidget.example.tsx** (260 lines)
  - Basic usage examples
  - Integration patterns
  - Modal implementations
  - Different configuration options

- **CatalogSearchWidget.integration.tsx** (400+ lines)
  - Real-world integration examples
  - Page-level implementations
  - Modal and detail view patterns
  - Dashboard widget example
  - Related items recommendations

- **CATALOG_SEARCH_WIDGET.md** (389 lines)
  - Comprehensive documentation
  - API endpoint specifications
  - TypeScript interface definitions
  - Usage examples and patterns
  - Styling information
  - Accessibility details
  - Performance notes
  - Troubleshooting guide

## Related Services

**File:** `/opt/l30/frontend/src/services/catalog-api.ts`

The existing catalog API service provides:
- `searchCatalog()` - Search with filters
- `getCatalogItem()` - Get item details
- Batch availability fetching
- Related items suggestions
- Trending and new arrivals

## Styling

The component uses L30's Tailwind theme:
- Primary color: `lsc-orange` (#9e5a2d)
- Dark color: `lsc-dark` (#2C241B)
- Cream background: `lsc-cream` (#F9F6F0)
- Border color: `lsc-border` (#EAE4DB)

Category-specific book spine colors for items without cover images.

## Performance

- Debounced search (300ms) reduces API calls
- Lazy loading of images
- Component memoization
- Callback memoization
- Parallel availability fetches
- Efficient state management

## Accessibility

- Semantic HTML
- ARIA labels and roles
- Keyboard navigation
- Focus management
- Screen reader friendly
- WCAG AA compliant contrast
- Status announcements

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Android Chrome 90+)

## Dependencies

- React 18+
- TypeScript 5+
- Lucide React
- Tailwind CSS 3+
- Custom API client

## Usage Quick Start

### Basic Search
```tsx
<CatalogSearchWidget />
```

### With Initial Query
```tsx
<CatalogSearchWidget initialQuery="science fiction" />
```

### With Selection Handler
```tsx
<CatalogSearchWidget
  onSelectItem={(item) => {
    console.log('Selected:', item.title)
    navigate(`/catalog/${item.id}`)
  }}
/>
```

### Minimal Version
```tsx
<CatalogSearchWidget
  showFilters={true}
  showAdvancedFilters={false}
/>
```

### Full Featured
```tsx
<CatalogSearchWidget
  showFilters={true}
  showAdvancedFilters={true}
  pageSize={16}
  onSelectItem={handleSelection}
/>
```

## Error Handling

The component includes comprehensive error handling:
- Search errors displayed to user
- Availability fetch errors handled gracefully
- Image loading fallbacks
- API timeout handling
- No results messaging

## Testing

See `CatalogSearchWidget.test.tsx` for unit tests:

```bash
npm test -- CatalogSearchWidget
```

## Future Enhancements

1. Save/bookmark functionality
2. Add to cart
3. View similar items
4. Advanced sorting
5. Search history
6. Custom filters
7. Export results
8. Share functionality
9. Ratings and reviews
10. Branch-specific availability

## Support

For issues or questions, refer to:
- Component documentation: `CATALOG_SEARCH_WIDGET.md`
- Examples: `CatalogSearchWidget.example.tsx`
- Integration patterns: `CatalogSearchWidget.integration.tsx`
- API service: `@/services/catalog-api.ts`
