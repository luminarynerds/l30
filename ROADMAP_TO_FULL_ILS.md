<!--
Title: Complete Path to Integrated Library System
Purpose: Complete transformation roadmap to full ILS
Owner: Product Team
Last-Reviewed: 2026-02-05
Status: current
Category: roadmap
-->

# Little Schitt Roadmap to Full ILS Excellence

Goal: Transform LSC from internal-only operations system to a complete public-facing Integrated Library System (ILS) that rivals Toronto Public Library.

---

## Phase 1: Public Discovery Layer (Weeks 1-8)

### Goal
Build public-facing website that allows patrons to discover materials, browse collections, and explore events without authentication.

### 1.1 Public Homepage & Navigation
- [ ] Design public homepage (hero, featured collections, trending, quick search)
- [ ] Create responsive navigation (desktop, tablet, mobile)
- [ ] Implement hero section with search bar (search, filter by type)
- [ ] Add featured collections carousel
- [ ] Create "Trending Now" section
- [ ] Build footer with library info, contact, hours
- [ ] Mobile menu with burger navigation
- [ ] Breadcrumb navigation
- [ ] Search result highlighting and previews

### 1.2 Public Material Browsing
- [ ] Create browsable catalog page (with public discovery_facade_service)
- [ ] Implement filtering (subject, author, format, language, audience)
- [ ] Build sorting options (relevance, newest, popularity, author A-Z)
- [ ] Create material detail page (description, reviews, availability, holds button)
- [ ] Add "similar items" recommendations
- [ ] Implement cover art display (via Google Books API already integrated)
- [ ] Show availability status per branch
- [ ] Add "place hold" button (requires public user creation flow)
- [ ] Display reading level/age recommendations
- [ ] Show ratings and reviews from patrons

### 1.3 Public Event Discovery
- [ ] Create events browsing page (using existing events infrastructure)
- [ ] Implement event filtering (date, location, type, age group)
- [ ] Build event detail page (description, registration, directions)
- [ ] Add calendar view
- [ ] Implement branch-specific event filtering
- [ ] Create event registration flow (public users)
- [ ] Add event reminders/notification signup
- [ ] Show upcoming events in homepage widget

### 1.4 Reading Programs & Courses (Public View)
- [ ] Create public reading programs page
- [ ] Build course catalog page (public view)
- [ ] Implement course detail page with enrollment
- [ ] Add course preview (syllabus, schedule, instructor bio)
- [ ] Create learning path browsing
- [ ] Show certificate previews
- [ ] Implement interest/follow functionality

### 1.5 Online Resources Directory
- [ ] Create online resources discovery page
- [ ] Categorize by type (databases, e-books, streaming, tools)
- [ ] Add subject browsing
- [ ] Implement resource detail page
- [ ] Add "access now" buttons for subscribed resources
- [ ] Create resource recommendations based on reading history
- [ ] Show usage statistics (anonymized)

### 1.6 About & Information Pages
- [ ] Create "About Library" page
- [ ] Build "Branches & Hours" page
- [ ] Create "Contact Us" page with form
- [ ] Add FAQ page (integrate with existing knowledge_base)
- [ ] Create "Library Policies" page
- [ ] Build "Services" overview page
- [ ] Add "Careers" or "Work With Us" page
- [ ] Create accessibility statement page

### 1.7 Public Authentication & Registration
- [ ] Create public registration flow (email verification)
- [ ] Build public login page
- [ ] Implement "forgot password" flow
- [ ] Add social login options (Google, Microsoft)
- [ ] Create patron profile preview (public data only)
- [ ] Implement patron preferences signup
- [ ] Add library card number validation

---

## Phase 2: Mobile Apps (Weeks 9-20)

### Goal
Build native iOS and Android apps for catalog search, holds, renewals, and library card.

### 2.1 App Architecture & Setup
- [ ] Choose mobile framework (React Native vs Flutter vs native)
  - Recommendation: React Native (leverage existing React knowledge)
