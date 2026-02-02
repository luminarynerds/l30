# Public Catalog Experience Audit

**Date:** February 2, 2026
**Auditor:** Claude
**Scope:** Public-facing catalog search and discovery experience

---

## Executive Summary

The public catalog experience has a solid foundation with good accessibility features and functional search capabilities. However, there are significant opportunities to improve discoverability, particularly around genre/topic browsing, featured collections on the homepage, and patron-facing staff picks. The availability indicators are well-designed, but recommendations and seasonal/themed collections need enhancement.

---

## 1. Search Box Prominence and Inviting Design

### Current State: ✅ Good

**Homepage (HeroSection.tsx)**
- Large, centered search bar in hero section with generous padding (`py-4`)
- Search icon provides visual affordance
- Placeholder text guides users: "Search books, events, resources..."
- Quick action chips below search bar for common destinations
- Clean, modern design with prominent "Search" button

**Catalog Page (CatalogPage.tsx:717-776)**
- Secondary search bar with similar styling
- Clear search button with loading indicator
- "X" button to clear search text
- Filter toggle clearly indicates active filter count

### Strengths
- Keyboard shortcut (`/`) to focus search - well documented
- Search persists across navigation via URL parameters
- Debounced input prevents excessive API calls
- Accessible labels and aria-attributes

### Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| Low | Homepage quick chips don't include catalog browsing | Add "New Arrivals" and "Staff Picks" chips to hero section |
| Low | No search suggestions/autocomplete | Consider adding typeahead suggestions for popular searches |

---

## 2. Browse by Genre/Topic Options

### Current State: ⚠️ Needs Improvement

**What Exists:**
- **Format filtering** (Book, E-Book, Audiobook, DVD, etc.) - well organized with optgroups
- **Availability filtering** (Available, Checked Out, On Hold)
- **Publication year range filtering**
- **Location filtering**
- **New arrivals toggle** (last 30 days)

**What's Missing:**
- **No genre/subject browsing** in main catalog (e.g., Fiction, Mystery, Science Fiction, Biography)
- **No topic/subject filtering** despite `subjects` field existing in catalog items
- Genre browsing only available for Indie books via `IndieGenrePage.tsx`

### Evidence
- `CatalogPage.tsx:880-935` shows only Format and Status filters in primary filter panel
- Backend `catalog.py` has `subject` search parameter but no exposed genre facets
- `CatalogItem` model has `subjects` field (comma-separated) but it's only used for "Similar Items"

### Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| **High** | No genre/subject browsing | Add subject/genre filter dropdown with common categories |
| **High** | No category landing pages | Create browse pages (e.g., `/catalog/fiction`, `/catalog/childrens`) |
| Medium | Subjects not prominently displayed | Show subject tags on item cards that link to filtered searches |
| Medium | No faceted search sidebar | Add collapsible facet panel showing available subjects with counts |

---

## 3. Popular/New Items Highlighting

### Current State: ⚠️ Partially Implemented

**What Exists:**
- **New badge** on items added within 30 days (`CatalogPage.tsx:212-268`)
  - Sparkles icon with "New" label
  - Can be hidden via "quiet mode" for users who prefer minimal UI
- **"New arrivals" filter toggle** in advanced filters
- **IndieDiscoverPage** has trending/popular sections (but only for indie books)

**What's Missing:**
- **No "Popular Items" section** on catalog or homepage
- **No checkout/hold count indicators** showing popularity
- **No "Trending" designation** for high-demand items
- Homepage "Just Added" section is **hardcoded** with static items (`HomePage.tsx:228-251`)

### Evidence from HomePage.tsx:228-251
```tsx
{/* New in Catalog - HARDCODED */}
<div className="flex items-center gap-3">
  <p className="font-medium...">The Great Gatsby</p>
  <p className="text-xs...">F. Scott Fitzgerald</p>
</div>
<div className="flex items-center gap-3">
  <p className="font-medium...">Dune</p>
  <p className="text-xs...">Frank Herbert</p>
</div>
```

### Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| **High** | Homepage shows hardcoded books | Fetch actual new arrivals via API (`is_new=true`) |
| **High** | No popularity indicators | Add checkout/hold metrics to backend; display "Popular" badge |
| Medium | No trending section | Create trending algorithm based on recent holds/checkouts |
| Low | No "Most Held" section | Add hold count display for items with waitlists |

---

## 4. Seasonal or Themed Collections

### Current State: ⚠️ Backend Ready, Frontend Missing

**What Exists:**
- **Staff Picks** backend is fully implemented (`staff-picks-api.ts`)
  - Public endpoint: `GET /staff-picks/public`
  - Supports active/inactive lists, display ordering, staff notes
  - Featured list designation (display_order = 0)
- **StaffPicksPage.tsx** - staff management interface is complete
- **Indie Collections** exist via `IndieCollectionPage.tsx`

**What's Missing:**
- **No public-facing Staff Picks page** for patrons to browse
- **No homepage integration** of featured staff picks
- **No seasonal collection support** (e.g., "Summer Reading", "Holiday Picks")
- **No themed collection templates** (e.g., "Award Winners", "Local Authors")
- Staff Picks route `/staff/picks` is staff-only

