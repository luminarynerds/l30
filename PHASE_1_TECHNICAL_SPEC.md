# Phase 1: Public Discovery Layer - Technical Specification

**Duration:** Weeks 1-8
**Team Size:** 3-4 frontend developers
**Deliverable:** Production-ready public website

---

## Overview

Phase 1 delivers a public-facing website that enables patrons to:
- 🔍 Search the library catalog
- 📅 Browse events and programs
- 📱 Learn about library services
- 🔐 Create accounts and place holds
- 📚 Discover reading recommendations

---

## Architecture

### Frontend Stack
```
Framework: React 18+ with TypeScript
Build: Vite
Styling: Tailwind CSS + CSS Modules
Routing: React Router v6
State: React Context + TanStack Query (data fetching)
Testing: Vitest + React Testing Library
Deployment: Nginx (containerized)
```

### Backend Integration
```
Existing APIs: ✅ Use existing LSC FastAPI endpoints
No new backend: ✅ Only frontend development needed
Authentication: JWT from existing auth endpoints
Data: Query existing discovery_facade_service
```

### Repository Structure
```
lsc/
├── frontend/                    # Existing staff/patron app
│   └── src/
│       └── pages/
├── public-website/              # NEW: Public-facing website
│   ├── public/
│   │   ├── index.html
│   │   └── [assets]
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navigation.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── CatalogPage.tsx
│   │   │   ├── EventsPage.tsx
│   │   │   ├── AboutPage.tsx
│   │   │   └── ...
│   │   ├── hooks/
│   │   │   ├── useCatalogSearch.ts
│   │   │   ├── useEvents.ts
│   │   │   └── ...
│   │   ├── styles/
│   │   │   └── globals.css
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── package.json
```

### API Integration Layer

**Use existing LSC endpoints** (no backend changes needed):

```typescript
// src/services/api.ts
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1'

// Catalog
GET /catalog/search?q=query&format=all&subject=all&language=en
GET /catalog/{item_id}
GET /catalog/recommendations?patron_id=none

// Events
GET /events?upcoming=true&branch=all
GET /events/{event_id}

// Patrons
POST /users/register (public signup)
POST /auth/login (public login)
GET /reading-programs (public list)

// Online Resources
GET /online-resources?subject=all (public browsing)
```

---

## Detailed Specifications

### 1.1 Public Homepage

#### Layout Structure
```
├── Header/Navigation
│   └── Logo | Search | Branches | Login | Register
├── Hero Section
│   ├── Large background image
│   ├── "Discover millions of items"
│   └── Main search bar (advanced option)
├── Featured Collections
│   ├── Carousel of curated collections
│   └── "Browse all collections"
├── Trending Now
│   ├── Most checked out this month
│   └── "See more trending"
├── Reading Programs
│   ├── Upcoming programs (cards)
│   └── "View all programs"
├── Events & Activities
│   ├── Upcoming events (preview cards)
│   └── "See calendar"
├── Online Resources
│   ├── E-books, databases, streaming
│   └── "Browse resources"
├── About the Library
│   ├── Short description
│   ├── Stats (branches, items, members)
│   └── "Learn more"
├── Call to Action
│   ├── "Get your library card"
│   └── Apply online button
└── Footer
    ├── Quick links
    ├── Hours & contact
    ├── Social media
    └── Legal/accessibility
```

#### Components to Build
- `Hero.tsx` - Hero section with search
- `FeaturedCollections.tsx` - Carousel component
- `TrendingCarousel.tsx` - Trending items carousel
- `EventsPreview.tsx` - Events grid (4 items with "see more")
- `CallToAction.tsx` - Get library card section
- `StatsSection.tsx` - Library statistics display

#### Responsive Breakpoints
- Mobile: < 640px (stacked layout)
- Tablet: 640px-1024px (2-column)
- Desktop: > 1024px (full layout)

#### Performance Targets
- Homepage load: < 2s (LCP)
- Interactive: < 3.5s (INP)
- Cumulative layout shift: < 0.1 (CLS)

---

### 1.2 Catalog Search & Browsing