- [ ] Set up iOS project structure (Swift + React Native)
- [ ] Set up Android project structure (Kotlin + React Native)
- [ ] Configure app signing & provisioning profiles
- [ ] Set up CI/CD for app builds (GitHub Actions + EAS Build)
- [ ] Implement app versioning & update strategy
- [ ] Set up app analytics (Sentry for crashes, custom events)
- [ ] Create deep linking strategy

### 2.2 Core Mobile Features (MVP)
- [ ] Implement app authentication (JWT from existing backend)
- [ ] Build home screen (user greeting, quick actions, notifications)
- [ ] Create catalog search (reuse existing API endpoints)
- [ ] Implement item detail view with holds/checkout
- [ ] Build "My Library" tab (checkouts, holds, fines, account)
- [ ] Add barcode scanner for self-checkout integration
- [ ] Create notification center (holds ready, due dates, events)
- [ ] Implement reading history display
- [ ] Add library card display (barcode + info)
- [ ] Build offline mode (cache recent searches, wishlist)

### 2.3 Advanced Mobile Features
- [ ] Implement one-click renewal
- [ ] Add reading list/wishlist management
- [ ] Create personalized recommendations
- [ ] Build event calendar with notifications
- [ ] Add branch finder with directions (Google Maps integration)
- [ ] Implement fine payment (Stripe integration)
- [ ] Create interlibrary loan interface
- [ ] Add reading progress tracking
- [ ] Implement dark mode
- [ ] Create accessibility features (VoiceOver, TalkBack)

### 2.4 App Distribution
- [ ] Build iOS app for App Store submission
- [ ] Submit to Apple App Store
- [ ] Build Android app for Google Play
- [ ] Submit to Google Play Store
- [ ] Create app landing page with download links
- [ ] Set up app update strategy (auto-updates + notifications)
- [ ] Monitor app store reviews and ratings
- [ ] Plan and execute app launch marketing

### 2.5 Performance Optimization (Mobile)
- [ ] Optimize app bundle size
- [ ] Implement code splitting for faster startup
- [ ] Add service workers for offline capability
- [ ] Optimize images for mobile (responsive, WebP)
- [ ] Implement efficient caching strategy
- [ ] Profile and optimize rendering performance
- [ ] Test on low-end devices
- [ ] Implement lazy loading for lists

---

## Phase 3: E-Book Vendor Integration (Weeks 10-16)

### Goal
Integrate major e-book and audiobook vendors to expand digital collection discovery.

### 3.1 OverDrive/Libby Integration
- [ ] Review existing overdrive_service.py implementation
- [ ] Enhance OverDrive API client (complete title search, availability)
- [ ] Implement checkout flow for OverDrive items
- [ ] Add return workflow
- [ ] Create hold queue management
- [ ] Implement format filtering (e-book, audiobook, magazine)
- [ ] Add reading app integration links (Libby app, browser)
- [ ] Sync OverDrive account with patron account
- [ ] Display OverDrive items in catalog
- [ ] Handle OverDrive authentication
- [ ] Create hold notification system

### 3.2 Hoopla Integration
- [ ] Set up Hoopla API client
- [ ] Implement authentication (API key)
- [ ] Create title search and retrieval
- [ ] Implement checkout (Hoopla checkout limits)
- [ ] Add format browsing (movies, music, ebooks, comics, audiobooks)
- [ ] Create viewing/playing experience or link to Hoopla
- [ ] Implement wishlist integration
- [ ] Add patron checkout history
- [ ] Handle circulation policies
- [ ] Create availability tracking

### 3.3 Other E-Book Vendors (Stretch)
- [ ] Evaluate and prioritize other vendors:
  - [ ] Scribd (magazines, ebooks)
  - [ ] Audiobooks.com/FindawayVoices (audiobooks)
  - [ ] BrainMatters (courses + content)
  - [ ] Kanopy (streaming video)
  - [ ] Criterion Channel (films)
