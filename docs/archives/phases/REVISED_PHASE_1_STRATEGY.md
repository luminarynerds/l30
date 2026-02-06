<!--
Title: Revised Phase 1 Strategy
Purpose: Updated Phase 1 strategic approach and planning
Owner: Product Team
Last-Reviewed: 2026-02-05
Status: current
Category: roadmap
-->

# REVISED Phase 1 Strategy: Public Discovery Layer

**Status:** CRITICAL FINDING - 105 pages exist, not just for staff
**New Timeline:** 4-6 weeks (down from 8 weeks)
**Key Change:** Build public interface to existing LSC, don't rebuild pages

---

## 🚨 Critical Finding

LSC already has **105 pages** implementing:
- ✅ Catalog browsing (CatalogPage, CatalogItemPage)
- ✅ Event management (EventsPage)
- ✅ Reading programs (ReadingProgramsPage, ReadingLogsPage)
- ✅ Learning system (LearnPage, CourseDetailPage, LessonViewerPage)
- ✅ Author platform (IndieAuthorDashboardPage, IndieBookFormPage)
- ✅ User accounts (AccountPage, NotificationsPage)
- ✅ Analytics (AnalyticsDashboardPage, LearningAnalyticsPage)
- ✅ Board governance (BoardManagementPage, etc)
- ✅ And 50+ more pages

**This changes everything about Phase 1.**

---

## The Question

❌ **Old Question:** "Should we build 20 pages for public discovery?"

✅ **New Question:** "How do we expose LSC's 105 existing pages to the public?"

---

## Three Strategic Options for Phase 1

### Option A: Extract Public Views (FASTEST - 3-4 weeks)

**Approach:**
- Create public-only versions of existing pages
- Remove authentication requirements
- Expose specific components
- Keep existing LSC structure
- Minimal new development

**What to expose:**
- CatalogPage (browse items, no checkout)
- CatalogItemPage (view details, no hold)
- EventsPage (view events, no registration)
- ReadingProgramsPage (view programs, no enroll)
- LearnPage (view courses, no enroll)
- AboutPage, FAQPage, ContactPage (already public)
- DigitalResourcesPage, BusinessResourcesPage
- GutenbergPage
- LearnCatalogPage
- And others...

**What NOT to expose:**
- AdminPages (staff only)
- StaffPages (staff only)
- User account/auth pages (keep auth walls)
- Analytics (admin only)
- Strategic planning (admin only)

**Architecture:**
```
Public Access Routes:
├── /catalog (public read-only view of CatalogPage)
├── /catalog/:id (public read-only view)
├── /events (public read-only)
├── /programs (public read-only)
├── /learn (public read-only)
├── /resources (public)
└── /about, /contact, /faq (already public)

Protected Routes:
├── /account (auth required)
├── /my-books (auth required)
├── /place-hold (auth required)
├── /admin/* (admin only)
├── /staff/* (staff only)
└── /strategic/* (admin only)
```

**Components to modify:**
- SearchBar - show in public header
- Filters - expose existing filter logic
- ItemCard - show details, disable checkout button
- EventCard - show details, disable registration button
- Navigation - public-friendly menu
- Results - expose existing result components

**Timeline:**
- Week 1: Audit pages, identify public-ready components
- Week 2: Extract and adapt components for public
- Week 3: Testing, responsive design, accessibility
- Week 4: Launch public interface

**Effort:** 2-3 developers, 3-4 weeks

---

### Option B: Build Separate Public Site (TRADITIONAL - 8 weeks)

**Approach:**
- Create new `/public-website` directory
- Build 20+ pages from scratch
- Use LSC API endpoints
- Keep completely separate
- More control, more work

**What to build:**
- HomePage
- CatalogPage (new)
- ItemDetailPage (new)
- EventsPage (new)
- EventDetailPage (new)
- ProgramsPage (new)
- ProgramDetailPage (new)
- LearnPage (new)
- CourseDetailPage (new)
- OnlineResourcesPage (new)
- About/Contact/FAQ (new)
- Registration/Login (new)
- Forgot Password (new)
- And 7+ more

**Architecture:**
```
/public-website/          (new separate app)
├── src/
│   ├── pages/           (20 new pages)
│   ├── components/      (20+ new components)
│   ├── api/            (new API clients)
│   └── services/       (new services)
├── vite.config.ts
├── tailwind.config.js
└── Dockerfile
```

**Timeline:**
- Week 1-2: Design, setup
- Week 3-4: Homepage, catalog pages
- Week 5-6: Events, programs, courses
- Week 7: Authentication, account
- Week 8: Testing, polish, launch

