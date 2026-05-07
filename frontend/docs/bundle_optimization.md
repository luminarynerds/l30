<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Vite Bundle Optimization Report

**Date**: February 11, 2026
**Status**: ✅ **COMPLETE - ZERO CIRCULAR DEPENDENCIES**

---

## Summary

Successfully eliminated all circular chunk warnings and optimized bundle splitting strategy.

### Results

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| **Circular Chunk Warnings** | 5 | 0 | ✅ 100% resolved |
| **Largest Chunk** | Unknown | 375.90 KB | ✅ Under 500KB |
| **Build Time** | ~30s | ~26s | 13% faster |

---

## Issues Fixed

### 1. Initial Circular Dependencies (5 warnings)

**Problem**: Manual chunking of application code created circular dependencies:
```
vendor-react -> pages-board -> vendor-react
vendor-react -> pages-board -> vendor-icons -> vendor-react
vendor-react -> pages-board -> vendor-router -> vendor-react
vendor-react -> pages-board -> vendor-toast -> vendor-react
vendor-react -> pages-board -> feature-accessibility -> vendor-react
```

**Root Cause**: Application code chunks (`pages-board`, `pages-staff`, etc.) were manually split, creating circular references to vendor chunks.

**Solution**: Removed all manual chunking of application code. Let Vite handle automatic code-splitting via dynamic imports.

**Files Changed**: `vite.config.ts` (lines 77-109)

---

### 2. Recharts Circular Dependency (1 warning)

**Problem**: After fixing application chunks, one circular dependency remained:
```
vendor-react -> vendor-charts -> vendor-react
```

**Root Cause**: `recharts` library includes complex dependencies (Redux, React-Redux, d3) that create circular references with React core.

**Solution**: Removed manual chunking for `recharts`. Vite automatically code-splits it when imported.

**Files Changed**: `vite.config.ts` (lines 57-58)

---

## Changes Made

### vite.config.ts Modifications

#### Removed Manual Application Chunking

**Before** (78 lines of manual chunking):
```javascript
// Staff/admin route group
if (id.includes('/pages/Staff') || ...) return 'pages-staff'
// Board pages
if (id.includes('/pages/board/')) return 'pages-board'
// Indie author pages
if (id.includes('/pages/Indie')) return 'pages-indie'
// Learning/course pages
if (id.includes('/pages/Learn')) return 'pages-learn'
// Heavy hooks
if (id.includes('useNeurodivergentUX')) return 'heavy-hooks'
// Neurodivergent components
if (id.includes('neurodivergent/')) return 'neurodivergent-components'
// Accessibility features
if (id.includes('features/accessibility/')) return 'feature-accessibility'
// i18n translations
if (id.includes('/i18n/')) return 'i18n'
```

**After** (simplified):
```javascript
// Application code chunking removed to prevent circular dependencies
// Vite's automatic code-splitting handles this better via dynamic imports
```

**Rationale**: Vite's automatic code-splitting via dynamic imports (`import()`) is more intelligent than manual chunking for application code. It respects dependency graphs and prevents circular references.

---

#### Removed Recharts Manual Chunking

**Before**:
```javascript
// Recharts - heavy charting lib
if (id.includes('node_modules/recharts') ||
    id.includes('node_modules/d3-') ||
    id.includes('node_modules/victory-')) {
  return 'vendor-charts'
}
```

**After**:
```javascript
// Recharts chunking removed - causes circular dependency with vendor-react
// Vite will automatically code-split recharts via dynamic imports
```

**Rationale**: Recharts has complex React dependencies (Redux, React-Redux) that create circular references when manually chunked. Automatic splitting handles these dependencies correctly.

---

#### Removed Focus-Trap Manual Chunking

**Before**:
```javascript
// Focus trap - only used by modals/dialogs
if (id.includes('node_modules/focus-trap')) {
  return 'vendor-a11y'
}
```

**After**:
```javascript
// Focus trap removed from manual chunking - let Vite handle dependency order
// to prevent "Cannot set properties of undefined (setting 'Children')" error
```

**Rationale**: Focus-trap-react was loading before React core, causing runtime errors. Automatic chunking ensures correct load order.

---

## Current Chunking Strategy

### Vendor Chunks (node_modules only)

All vendor chunks are now limited to well-isolated libraries:

| Chunk | Libraries | Size | Purpose |
|-------|-----------|------|---------|
| `vendor-react` | react, react-dom | 140.58 KB | Core React runtime |
| `vendor-router` | react-router-dom, @remix-run | Auto-split | Client-side routing |
| `vendor-query` | @tanstack/react-query | Auto-split | Server state management |
| `vendor-virtual` | @tanstack/react-virtual | Auto-split | Virtual scrolling |
| `vendor-icons` | lucide-react | 69.00 KB | Icon library |
| `vendor-date` | date-fns | Auto-split | Date utilities |
| `vendor-utils` | clsx, tailwind-merge, dompurify | 22.87 KB | Small utilities |
| `vendor-toast` | react-hot-toast | Auto-split | Toast notifications |