- [ ] Implement vendor-specific integrations
- [ ] Create unified checkout/hold experience

### 3.4 Unified E-Content Experience
- [ ] Create unified e-book/audiobook discovery page
- [ ] Implement cross-vendor search
- [ ] Build smart recommendations (combine vendors)
- [ ] Create "Available Now" vs "Place Hold" filtering
- [ ] Implement format-agnostic holds queue
- [ ] Add vendor comparison (availability across vendors)
- [ ] Create vendor-specific guides (how to access)
- [ ] Build patron education content
- [ ] Implement seamless vendor switching in searches

### 3.5 Vendor Data Sync
- [ ] Implement nightly sync of vendor catalogs
- [ ] Set up vendor API polling/webhooks
- [ ] Create conflict resolution for duplicate titles
- [ ] Implement smart deduplication
- [ ] Build vendor catalog health monitoring
- [ ] Create alerts for vendor API issues
- [ ] Implement fallback strategies for vendor outages

---

## Phase 4: Performance Optimization & Load Testing (Weeks 12-18)

### Goal
Ensure LSC can handle Toronto Public Library scale (millions of items, thousands of concurrent users).

### 4.1 Database Optimization
- [ ] Audit all database queries (identify N+1 problems)
- [ ] Add strategic indexes on frequently queried columns
- [ ] Implement query result caching (Redis)
- [ ] Create materialized views for complex queries
- [ ] Optimize join operations
- [ ] Implement pagination for large result sets (cursor-based)
- [ ] Add database query monitoring (slow query log analysis)
- [ ] Create read replicas for analytics queries
- [ ] Implement connection pooling optimization
- [ ] Profile database performance under load

### 4.2 API Performance
- [ ] Implement response caching (ETag, Last-Modified)
- [ ] Add compression (gzip for JSON)
- [ ] Optimize API endpoints for mobile (smaller payloads)
- [ ] Implement field filtering (return only needed fields)
- [ ] Add request batching for multiple queries
- [ ] Optimize search endpoint performance
- [ ] Create CDN caching strategy for static content
- [ ] Implement API rate limiting by tier (public vs patron vs staff)
- [ ] Profile and optimize slow endpoints
- [ ] Add API versioning strategy

### 4.3 Frontend Performance
- [ ] Audit component bundle size (webpack analysis)
- [ ] Implement code splitting by route
- [ ] Add lazy loading for off-screen images
- [ ] Optimize images (WebP, responsive sizes)
- [ ] Implement virtual scrolling for large lists
- [ ] Optimize React rendering (memo, useMemo, useCallback)
- [ ] Remove unused dependencies
- [ ] Minify and compress CSS
- [ ] Implement Service Workers for offline support
- [ ] Create performance budgets per page

### 4.4 Caching Strategy
- [ ] Implement multi-level caching:
  - Browser cache (Cache-Control headers)
  - Redis cache (API responses, catalog data)
  - Database query cache
- [ ] Create cache invalidation strategy
- [ ] Implement smart cache warming
- [ ] Add cache hit/miss monitoring
- [ ] Optimize cache key design
- [ ] Implement cache expiration policies

### 4.5 Load Testing
- [ ] Set up load testing environment (staging)
- [ ] Create load test scenarios:
  - [ ] Concurrent user browsing (1K, 5K, 10K users)
  - [ ] Catalog search at scale
  - [ ] Checkout/hold operations
  - [ ] Admin operations (reporting)
- [ ] Run load tests with k6 or Apache JMeter
- [ ] Profile database under load
- [ ] Profile API server under load
- [ ] Identify bottlenecks
- [ ] Implement fixes based on findings
- [ ] Establish performance baselines
- [ ] Create performance monitoring dashboards