### Evidence
- `staff-picks-api.ts:167-180` has `getPublicStaffPicksLists()` and `getPublicStaffPicksList()` but no consuming component
- No `/staff-picks` or `/collections` route in public routes
- `AppRoutes.tsx` doesn't expose staff picks to patrons

### Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| **High** | No public staff picks page | Create `/staff-picks` or `/collections` page using existing API |
| **High** | No homepage featured collection | Add "Staff Picks" card to homepage using featured list |
| Medium | No seasonal designation | Add `theme` or `season` field to staff picks lists |
| Medium | No collection carousel | Add horizontal scrolling collection preview on catalog page |
| Low | No "collection" type distinction | Add list types: Staff Pick, Seasonal, Award Winners, etc. |

---

## 5. Availability Clarity

### Current State: ✅ Excellent

**Item Cards (CatalogPage.tsx:277-284)**
- Color-coded status badges:
  - **Green**: Available
  - **Default cream/orange**: Checked Out, On Hold

**Item Detail Page (CatalogItemPage.tsx:85-129)**
- Comprehensive status configurations with descriptions:

| Status | Color | User-Friendly Description |
|--------|-------|--------------------------|
| Available | Green | "This item is available for checkout right now. You can borrow it today." |
| Checked Out | Orange | "Another patron is currently borrowing this item. You can place a hold..." |
| On Hold | Blue | "This item is reserved for another patron who is waiting to pick it up." |
| In Transit | Purple | "This item is traveling between library locations. It should arrive within 3-5 business days." |
| Lost | Red | "This copy was not returned and is marked as lost." |
| Damaged | Gray | "This copy is damaged and being evaluated for repair." |

### Strengths
- Status descriptions are written for clarity and next steps
- Phone number provided for help with damaged items
- Hold placement option clearly available
- Reading time estimates help set expectations

### Minor Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| Low | No expected return date | Show estimated return date for checked-out items if available |
| Low | No hold queue position | Consider showing "You are #X in line" for holds |

---

## 6. Related Item Recommendations

### Current State: ⚠️ Basic Implementation

**What Exists (CatalogItemPage.tsx:302-385)**
- "Similar Items" section on item detail page
- Algorithm: searches by first subject or author
- Returns up to 3 related items
- Shows availability status on recommendations

### Limitations
- **Simple keyword matching** - not personalized
- **Only uses first subject** - misses multi-genre items
- **No ML-based recommendations** - no collaborative filtering
- **No "frequently borrowed together"** suggestions
- **No personalized recommendations** based on patron history

### Evidence
```tsx
// CatalogItemPage.tsx:306-315
if (item.subjects) {
  const firstSubject = item.subjects.split(',')[0]?.trim()
  if (firstSubject) params.append('q', firstSubject)
} else if (item.author) {
  params.append('q', item.author)
}
```

### Recommendations
| Priority | Issue | Recommendation |
|----------|-------|----------------|
| Medium | Only uses first subject | Search across all subjects; score by overlap |
| Medium | No series linking | Add series field; show "Other books in this series" |
| Medium | Limited to 3 items | Consider carousel with 6-10 items |
| Low | No personalization | Future: Add "Because you borrowed X" recommendations |
| Low | No "Patrons also borrowed" | Future: Collaborative filtering based on checkout patterns |

---

## Summary Scorecard

| Criteria | Score | Status |
|----------|-------|--------|
| Search box prominence | 4/5 | ✅ Good |
| Genre/topic browsing | 2/5 | ⚠️ Needs work |
| Popular/new highlights | 2.5/5 | ⚠️ Partial |
| Seasonal collections | 1.5/5 | ⚠️ Backend only |
| Availability clarity | 5/5 | ✅ Excellent |
| Related recommendations | 2.5/5 | ⚠️ Basic |

**Overall Score: 17.5/30 (58%)**

---

## Priority Action Items

### Immediate (High Priority)
1. **Create public Staff Picks page** - API exists, just needs UI
2. **Add genre/subject filtering** to catalog filters
3. **Replace hardcoded homepage books** with actual new arrivals API call

### Short-term (Medium Priority)
4. Add Staff Picks featured card to homepage
5. Improve similar items algorithm to use multiple subjects
6. Add subject tags to catalog item cards
7. Create browse-by-category landing pages

### Long-term (Low Priority)
8. Add popularity metrics and trending badges
9. Implement personalized recommendations
10. Add series and edition linking
11. Create seasonal collection templates

---

## Files Reviewed

| File | Purpose |
|------|---------|
| `frontend/src/pages/CatalogPage.tsx` | Main catalog search/browse |
| `frontend/src/pages/CatalogItemPage.tsx` | Item detail with similar items |
| `frontend/src/pages/HomePage.tsx` | Homepage with search and featured sections |
| `frontend/src/components/HeroSection.tsx` | Hero section with search bar |
| `frontend/src/pages/StaffPicksPage.tsx` | Staff management of picks (not public) |
| `frontend/src/services/staff-picks-api.ts` | API including public endpoints |
| `frontend/src/components/AppRoutes.tsx` | Route definitions |

---

*Report generated as part of catalog experience audit.*