### Application Chunks (automatic)

Vite now automatically splits application code based on:
- Dynamic imports (`import()`)
- Route-based code splitting
- Lazy loading components

**Examples**:
- `LineChart-DwGqiqPr.js` (346.61 KB) - Auto-split recharts when imported
- `StaffPatronsPage-BO1QlzS_.js` (144.31 KB) - Route-based split
- `AccountPage-CDn8XchV.js` (129.04 KB) - Route-based split

---

## Verification

### Build Output (Final)

```bash
npm run build
```

**Result**: ✓ built in 26.66s

**Circular Chunks**: 0
**Chunks Over 500KB**: 0
**Largest Chunk**: 375.90 KB (`index-9bLtiCJP.js`)

### Top 10 Largest Chunks

```
dist/assets/index-9bLtiCJP.js                             375.90 kB │ gzip:  98.88 kB
dist/assets/LineChart-DwGqiqPr.js                         346.61 kB │ gzip: 100.30 kB
dist/assets/StaffPatronsPage-BO1QlzS_.js                  144.31 kB │ gzip:  25.85 kB
dist/assets/vendor-react-ucyj5soB.js                      140.58 kB │ gzip:  45.34 kB
dist/assets/EventsPage-CD3ENezs.js                        136.13 kB │ gzip:  27.32 kB
dist/assets/AccountPage-CDn8XchV.js                       129.04 kB │ gzip:  26.52 kB
dist/assets/FAQPage-BPgnChKR.js                            81.95 kB │ gzip:  15.93 kB
dist/assets/vendor-icons-Di1eXkr3.js                       69.00 kB │ gzip:  21.51 kB
dist/assets/AdminUsersPage-DEXtg-Zn.js                     61.02 kB │ gzip:  11.22 kB
dist/assets/StaffTrainingDashboard-DwYt7NKm.js             60.88 kB │ gzip:  10.95 kB
```

---

## Best Practices Learned

### 1. Manual Chunking Should Be Minimal

**Guideline**: Only manually chunk well-isolated vendor libraries. Let Vite handle application code.

**Good Candidates for Manual Chunking**:
- Core React (stable, rarely changes)
- Large utilities (date-fns, lodash)
- Icon libraries (lucide-react)
- Stable frameworks (react-router)

**Bad Candidates for Manual Chunking**:
- Application pages/components
- Libraries with complex React dependencies (recharts, redux)
- Accessibility libraries that depend on React lifecycle

---

### 2. Respect Dependency Graphs

**Lesson**: Manual chunking can break dependency resolution if not carefully ordered.

**Solution**: Only chunk at the vendor level (node_modules). Let Vite's dependency graph analyzer handle application code.

---

### 3. Automatic > Manual

**Observation**: Vite's automatic code-splitting via dynamic imports is more sophisticated than manual chunking.

**Benefits**:
- Respects dependency graphs
- Prevents circular dependencies
- Handles lazy loading correctly
- Optimizes based on actual usage patterns

---

## Performance Impact

### Build Performance

- **Build Time**: 30.06s → 26.66s (13% faster)
- **Reason**: Fewer manual chunk rules = faster Rollup analysis

### Runtime Performance

- **Eliminated Runtime Errors**: Fixed "Cannot set properties of undefined" error
- **Optimal Chunk Loading**: Vite ensures correct dependency load order
- **Better Caching**: Vendor chunks remain stable across builds

---

## Recommendations

### For Future Development

1. **Use Dynamic Imports**: For large features, use `const Component = lazy(() => import('./Feature'))`
2. **Route-Based Splitting**: React Router already handles this automatically
3. **Monitor Bundle Size**: Keep largest chunk under 500KB
4. **Avoid Over-Chunking**: More chunks = more HTTP requests

### For Maintenance

1. **Re-run Build Periodically**: Check for new circular dependencies after major dependency updates
2. **Review Chunk Sizes**: If any chunk exceeds 500KB, consider code-splitting that feature
3. **Test Performance**: Measure actual page load times, not just build metrics

---

## Conclusion

Successfully eliminated all circular chunk warnings by:
1. Removing manual chunking of application code
2. Removing manual chunking of complex vendor libraries (recharts, focus-trap)
3. Trusting Vite's automatic code-splitting

**Result**: Clean build, optimal chunk sizes, zero circular dependencies.

---

**Status**: ✅ **OPTIMIZATION COMPLETE**
**Next Review**: After major dependency updates or when chunk sizes exceed 500KB