#### Search Page (`/catalog`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Navigation                              │
├─────────────────────────────────────────┤
│ Search Bar (prominent)                  │
├─────────────────────────────────────────┤
│ Filters (Left)      │ Results (Center)  │
│ ├─ Format           │ ├─ Sort dropdown  │
│ ├─ Subject/Genre    │ ├─ Item cards    │
│ ├─ Language         │ │  - Cover img    │
│ ├─ Audience         │ │  - Title        │
│ ├─ Rating           │ │  - Author       │
│ ├─ Publication Year │ │  - Rating       │
│ └─ Source           │ │  - Availability │
│                     │ ├─ Pagination    │
│                     │ └─ "View more"   │
└─────────────────────────────────────────┘
```

#### Components
- `SearchInput.tsx` - Advanced search with suggestions
- `FilterSidebar.tsx` - Collapsible filters
- `ResultsGrid.tsx` - Cards layout (responsive: 1/2/4 columns)
- `ItemCard.tsx` - Individual item display with quick actions
- `Pagination.tsx` - Page navigation + infinite scroll option
- `SortDropdown.tsx` - Sort options (relevance, newest, popularity)

#### Features
- ✅ Search as you type (debounced)
- ✅ Auto-complete suggestions
- ✅ Filters (format, subject, language, audience, year)
- ✅ Sort options (relevance, newest, popularity, rating)
- ✅ Availability status per branch
- ✅ Quick view / quick actions
- ✅ Save to wishlist (logged in)
- ✅ Place hold button (logged in)
- ✅ Share item (social/link)
- ✅ Reading level badges
- ✅ Facet navigation (click format → see results)

#### Pagination Strategy
- Page-based for initial load (first 20 results)
- Infinite scroll for additional pages
- Show 12-20 results per page
- Total results count in header

---

### 1.3 Material Detail Page (`/catalog/:itemId`)

#### Layout
```
┌─────────────────────────────────────────┐
│ Navigation                              │
├─────────────────────────────────────────┤
│ Breadcrumb: Home > Catalog > Title      │
├─────────────────────────────────────────┤
│ Left Column (30%)  │  Right Column (70%)│
│ Cover Image        │ ├─ Title           │
│ (400x600px)        │ ├─ Author          │
│ [Reviews button]   │ ├─ Publication     │
│                    │ ├─ Description     │
│                    │ ├─ Ratings/Reviews │
│                    │ ├─ [Place Hold btn]│
│                    │ ├─ Availability    │
│                    │ ├─ Details (table) │
│                    │ ├─ Subjects        │
│                    │ └─ Similar items   │
└─────────────────────────────────────────┘
```

#### Components
- `ItemDetailHero.tsx` - Title, author, cover, CTAs
- `AvailabilityWidget.tsx` - Shows copies at each branch
- `HoldButton.tsx` - Place hold with branch selection
- `RatingsSection.tsx` - Star rating + patron reviews
- `DetailsTable.tsx` - ISBN, publisher, etc
- `SubjectTags.tsx` - Clickable subject links
- `SimilarItems.tsx` - Recommendations
- `ReadingLevelBadge.tsx` - Age appropriate
- `FormatTabs.tsx` - Show other formats available

#### API Calls
```typescript
// Get item details
GET /catalog/{itemId}

// Get availability by branch
GET /catalog/{itemId}/availability

// Get item reviews
GET /catalog/{itemId}/reviews

// Get recommendations
GET /catalog/{itemId}/recommendations

// Get item cover image
GET /covers/{itemId}
```

---

### 1.4 Events & Programs

#### Events Calendar (`/events`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Navigation                              │
├─────────────────────────────────────────┤
│ Filters: Date | Location | Type | Age  │
├─────────────────────────────────────────┤
│ Calendar View / List View Toggle        │
├─────────────────────────────────────────┤
│ Calendar / Event Cards                  │
└─────────────────────────────────────────┘
```

#### Components
- `EventCalendar.tsx` - Calendar grid (month view)
- `EventFilterBar.tsx` - Date range, location, type, age
- `EventCard.tsx` - Event preview (title, date, location, image)
- `EventModal.tsx` - Quick event details
- `EventDetailPage.tsx` - Full event page

