# LSC Library - Frontend Architecture

## Component Structure

```
frontend/src/
├── main.tsx                    # Vite entry point
├── App.tsx                     # Root component
├── pages/                      # Route pages (50+ components)
│   ├── HomePage.tsx
│   ├── CatalogPage.tsx        # Book search & discovery
│   ├── CheckoutPage.tsx       # My checkouts & holds
│   ├── AccountPage.tsx        # User profile
│   ├── StaffPage.tsx          # Staff dashboard
│   └── ...more pages
├── components/                 # Reusable components
│   ├── Layout.tsx             # App header/footer
│   ├── Navbar.tsx
│   ├── SearchBox.tsx
│   ├── ItemCard.tsx
│   └── ...more components
├── services/                   # API client
│   └── api.ts                 # Centralized API calls
├── contexts/                   # Global state
│   ├── AuthContext.tsx        # User authentication
│   ├── PreferencesContext.tsx
│   └── FeaturesContext.tsx    # Feature flags
├── hooks/                      # Custom React hooks
│   ├── useAuth.ts
│   ├── useLocalStorage.ts
│   └── ...more hooks
├── features/                   # Feature modules
│   ├── accessibility/
│   └── ...more features
├── utils/                      # Utility functions
└── styles/                     # Global styles (Tailwind)

tests/
└── __tests__/                  # Test files
    ├── api.test.ts            # API client tests
    ├── components/            # Component tests
    └── setup.ts               # Test configuration
```

---

## State Management

### Authentication (AuthContext)
- Stores access token and refresh token
- Auto-refresh before expiry
- Logout and token clearing
- User role/permissions

### Preferences (PreferencesContext)
- Theme (light/dark)
- Language
- Display preferences

### API Data
- React Query for caching
- Automatic refetching
- Request deduplication
- Pagination handling

---

## API Client Pattern

```typescript
// services/api.ts - Single source of truth
export const api = {
  auth: {
    login: async (email, password) => { ... },
    refresh: async (token) => { ... },
    logout: async () => { ... },
  },
  catalog: {
    search: async (query) => { ... },
    getItem: async (id) => { ... },
  },
  circulation: {
    checkout: async (itemId) => { ... },
    getMyCheckouts: async () => { ... },
  },
  // ...more
}
```

---

## Component Best Practices

### Component Organization
- One component per file
- Co-locate styles with components
- Keep components small and focused
- Extract reusable logic to custom hooks

### State Management Guidelines
- Use local state for UI-only state
- Use Context for global app state
- Use React Query for server state
- Avoid prop drilling (use Context instead)

### Performance Optimization
- Lazy load routes with React.lazy()
- Memoize expensive computations with useMemo()
- Memoize callbacks with useCallback()
- Use React.memo() for expensive components

### Accessibility
- Use semantic HTML elements
- Provide alt text for images
- Ensure keyboard navigation works
- Test with screen readers
- Maintain WCAG 2.1 AA compliance

---

## Build and Deployment

### Development Build
```bash
npm run dev
# Runs on http://localhost:5173
# Hot module replacement enabled
```

### Production Build
```bash
npm run build
# Creates optimized build in /dist
# Minified, tree-shaken, code-split
```

### Build Optimization
- Code splitting by route
- Tree shaking unused code
- Minification and compression
- Asset optimization (images, fonts)

---

**Last Updated:** January 28, 2026
**See Also:**
- [Backend Architecture](./backend.md)
- [Development Setup](/docs/development/setup.md)
