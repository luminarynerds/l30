# Circulation Components

## CheckoutModal Component

A production-ready React component for comprehensive circulation staff operations.

### Quick Start

```tsx
import { CheckoutModal } from '@/components/circulation'

// In your component
const [isOpen, setIsOpen] = useState(false)

return (
  <CheckoutModal
    isOpen={isOpen}
    token={authToken}
    onClose={() => setIsOpen(false)}
  />
)
```

### What It Does

1. **Search Patrons** - Find by email or name
2. **Manage Checkouts** - Barcode-based checkout processing
3. **View History** - Show last 5 borrowed items
4. **Track Fines** - Display outstanding fines with breakdown
5. **Place Holds** - Quick hold placement on items

### Backend Endpoints

- `GET ${API_BASE}/patrons/search` - Patron search
- `POST ${API_BASE}/checkouts` - Item checkout
- `GET ${API_BASE}/patrons/{id}/checkouts` - Patron's checkouts
- `GET ${API_BASE}/patrons/{id}/fines` - Patron's fines
- `POST ${API_BASE}/holds` - Place hold

### Key Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| isOpen | boolean | Yes | Controls modal visibility |
| token | string \| null | Yes | Auth token for API calls |
| onClose | function | Yes | Called when modal closes |
| onCheckoutComplete | function | No | Called after successful checkout |

### Features

- Real-time patron search with debounce
- Barcode scanning workflow
- Recent activity tracking
- Fine amount calculations
- Hold placement per item
- Full accessibility (keyboard, focus, ARIA)
- Dark mode support
- Error handling with toast notifications

### File Structure

```
circulation/
├── CheckoutModal.tsx      (668 lines - main component)
├── index.ts              (module exports)
├── README.md             (this file)
├── USAGE.md              (detailed usage guide)
└── IMPLEMENTATION.md     (technical deep dive)
```

### Types

```typescript
interface CheckoutModalProps {
  isOpen: boolean
  token: string | null
  onClose: () => void
  onCheckoutComplete?: () => void
}
```

### Hooks Used

- `useState` - State management (8 state variables)
- `useRef` - DOM references (search, barcode, focus)
- `useEffect` - Lifecycle and focus management
- `useCallback` - Memoized handlers (search, checkout, hold)
- `useMemo` - Computed values (fines total, recent items)

### Dependencies

- `react-hot-toast` - Notifications
- `lucide-react` - Icons
- `@/services/staff-api` - Staff operations
- `@/services/circulation-api` - Circulation operations
- `@/components/training/AccessibleModal` - Modal wrapper

### Performance

- Search debounce: 300ms
- Max search results: 10
- Display last 5 items
- Memoized calculations
- Callback optimization

### Browser Support

- Modern browsers with ES2020+ support
- Requires React 18+
- Full accessibility (WCAG 2.1)

### Styling

- Tailwind CSS
- L30 design tokens
- Dark mode support
- Responsive layout
- Motion-safe animations

---

For detailed usage patterns, see [USAGE.md](./USAGE.md)

For implementation details, see [IMPLEMENTATION.md](./IMPLEMENTATION.md)