#### Features
- ✅ Calendar view (default)
- ✅ List view (compact)
- ✅ Filter by date range
- ✅ Filter by location/branch
- ✅ Filter by event type
- ✅ Filter by age group
- ✅ Search within events
- ✅ Register for event (logged in)
- ✅ Add to calendar (iCal export)
- ✅ Share event (social/link)
- ✅ Event notifications signup

#### API Calls
```typescript
GET /events?upcoming=true&date_from=2026-02-01&date_to=2026-02-28&branch=all
GET /events/{eventId}
POST /events/{eventId}/registration (authenticated)
```

---

### 1.5 Reading Programs & Courses

#### Programs Page (`/programs` or `/reading-programs`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Hero: "Join a Reading Program"          │
├─────────────────────────────────────────┤
│ Filter: Audience | Start Date | Status │
├─────────────────────────────────────────┤
│ Program Cards Grid                      │
│ ├─ Program image                        │
│ ├─ Name & description                   │
│ ├─ Age group                            │
│ ├─ Duration                             │
│ ├─ Status (Open / Closed / Coming Soon) │
│ └─ [Enroll button]                      │
└─────────────────────────────────────────┘
```

#### Components
- `ProgramsGrid.tsx` - Card layout
- `ProgramCard.tsx` - Individual program preview
- `ProgramDetailPage.tsx` - Full program details
- `EnrollButton.tsx` - Enrollment with login required
- `ProgramFilter.tsx` - Filter by audience, status

#### Features
- ✅ Browse reading programs
- ✅ Browse courses
- ✅ Filter by audience (kids, teens, adults)
- ✅ Show program status (open, closed, coming soon)
- ✅ Enroll/register (requires login)
- ✅ Show program syllabus
- ✅ Display instructor info
- ✅ Show certificate upon completion (if logged in)

---

### 1.6 Online Resources Directory

#### Resources Page (`/resources` or `/online-resources`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Navigation                              │
├─────────────────────────────────────────┤
│ Category pills: Databases | E-books ... │
├─────────────────────────────────────────┤
│ Search within resources                 │
├─────────────────────────────────────────┤
│ Resource Cards                          │
│ ├─ Icon/Logo                            │
│ ├─ Name                                 │
│ ├─ Description                          │
│ ├─ Categories                           │
│ └─ [Access Now] button                  │
└─────────────────────────────────────────┘
```

#### Components
- `ResourcesGrid.tsx` - Grid of resources
- `ResourceCard.tsx` - Individual resource with link
- `ResourceCategories.tsx` - Category filters
- `ResourceDetailModal.tsx` - Detailed view with instructions

#### Features
- ✅ Browse by category (Databases, E-books, Streaming, Tools)
- ✅ Search resources
- ✅ Filter by subject
- ✅ Show access instructions
- ✅ "Access Now" links to external resources
- ✅ Show which card types have access
- ✅ Display usage statistics (anonymized)

---

### 1.7 About & Information Pages

**Pages to build:**
- `/about` - Library mission, history, stats
- `/branches` - Branch finder with map, hours, contact
- `/services` - Overview of library services
- `/contact` - Contact form
- `/policies` - Library policies (fines, borrowing, etc)
- `/faq` - Frequently asked questions
- `/accessibility` - Accessibility statement
- `/privacy` - Privacy policy
- `/terms` - Terms of service

#### Components
- `BranchFinder.tsx` - Map + branch list (geolocation)
- `BranchCard.tsx` - Branch info, hours, services, events
- `ContactForm.tsx` - Contact submission form
- `FAQAccordion.tsx` - FAQ accordion
- `PolicyDocument.tsx` - Formatted policy pages

---

### 1.8 Authentication & Registration Flow

#### Registration Page (`/register`)

**Components:**
- `RegistrationForm.tsx` - Email, name, password, library card
- `EmailVerification.tsx` - Email verification step
- `SuccessMessage.tsx` - Welcome page

**Flow:**
1. User fills registration form
2. Email verification sent
3. User clicks email link
4. Account created
5. User logged in, redirected to dashboard

#### Login Page (`/login`)

**Components:**
- `LoginForm.tsx` - Email/password form
- `ForgotPasswordLink.tsx` - Password reset