### 4.6 Infrastructure Scaling
- [ ] Implement database connection pooling (pgbouncer)
- [ ] Add load balancing for multiple API instances
- [ ] Implement horizontal scaling for frontend
- [ ] Create auto-scaling policies
- [ ] Set up CDN for static assets (CloudFront)
- [ ] Implement database replication/failover
- [ ] Create disaster recovery plan
- [ ] Monitor resource usage (CPU, memory, disk)
- [ ] Implement alerting for resource constraints

---

## Phase 5: Multi-Tenant Support (Weeks 15-24)

### Goal
Enable LSC to serve multiple libraries from single installation.

### 5.1 Multi-Tenant Architecture
- [ ] Design tenant isolation strategy (schema-per-tenant vs row-based)
  - Recommendation: Row-based (simpler, better for medium scale)
- [ ] Add tenant_id to all major models:
  - [ ] Users
  - [ ] Catalog items
  - [ ] Patrons
  - [ ] Acquisitions
  - [ ] Analytics
- [ ] Implement tenant context middleware
- [ ] Create automatic tenant filtering in queries
- [ ] Add tenant-specific configuration storage
- [ ] Implement tenant data isolation
- [ ] Create tenant migration tools

### 5.2 Tenant Management
- [ ] Build admin portal for tenant management
- [ ] Create tenant onboarding workflow
- [ ] Implement tenant settings/customization:
  - [ ] Branding (colors, logos, names)
  - [ ] Features enabled/disabled per tenant
  - [ ] Policies (fine amounts, loan periods)
  - [ ] Integration settings (OverDrive API key, etc)
- [ ] Create tenant user management
- [ ] Implement tenant billing/usage tracking
- [ ] Build tenant-specific reporting

### 5.3 Branding & Customization
- [ ] Implement theme system (colors, fonts, logos)
- [ ] Create tenant-specific homepage templates
- [ ] Add tenant branding to emails
- [ ] Implement tenant-specific help content
- [ ] Create branded mobile app (white-label)
- [ ] Add tenant-specific domain support
- [ ] Implement custom integrations per tenant
- [ ] Create tenant-specific API documentation

### 5.4 Data Management
- [ ] Implement tenant data backup strategy
- [ ] Create tenant-specific export/import tools
- [ ] Add data retention policies per tenant
- [ ] Implement GDPR compliance per tenant
- [ ] Create audit logging per tenant
- [ ] Implement tenant data isolation verification
- [ ] Create disaster recovery per tenant

### 5.5 Deployment & Infrastructure
- [ ] Update docker-compose for multi-tenant setup
- [ ] Create separate environment files per tenant
- [ ] Implement tenant-specific monitoring
- [ ] Create tenant-specific log aggregation
- [ ] Add tenant health monitoring
- [ ] Implement tenant-specific alerting
- [ ] Create tenant scaling policies

---

## Phase 6: Headless CMS (Weeks 16-22)

### Goal
Enable non-technical staff to manage website content without code changes.

### 6.1 CMS Architecture
- [ ] Choose CMS approach:
  - [ ] Option A: Custom headless CMS (Python/FastAPI + React Admin)
  - [ ] Option B: Leverage existing backend + new admin UI
- [ ] Recommendation: Option A (lightweight, controlled)
- [ ] Design content models (pages, blogs, events, resources)
- [ ] Create API for content management
- [ ] Implement authentication for CMS editors
- [ ] Create permission system (editor roles)

### 6.2 Content Models
- [ ] Create Page model (URL, title, content, SEO metadata)
- [ ] Create Blog Post model (title, body, author, publish date, categories)
- [ ] Create News model (title, summary, image, featured)
- [ ] Create Resource model (title, description, link, category, image)
- [ ] Create FAQ model (question, answer, category, order)
- [ ] Create Policy model (title, content, effective date)
- [ ] Add versioning/history for all models