**Effort:** 3-4 developers, 8 weeks

**Advantages:**
- Clean separation
- No dependency on LSC UI
- Completely custom design
- Independent scaling

**Disadvantages:**
- Rebuild everything that exists
- Duplicate code/logic
- More maintenance
- More testing needed

---

### Option C: Hybrid Approach (RECOMMENDED - 4-6 weeks)

**Approach:**
- Create lightweight public entry points
- Extract existing LSC pages for public use
- Build custom homepage/landing
- Create public-only shell around LSC
- Reuse most existing code

**What to build:**
1. **New public homepage** (1 week)
   - Hero with search
   - Featured collections
   - Trending
   - Events preview
   - About section
   - Call to action

2. **Public navigation layer** (1 week)
   - Header with search, login, register
   - Footer with links
   - Mobile menu
   - Breadcrumbs

3. **Expose LSC pages** (2-3 weeks)
   - CatalogPage (expose with auth bypass)
   - EventsPage (expose)
   - LearnPage (expose)
   - ProgramsPage (expose)
   - ResourcesPage (expose)
   - AboutPage, FAQPage, ContactPage (adapt)

4. **Public authentication flow** (1 week)
   - Registration page
   - Login page
   - Forgot password page
   - Email verification

5. **Testing & polish** (1 week)
   - Responsive design
   - Accessibility audit
   - Performance testing
   - Cross-browser testing

**Architecture:**
```
Hybrid Structure:
├── lsc/frontend/          (existing LSC app - mostly unchanged)
│   ├── src/pages/        (105 existing pages)
│   │   ├── CatalogPage.tsx (EXPOSE publicly)
│   │   ├── EventsPage.tsx (EXPOSE publicly)
│   │   ├── LearnPage.tsx (EXPOSE publicly)
│   │   ├── AdminPages/ (HIDE from public)
│   │   └── StaffPages/ (HIDE from public)
│   ├── src/components/   (REUSE for public)
│   ├── src/services/     (REUSE API calls)
│   └── src/routes.tsx    (ADD public routes)
│
└── public-shell/         (NEW lightweight wrapper)
    ├── HomePage.tsx      (NEW)
    ├── PublicNav.tsx     (NEW)
    ├── PublicFooter.tsx  (NEW)
    ├── Auth/            (NEW: registration, login, password reset)
    └── (rest uses LSC pages)
```

**Timeline:**
- Week 1: Design public homepage + navigation
- Week 2: Build new public components, setup routes
- Week 3: Expose/adapt existing LSC pages
- Week 4: Public authentication flow
- Week 5: Testing, responsive, accessibility
- Week 6: Polish and launch (buffer week)

**Effort:** 2-3 developers, 4-6 weeks

**Advantages:**
- Reuse existing pages (no rebuild)
- Faster implementation
- Leverage LSC's maturity
- Less testing/maintenance
- Proven components
- Public interface on top of proven backend

**Disadvantages:**
- Dependent on LSC pages
- Shared codebase (requires coordination)
- Must not break LSC during changes
- Need API contracts for public access

---

## ✅ Recommended Approach: Option C (Hybrid)

**Why?**

1. **Efficiency:** 4-6 weeks vs 8 weeks (option B) or 3-4 weeks (option A with risk)
2. **Quality:** Reuse battle-tested LSC pages
3. **Maintainability:** Single codebase, shared components
4. **Speed:** Leverage existing work
5. **Risk:** Low - mostly configuration, not new features
6. **Cost:** $150-200K (vs $250K for option B)

**Key Success Factors:**

- Clear separation of public vs. protected routes
- Auth bypass for specific pages (with safeguards)
- Responsive design verification
- Accessibility compliance
- Performance optimization for public traffic

---

## Revised Phase 1 Checklist

### Week 1: Planning & Design
- [ ] Audit which LSC pages can be public
- [ ] Design public homepage (Figma)
- [ ] Design public navigation
- [ ] Create route structure
- [ ] Plan authentication flow

### Week 2: New Components
- [ ] Build HomePage (hero, featured, trending)
- [ ] Build PublicNav (header, footer)
- [ ] Create public SearchBar
- [ ] Create public filters
- [ ] Setup responsive design

### Week 3: Expose LSC Pages
- [ ] Make CatalogPage public-accessible
- [ ] Make EventsPage public-accessible
- [ ] Make LearnPage public-accessible
- [ ] Make ProgramsPage public-accessible
- [ ] Make ResourcesPage public-accessible
- [ ] Make AboutPage public-accessible
- [ ] Adapt components for public (remove checkout buttons, etc)