#### Features
- ✅ Email registration
- ✅ Email verification
- ✅ Existing library card lookup
- ✅ Password reset flow
- ✅ Social login (optional Phase 1, defer to Phase 1.5)
- ✅ Remember me checkbox
- ✅ Session management (JWT)

---

## Design System / Component Library

### Color Palette
```
Primary Blue: #005fc0      (TPL brand)
Dark Blue: #00468d         (hover)
Light Blue: #e6f0ff        (background)
Text Dark: #0a0a0a         (headings)
Text Gray: #474747         (body text)
Light Gray: #f0f0f0        (backgrounds)
Success: #008000           (confirmations)
Error: #cc441e             (errors)
Warning: #f4a202           (warnings)
```

### Typography
```
Font Family: Roboto (existing in LSC)
Headings: 700 weight
Body: 400 weight
Sizes:
  H1: 40px (hero titles)
  H2: 32px (section titles)
  H3: 24px (card titles)
  H4: 20px (subheadings)
  Body: 16px (default)
  Small: 14px (captions)
```

### Spacing Scale
```
4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px
Margin bottom (sections): 48px
Padding (cards): 24px
Gap (grids): 16px (mobile), 24px (desktop)
```

### Reusable Components
- `Button.tsx` - Primary, secondary, tertiary variants
- `Card.tsx` - Generic card wrapper
- `Input.tsx` - Form input with validation
- `Select.tsx` - Dropdown select
- `Checkbox.tsx` - Checkbox input
- `Modal.tsx` - Dialog/modal component
- `Tabs.tsx` - Tab navigation
- `Toast.tsx` - Notifications
- `Spinner.tsx` - Loading indicator
- `Badge.tsx` - Tags/labels

---

## Performance Requirements

### Metrics Targets
| Metric | Target | Measurement |
|--------|--------|-------------|
| **LCP** (Largest Contentful Paint) | < 2.5s | Homepage hero |
| **INP** (Interaction to Next Paint) | < 200ms | Search, filter clicks |
| **CLS** (Cumulative Layout Shift) | < 0.1 | Layout stability |
| **FCP** (First Contentful Paint) | < 1.8s | Initial paint |
| **TTFB** (Time to First Byte) | < 600ms | Server response |

### Optimization Strategies
1. **Code Splitting** - Lazy load pages via React Router
2. **Image Optimization** - WebP, responsive sizes, lazy loading
3. **Caching** - Browser cache (1 year for assets), HTTP cache (catalog data)
4. **Compression** - gzip for JS/CSS, brotli if supported
5. **Minification** - Vite automatic minification
6. **Tree Shaking** - Remove unused code
7. **Service Worker** - Offline support for searches
8. **CDN** - CloudFront for static assets
9. **API Caching** - TanStack Query with 5-minute stale time
10. **Preloading** - Preload critical fonts, hero images

### Lighthouse Targets
- Performance: 90+
- Accessibility: 95+
- Best Practices: 90+
- SEO: 95+

---

## Accessibility (WCAG 2.1 AA)

### Requirements
- ✅ All images have alt text
- ✅ Form labels associated with inputs
- ✅ Color contrast >= 4.5:1 for text
- ✅ Interactive elements >= 44x44px (touch targets)
- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Screen reader support (ARIA labels)
- ✅ Focus indicators visible
- ✅ No auto-playing videos/sounds
- ✅ Captions for videos
- ✅ Sufficient time for interactions

### Tools & Testing
- axe DevTools (automated checks)
- WAVE (contrast checking)
- Screen reader testing (NVDA, JAWS)
- Keyboard-only testing
- Lighthouse accessibility audit

---

## Testing Strategy

### Unit Tests (Vitest + React Testing Library)
- Test 80%+ of component logic
- Focus on:
  - User interactions (clicks, form submission)
  - Conditional rendering
  - Props validation
  - Error states

### Integration Tests
- Search flow (input → API → results)
- Place hold flow (login → select branch → submit)
- Registration flow (form → verification → login)

### E2E Tests (Playwright)
- Homepage loads successfully
- Search works end-to-end
- User can place a hold
- User can register and login
- Events page filters work
- Mobile responsive

### Visual Regression Tests
- Storybook for component showcase
- chromatic.com for visual regression detection

### Performance Testing
- Lighthouse CI checks on PR
- Bundle size monitoring
- Core Web Vitals tracking