### 6.3 CMS UI (Admin Panel)
- [ ] Build content editor dashboard
- [ ] Implement rich text editor (markdown or WYSIWYG)
- [ ] Create image upload/management interface
- [ ] Implement media library
- [ ] Add content scheduling (publish date/time)
- [ ] Create preview functionality
- [ ] Implement bulk operations (publish, archive, delete)
- [ ] Add search/filter for content
- [ ] Create content approval workflow
- [ ] Build publishing status dashboard

### 6.4 Frontend Integration
- [ ] Create dynamic page rendering from CMS data
- [ ] Implement CMS content caching
- [ ] Add webhooks for content updates
- [ ] Create SEO optimization (meta tags, og:tags)
- [ ] Implement responsive content display
- [ ] Add content preview mode
- [ ] Create sitemap.xml generation

### 6.5 Multi-Language Support
- [ ] Extend CMS for i18n
- [ ] Create translation workflow
- [ ] Implement language-specific content display
- [ ] Add language selector in UI
- [ ] Create language-specific URLs (or query param)

---

## Phase 7: Predictive Analytics & Insights (Weeks 18-26)

### Goal
Provide leadership with data-driven insights for collection development, marketing, and operations.

### 7.1 Analytics Data Collection
- [ ] Ensure comprehensive event tracking:
  - [ ] Search queries (anonymized)
  - [ ] Item views
  - [ ] Checkouts (format, subject, author trends)
  - [ ] Hold patterns (wait times, fulfillment rates)
  - [ ] Patron engagement (session duration, feature usage)
  - [ ] Staff actions (circulation, cataloging speed)
- [ ] Create data warehouse (separate from operational DB)
- [ ] Implement ETL pipeline (nightly sync)
- [ ] Add data validation/quality checks

### 7.2 Analytics Dashboard
- [ ] Build executive dashboard:
  - [ ] Key metrics (checkouts, revenue, patron growth)
  - [ ] Trend charts (30/90/365 day)
  - [ ] Comparative analytics (vs previous period)
  - [ ] Branch comparisons
  - [ ] Staff productivity metrics
- [ ] Create collection analytics:
  - [ ] Most popular formats/subjects/authors
  - [ ] Underperforming collections (weeding candidates)
  - [ ] Collection age analysis
  - [ ] Cost per circulation
- [ ] Build patron analytics:
  - [ ] Demographics
  - [ ] Engagement segments
  - [ ] Lifetime value
  - [ ] Churn risk analysis

### 7.3 Predictive Models
- [ ] Implement demand forecasting:
  - [ ] Predict future checkout trends
  - [ ] Forecast hold queue times
  - [ ] Predict seasonal peaks
- [ ] Create churn prediction:
  - [ ] Identify at-risk patrons
  - [ ] Recommend re-engagement campaigns
- [ ] Build acquisition recommendations:
  - [ ] Suggest titles based on circulation trends
  - [ ] Recommend formats based on demand
  - [ ] Identify collection gaps
- [ ] Implement inventory optimization:
  - [ ] Optimal collection size per branch
  - [ ] Duplication analysis
  - [ ] Transfer recommendations

### 7.4 Reporting & Export
- [ ] Create report templates:
  - [ ] Circulation reports
  - [ ] Acquisition ROI reports
  - [ ] Patron engagement reports
  - [ ] Staff performance reports
- [ ] Implement report scheduling (email delivery)
- [ ] Add export options (PDF, CSV, Excel)
- [ ] Create data visualization tools
- [ ] Build API for BI tools integration (Tableau, Power BI)

### 7.5 Machine Learning Implementation
- [ ] Set up ML pipeline (Python/scikit-learn or TensorFlow)
- [ ] Create recommendation engine:
  - [ ] Collaborative filtering (items similar users liked)
  - [ ] Content-based (similar items)
  - [ ] Hybrid approach
- [ ] Implement anomaly detection:
  - [ ] Unusual patron behavior (fraud detection)
  - [ ] System performance issues