### Week 4: Public Authentication
- [ ] Create RegistrationPage
- [ ] Create LoginPage
- [ ] Create ForgotPasswordPage
- [ ] Create ResetPasswordPage
- [ ] Implement email verification flow

### Week 5: Testing & Polish
- [ ] Responsive design testing (mobile, tablet, desktop)
- [ ] Accessibility audit (axe-core, keyboard nav)
- [ ] Performance testing (Lighthouse)
- [ ] Cross-browser testing
- [ ] User acceptance testing

### Week 6: Launch Prep
- [ ] Fix any issues found
- [ ] Final QA pass
- [ ] Deploy to staging
- [ ] Deploy to production
- [ ] Monitor for issues

---

## Updated Success Metrics (End of Week 6)

- [ ] Homepage live and functional
- [ ] Public can search catalog (100K+ items)
- [ ] Public can browse events
- [ ] Public can view programs/courses
- [ ] Public can view resources
- [ ] Public can register/login
- [ ] Public can place holds (when logged in)
- [ ] <2.5s page load times
- [ ] Lighthouse score 90+
- [ ] WCAG 2.1 AA compliant
- [ ] Mobile responsive
- [ ] Zero critical bugs
- [ ] Team ready for Phase 2

---

## API Contracts Needed

Since LSC pages already have API calls, we just need to:
1. Document existing endpoints
2. Add public-access versions (or remove auth requirement)
3. Add rate limiting for public endpoints

**Example endpoints to expose:**

```
GET /api/v1/catalog/search?q=query
GET /api/v1/catalog/{item_id}
GET /api/v1/events?upcoming=true
GET /api/v1/reading-programs
GET /api/v1/online-resources
GET /api/v1/courses
GET /api/v1/lessons/{lesson_id}
GET /api/v1/branches
POST /api/v1/users/register
POST /api/v1/auth/login
POST /api/v1/auth/forgot-password
GET /api/v1/about-library
```

(Most of these probably already exist in LSC!)

---

## Team Structure (Phase 1)

For hybrid approach:

- **2-3 Frontend developers**
  - 1 working on new public components (homepage, nav)
  - 1-2 adapting existing LSC pages

- **0-1 Backend developer**
  - Only if new API endpoints needed
  - Likely just configuration/setup

- **1 Designer**
  - Designs public homepage/navigation
  - Reviews responsive design

- **1 QA**
  - Testing public interface
  - Accessibility verification

**Total: 4-5 people (vs 6-8 for option B)**

---

## Resource Impact

| Factor | Option A | Option B | Option C |
|--------|----------|----------|----------|
| **Timeline** | 3-4 wks | 8 wks | 4-6 wks |
| **Developers** | 2-3 | 3-4 | 2-3 |
| **Cost** | $100-150K | $250K | $150-200K |
| **Risk** | Medium | Low | Low |
| **Reuse** | High | None | High |
| **Control** | Low | High | Medium |

---

## Critical Questions to Answer Before Week 1

1. **Can LSC pages be exposed publicly with auth bypass?**
   - How does current auth work?
   - Can we create public route versions?
   - What's the security impact?

2. **Are existing API endpoints already public-ready?**
   - Do they exist?
   - Are they documented?
   - Do they have auth on them?

3. **How stable is LSC's current page structure?**
   - Will Phase 1 block LSC development?
   - Can both happen in parallel?

4. **What's the performance profile of existing pages?**
   - How fast are they now?
   - Will they handle 5K+ public users?

5. **Are existing pages responsive?**
   - Do they work on mobile?
   - Will they need adaptation?

---

## Recommendation

**Go with Option C (Hybrid): 4-6 weeks, leverage existing LSC**

This approach:
- ✅ Reuses existing battle-tested code
- ✅ Faster than building from scratch
- ✅ Lower cost
- ✅ Lower risk
- ✅ Simpler maintenance
- ✅ Gets public site live faster
- ✅ Lets Phase 2 start sooner

---

## Next Steps

1. Answer the 5 critical questions above
2. Audit LSC API to identify public endpoints
3. Review LSC authentication architecture
4. Test performance of existing pages
5. Begin Week 1 with confidence

---

**Status:** Ready for discussion with engineering lead

**Version:** 1.0
**Created:** 2026-01-31
**Impact:** Reduces Phase 1 from 8 weeks to 4-6 weeks