---

## Deployment & Infrastructure

### Development Environment
```
npm install
npm run dev
# Access: http://localhost:5173
```

### Build
```
npm run build
# Output: dist/ (optimized, ready for deployment)
```

### Docker Deployment
```dockerfile
# Dockerfile for public-website
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Nginx Configuration
```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # API proxy
    location /api/ {
        proxy_pass http://backend:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache control
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location ~* index\.html$ {
        expires 1h;
        add_header Cache-Control "public, must-revalidate";
    }
}
```

### CI/CD Pipeline (GitHub Actions)
```yaml
# On PR: Lint, type check, test, build
# On merge to main: Deploy to staging
# On release: Deploy to production
```

---

## Timeline & Milestones

### Week 1: Setup & Design
- [ ] Project setup (Vite, Tailwind, routing)
- [ ] Finalize design system and components
- [ ] Set up testing infrastructure
- [ ] API contract documentation
- [ ] Create Figma mockups
- [ ] Dev environment setup for team

### Week 2: Core Layout & Navigation
- [ ] Build main layout (header, footer, navigation)
- [ ] Homepage static sections
- [ ] Navigation component (mobile + desktop)
- [ ] Footer with links
- [ ] Responsive testing

### Week 3: Homepage
- [ ] Hero section with search
- [ ] Featured collections carousel
- [ ] Trending items section
- [ ] Events preview
- [ ] Programs preview
- [ ] Call to action section

### Week 4: Catalog Search
- [ ] Search page layout
- [ ] Filter sidebar
- [ ] Result grid with cards
- [ ] API integration
- [ ] Search + filter logic
- [ ] Pagination

### Week 5: Catalog Details & Events
- [ ] Item detail page
- [ ] Availability widget
- [ ] Events calendar page
- [ ] Events filters
- [ ] Events detail view

### Week 6: Additional Pages
- [ ] Programs/courses pages
- [ ] Online resources directory
- [ ] About/Branches pages
- [ ] Contact page
- [ ] FAQ page

### Week 7: Authentication
- [ ] Registration flow
- [ ] Login flow
- [ ] Password reset
- [ ] Email verification
- [ ] Session management
- [ ] Wishlist integration (logged-in only)

### Week 8: Polish & Launch
- [ ] Performance optimization
- [ ] Accessibility audit + fixes
- [ ] Cross-browser testing
- [ ] Mobile testing
- [ ] Load testing
- [ ] UAT with stakeholders
- [ ] Production deployment

---

## Deployment Checklist

- [ ] DNS configured (public-website.lsc.local or www.library.local)
- [ ] SSL certificate provisioned
- [ ] Environment variables set (.env.production)
- [ ] Sentry configured for error tracking
- [ ] Analytics configured
- [ ] Backup strategy documented
- [ ] Rollback plan documented
- [ ] Monitoring alerts configured
- [ ] Support team trained
- [ ] Documentation complete

---

## Success Criteria

### End of Week 8 (Phase 1 Complete)

✅ Public website live at https://lsc.local/ (or domain)
✅ Users can search 100% of catalog
✅ Users can place holds (requires login)
✅ Users can browse events/programs
✅ 100+ pages indexed by Google
✅ Mobile-responsive on all devices
✅ Lighthouse score 90+ (all categories)
✅ <200ms API response times
✅ <2.5s page load times
✅ Zero critical accessibility issues
✅ 80%+ test coverage
✅ Zero production bugs (launch day)

---

## Questions & Next Steps

### Questions for Clarification
1. **Domain:** What domain will host the public site?
2. **Branding:** Should it match TPL branding or LSC branding?
3. **Content:** Should we include help/learning center content?
4. **Integrations:** Do we need Google Analytics? Sentry?
5. **Social Login:** Can we defer to Phase 1.5?
6. **Mobile App:** Should public site be PWA or wait for native apps?

### Who to Contact
- **Frontend Lead:** Coordinates design + frontend team
- **Backend Lead:** Coordinates API integration
- **Product Manager:** Makes scope/timeline decisions
- **DevOps:** Handles deployment infrastructure

---

## Version History
- **v1.0** - 2026-01-31 - Initial draft