- [ ] Add text analytics:
  - [ ] Topic modeling from search queries
  - [ ] Sentiment analysis on reviews

---

## Phase 8: Complete Multi-Branch Workflows (Weeks 18-24)

### Goal
Handle complex multi-branch scenarios that multi-location libraries require.

### 8.1 Item Transfer Workflows
- [ ] Implement item transfer request system
- [ ] Create transfer queue management
- [ ] Build transfer status tracking
- [ ] Implement automatic transfer routing
- [ ] Add transfer cost calculation
- [ ] Create interbranch loan policies
- [ ] Build transfer notifications
- [ ] Create transfer history/audit log

### 8.2 Branch-Specific Policies
- [ ] Implement fine policy per branch
- [ ] Create loan period variations per branch
- [ ] Add branch-specific hold policies
- [ ] Implement collection development per branch
- [ ] Create branch-specific service hours
- [ ] Add branch-specific programming/events
- [ ] Build branch material limits
- [ ] Implement branch closure handling

### 8.3 Item Availability & Holds
- [ ] Enhance item availability search (cross-branch)
- [ ] Implement smart hold fulfillment:
  - [ ] Route hold to nearest branch with item
  - [ ] Predictive availability (based on returns)
  - [ ] Transfer item if beneficial
- [ ] Add hold priority logic:
  - [ ] Wait time optimization
  - [ ] Fairness (FIFO vs other)
- [ ] Implement hold notifications (when ready, which branch)
- [ ] Create hold expiration policy
- [ ] Add hold transfer workflow

### 8.4 Branch Analytics & Reporting
- [ ] Create branch-specific dashboards
- [ ] Implement branch comparison reports
- [ ] Add branch performance metrics:
  - [ ] Circulation per capita
  - [ ] Hold fulfillment speed
  - [ ] Collection turnover
- [ ] Build branch staffing reports
- [ ] Create inter-branch transfer analytics
- [ ] Add branch utilization metrics

### 8.5 Staff Interface for Multi-Branch
- [ ] Create branch switching interface
- [ ] Implement multi-branch patron lookup
- [ ] Add item lookup across branches
- [ ] Build transfer request interface
- [ ] Create branch performance dashboard
- [ ] Implement district/region management views

### 8.6 Customer Experience for Multi-Branch
- [ ] Show all branch availability on item page
- [ ] Allow patron to specify preferred pickup branch
- [ ] Implement automatic best-match hold routing
- [ ] Show nearby branches (geolocation)
- [ ] Create branch comparison (hours, services, events)
- [ ] Build library card acceptance across branches

---

## Supplementary Tasks (Ongoing)

### Testing & Quality Assurance
- [ ] Expand unit test coverage (target 80%+ for critical paths)
- [ ] Add integration tests for vendor integrations
- [ ] Create E2E tests for critical user journeys
- [ ] Implement accessibility testing (WCAG 2.1 AA)
- [ ] Add mobile-specific testing
- [ ] Create performance regression tests
- [ ] Implement security testing (OWASP Top 10)
- [ ] Add load testing to CI/CD

### Documentation
- [ ] Create API documentation (OpenAPI/Swagger)
- [ ] Write architecture decision records (ADRs)
- [ ] Build developer onboarding guide
- [ ] Create CMS user guide
- [ ] Write mobile app documentation
- [ ] Build analytics guide for non-technical users
- [ ] Create runbooks for operational scenarios
- [ ] Document security procedures

### Security & Compliance
- [ ] Implement GDPR compliance
- [ ] Add PII encryption in transit and at rest
- [ ] Create data retention policies
- [ ] Implement audit logging (comprehensive)
- [ ] Add vulnerability scanning to CI/CD
- [ ] Create incident response procedures
- [ ] Implement security headers
- [ ] Add API security (OAuth 2.0, API keys)
- [ ] Create password policy enforcement
- [ ] Add two-factor authentication support

### DevOps & Infrastructure
- [ ] Create Kubernetes manifests (k8s deployment)
- [ ] Implement auto-scaling policies
- [ ] Set up monitoring dashboards (Prometheus/Grafana)
- [ ] Create log aggregation (ELK or Datadog)
- [ ] Implement distributed tracing
- [ ] Create disaster recovery procedures
- [ ] Set up automated backups
- [ ] Implement blue-green deployments
- [ ] Create capacity planning tools

### Community & Support
- [ ] Create community forum or discussion board
- [ ] Build help desk / support ticketing system
- [ ] Create video tutorials for patrons and staff
- [ ] Build FAQ knowledge base
- [ ] Create release notes system
- [ ] Implement feedback collection
- [ ] Build feature request voting system
- [ ] Create patron communication system (newsletters)

---

## Implementation Timeline

### Quick Reference

| Phase | Timeline | Priority | Key Deliverable |
|-------|----------|----------|-----------------|
| 1 | Weeks 1-8 | **CRITICAL** | Public website |
| 2 | Weeks 9-20 | **HIGH** | Mobile apps |
| 3 | Weeks 10-16 | **HIGH** | E-book integrations |
| 4 | Weeks 12-18 | **CRITICAL** | Performance at scale |
| 5 | Weeks 15-24 | **MEDIUM** | Multi-tenant support |
| 6 | Weeks 16-22 | **MEDIUM** | CMS for staff |
| 7 | Weeks 18-26 | **MEDIUM** | Analytics & insights |
| 8 | Weeks 18-24 | **HIGH** | Multi-branch workflows |

### Parallel Workstreams
- **Weeks 1-8:** Phase 1 (Primary focus)
- **Weeks 9-12:** Phase 1 (finalize) + Phase 2 (start) + Phase 3 (start) + Phase 4 (start)
- **Weeks 13-18:** Phase 2 (continue) + Phase 3 (finalize) + Phase 4 (finalize) + Phase 5 (start) + Phase 8 (start)
- **Weeks 19-26:** Phase 2 (finalize) + Phase 5 (continue) + Phase 6 (execute) + Phase 7 (execute) + Phase 8 (finalize)

---

## Resource Requirements

### Team Size (Recommended)
- **Frontend:** 3-4 developers (public site + mobile)
- **Backend:** 2-3 developers (APIs, integrations, performance)
- **DevOps/Infrastructure:** 1-2 engineers
- **QA/Testing:** 1-2 engineers
- **Product Manager:** 1
- **Designer/UX:** 1
- **Total:** 8-12 people

### Technology Stack Summary
- **Frontend:** React, Vite, Tailwind CSS, React Router
- **Mobile:** React Native or Flutter
- **Backend:** FastAPI, PostgreSQL, Redis
- **DevOps:** Docker, Kubernetes, GitHub Actions
- **Analytics:** Python, scikit-learn or TensorFlow
- **Monitoring:** Sentry, Prometheus, Grafana
- **CMS:** Custom headless CMS (Python/FastAPI + React)

---

## Success Metrics

By end of roadmap execution:

- [ ] **Public website:** 100K+ monthly visitors
- [ ] **Mobile app:** 10K+ downloads, 4.5+ app store rating
- [ ] **E-content integrations:** 500K+ items from OverDrive, Hoopla, etc
- [ ] **Performance:** <200ms p95 latency at 5K concurrent users
- [ ] **Uptime:** 99.9% availability
- [ ] **Accessibility:** 100% WCAG 2.1 AA compliance
- [ ] **Test coverage:** 80%+ critical paths
- [ ] **Analytics:** Weekly insights delivered to leadership
- [ ] **Multi-branch:** Support for 50+ branches without degradation
- [ ] **User adoption:** 80%+ of patron base on public site/mobile

---

## Document Version
- **Created:** 2026-01-31
- **Last Updated:** 2026-01-31
- **Status:** Active Planning
- **Maintainer:** LSC Development Team
