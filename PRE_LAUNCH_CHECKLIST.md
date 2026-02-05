<!--
Title: Pre-Launch Checklist
Purpose: Pre-launch verification and validation checklist
Owner: Operations Team
Last-Reviewed: 2026-02-05
Status: current
Category: deployment
-->

# LSC Pre-Launch Analysis Checklist

A comprehensive checklist of Claude Code prompts to run before go-live. Organized by priority phase.

---

## How to Use This Checklist

1. Copy each prompt into Claude Code
2. Review the findings and fix critical issues
3. Check off completed items
4. Move to the next phase once current phase is clear

**Estimated Timeline:**
- Phase 1-2: Week 1 (Critical blockers + Core functionality)
- Phase 3-4: Week 2 (Reliability + Accessibility)
- Phase 5-6: Week 3 (Performance + Operations)
- Phase 7-8: Week 4 (Testing + UI Polish)
- Phase 9-10: Week 5 (Staff features + Extended)

---

## Phase 1: Critical Blockers (Run First)

*Security and data issues that could cause serious harm. These are launch blockers.*

### 1.1 Security

- [ ] **Security Audit**
  ```
  Audit this codebase for security vulnerabilities. Check for:
  - SQL injection risks in database queries
  - XSS vulnerabilities in the React frontend
  - Hardcoded secrets or API keys
  - Insecure JWT configuration
  - Missing input sanitization
  - CORS misconfiguration
  - Rate limiting gaps on sensitive endpoints
  Provide specific file locations and remediation steps.
  ```

- [ ] **Authentication & Authorization Review**
  ```
  Review the authentication and authorization system for completeness:
  - Are all protected endpoints properly decorated with auth requirements?
  - Is role-based access control (RBAC) consistently enforced across patron, staff, admin roles?
  - Check for privilege escalation vulnerabilities
  - Verify token refresh and blacklisting logic
  - Ensure password reset flow is secure
  List any endpoints that may be missing proper authorization checks.
  ```

- [ ] **Secrets & Credential Management**
  ```
  Audit secrets handling:
  - Are all secrets stored in environment variables, not code?
  - Check for .env files that might be committed
  - Verify API keys are scoped with minimal permissions
  - Look for secrets in Docker build layers
  - Ensure database credentials are rotatable
  - Check that JWT secrets are strong and unique per environment
  ```

- [ ] **SSL/TLS & Transport Security**
  ```
  Audit transport security configuration:
  - Are SSL certificates valid and auto-renewing?
  - Check for TLS 1.2+ enforcement (no legacy protocols)
  - Verify HSTS headers are configured
  - Look for certificate chain completeness
  - Ensure internal service communication is encrypted
  - Check for certificate expiration monitoring
  ```

- [ ] **Security Headers & CSP**
  ```
  Review HTTP security headers:
  - Is Content-Security-Policy configured and tested?
  - Check for X-Frame-Options to prevent clickjacking
  - Verify X-Content-Type-Options is set
  - Look for Referrer-Policy configuration
  - Ensure Permissions-Policy restricts unnecessary APIs
  - Check that headers don't break legitimate functionality
  ```

### 1.2 Data & Compliance

- [ ] **Data Privacy & Compliance**
  ```
  Review the codebase for data privacy and compliance readiness:
  - Is patron PII properly protected and encrypted at rest?
  - Check for COPPA compliance with child patron accounts
  - Verify data retention policies are implemented
  - Look for GDPR-style data export/deletion capabilities
  - Ensure reading history privacy controls exist
  - Check that sensitive data isn't exposed in API responses or logs
  ```

- [ ] **CIPA Compliance**
  ```
  Review CIPA compliance requirements:
  - Is content filtering implemented for public computers?
  - Check for internet use policy acknowledgment
  - Verify minor vs adult access distinctions
  - Look for filtering bypass procedures for staff
  - Ensure usage logging meets E-rate requirements
  - Check that required signage/notices are generated
  ```

- [ ] **Database & Data Integrity**
  ```
  Analyze the database layer for production readiness:
  - Are there missing indexes that could cause slow queries?
  - Check for N+1 query issues in the SQLAlchemy models
  - Verify all foreign key constraints are properly defined
  - Look for potential race conditions in circulation (checkouts, holds)
  - Ensure Alembic migrations are complete and reversible
  - Check for orphaned records or cascade delete issues
  ```

- [ ] **Records Retention & Legal Holds**
  ```
  Review records management:
  - Is data automatically purged per retention schedule?
  - Check for legal hold functionality to preserve records
  - Verify circulation history retention is configurable
  - Look for FOIA/public records request handling
  - Ensure deleted data is actually removed (not soft-deleted forever)
  - Check for compliant data destruction procedures
  ```

### 1.3 Financial

- [ ] **Payment Processing**
  ```
  Review fine payment functionality:
  - Are online payments configured and tested?
  - Check for partial payment handling
  - Verify payment receipt generation
  - Look for refund and credit workflows
  - Ensure PCI compliance if handling cards
  - Check that payment reconciliation reports work
  ```

---

## Phase 2: Core Functionality (Must Work)

*Primary features that users expect to function correctly.*

### 2.1 Circulation

- [ ] **Circulation Policy Flexibility**
  ```
  Review circulation policy configurability:
  - Can loan periods be set per item type and patron type?
  - Check fine rates are configurable per material type
  - Verify renewal limits and hold limits are adjustable
  - Look for grace period configuration options
  - Ensure checkout blocks can be overridden by staff
  - Check that policies can differ by branch location
  ```

- [ ] **Collection & Inventory Management**
  ```
  Audit collection management capabilities:
  - Is inventory/weeding workflow complete?
  - Check for missing/lost item processing flows
  - Verify item status transitions are all valid
  - Look for damaged item handling procedures
  - Ensure item transfer between branches works
  - Check that collection statistics are accurate
  ```

- [ ] **Checkout & Self-Service Flow**
  ```
  Review the self-checkout experience:
  - Is the flow intuitive without staff assistance?
  - Check for clear progress indicators (step 1 of 3)
  - Verify barcode scanning feedback is immediate
  - Look for timeout warnings before session expires
  - Ensure receipt/confirmation is clear
  - Check for accessibility in kiosk mode
  ```

### 2.2 User Experience

- [ ] **User Journey Completeness**
  ```
  Trace critical user journeys for completeness:
  - New patron registration through first checkout - any gaps?
  - Staff onboarding and permissions assignment flow
  - Lost card replacement and account recovery process
  - Interlibrary loan request lifecycle
  - Fine dispute and waiver workflow
  - Reading program enrollment to certificate completion
  Identify any dead ends or missing transitions.
  ```

- [ ] **Patron Lookup & Management**
  ```
  Audit patron management interface:
  - Is patron search comprehensive (name, barcode, email)?
  - Check for quick view of patron status and alerts
  - Verify account notes are visible and editable
  - Look for linked accounts (family) display
  - Ensure activity history is accessible
  - Check for photo display if used
  ```

- [ ] **Staff Circulation Desk UI**
  ```
  Audit the circ desk interface for efficiency:
  - Can common tasks be done with minimal clicks?
  - Check for keyboard shortcuts on frequent actions
  - Verify patron lookup is fast and accurate
  - Look for clear alerts on blocked/flagged accounts
  - Ensure checkout/checkin feedback is immediate
  - Check that the interface works on various screen sizes
  ```

### 2.3 Discovery

- [ ] **Catalog Search Results UX**
  ```
  Review search results page:
  - Are results scannable with clear title/author/availability?
  - Check for useful filters (format, location, availability)
  - Verify faceted search updates results smoothly
  - Look for sort options (relevance, date, title)
  - Ensure cover images load gracefully with fallbacks
  - Check that "no results" offers helpful suggestions
  ```

- [ ] **Search & Discovery Functionality**
  ```
  Review the catalog search and discovery features:
  - Is full-text search properly indexed and performant?
  - Check for search injection vulnerabilities
  - Verify fuzzy matching and typo tolerance work correctly
  - Look for missing filters (format, availability, location, audience)
  - Ensure search results are properly ranked by relevance
  - Check that pgvector similarity search is optimized
  ```

### 2.4 Communications

- [ ] **Email & Notification System**
  ```
  Analyze the notification system for reliability:
  - Are overdue notices, hold notifications, and reminders implemented?
  - Check email templates for broken links or missing variables
  - Verify SendGrid integration handles failures gracefully
  - Look for notification preferences/opt-out functionality
  - Ensure email queue doesn't block main request handling
  - Check for duplicate notification prevention
  ```

- [ ] **Account Lifecycle Edge Cases**
  ```
  Review patron account edge cases:
  - What happens when a card expires mid-checkout?
  - Check blocked/suspended account behavior
  - Verify child-to-adult account transitions
  - Look for deceased patron handling procedures
  - Ensure merged duplicate accounts work correctly
  - Check patron deletion with outstanding fines/items
  ```

---

## Phase 3: Reliability & Error Handling

*System doesn't break under real-world conditions.*

### 3.1 Error Handling

- [ ] **Error Handling & Edge Cases**
  ```
  Review error handling across the application:
  - Are all API endpoints returning consistent error responses?
  - Check for unhandled exceptions that could crash the server
  - Verify graceful degradation when Redis is unavailable
  - Look for edge cases in circulation logic (overdue items, lost items, max holds)
  - Ensure file upload errors are handled properly
  - Check for timeout handling on external service calls
  ```

- [ ] **500 Error Page**
  ```
  Audit server error page:
  - Is there a user-friendly 500 error page?
  - Check for "try again" or "contact support" options
  - Verify error ID is displayed for support reference
  - Look for avoidance of technical jargon
  - Ensure the page works even if JS fails
  - Check for automatic error reporting integration
  ```

- [ ] **404 Page Design**
  ```
  Review the 404 not found page:
  - Is the 404 page helpful and branded?
  - Check for search functionality on 404 page
  - Verify popular links are suggested
  - Look for a clear way to return home
  - Ensure 404 page doesn't look broken/scary
  - Check that 404 is returned for missing routes
  ```

### 3.2 Concurrency

- [ ] **Concurrent Operations & Race Conditions**
  ```
  Identify race conditions and concurrency issues:
  - Can two patrons place a hold on the last available copy simultaneously?
  - Check for double-checkout vulnerabilities
  - Verify fine calculations handle concurrent payments
  - Look for inventory count inconsistencies under load
  - Ensure optimistic locking is used where needed
  - Check background job idempotency
  ```

- [ ] **Boundary Conditions**
  ```
  Test boundary conditions throughout the system:
  - What happens when a patron hits max checkout limit?
  - Check behavior at max holds, max renewals
  - Verify fine calculations at maximum amounts
  - Look for integer overflow in counts or amounts
  - Ensure empty states are handled (no results, no history)
  - Check very long titles, names, or descriptions
  ```

- [ ] **Time & Date Edge Cases**
  ```
  Review time-sensitive logic for correctness:
  - How are library closures handled for due dates?
  - Check timezone handling for multi-branch systems
  - Verify leap year and DST transitions
  - Look for midnight boundary issues in overdue calculations
  - Ensure hold expiration works correctly
  - Check that scheduled events span timezone changes properly
  ```

### 3.3 Resilience

- [ ] **Third-Party Integration Resilience**
  ```
  Review external service integrations for resilience:
  - What happens if Sentry is unreachable?
  - Check timeout settings on all external API calls
  - Verify circuit breaker patterns for failing services
  - Look for proper retry logic with exponential backoff
  - Ensure the app starts even if optional services are down
  - Check for fallback behavior when Redis is unavailable
  ```

- [ ] **Graceful Degradation & Feature Flags**
  ```
  Review system behavior under partial failures:
  - Does the app work if the learning module is down?
  - Can patrons still check out if recommendations fail?
  - Is there a maintenance mode for planned downtime?
  - Check for feature flags to disable problematic features quickly
  - Verify the app handles database connection pool exhaustion
  - Ensure static pages work even if the API is unavailable
  ```

- [ ] **Network & Offline Resilience**
  ```
  Check behavior under poor network conditions:
  - Does the frontend handle API timeouts gracefully?
  - Check for retry logic on failed requests
  - Verify no data loss on connection drops during forms
  - Look for offline mode capabilities for circ desk
  - Ensure large downloads can resume
  - Check WebSocket reconnection handling if used
  ```

### 3.4 Sessions

- [ ] **Session Timeout UI**
  ```
  Review session expiration handling:
  - Is there a warning before session expires?
  - Check for "extend session" option in the modal
  - Verify work-in-progress isn't lost on timeout
  - Look for clear messaging about why logout happened
  - Ensure redirect to login preserves intended destination
  - Check for idle detection accuracy
  ```

- [ ] **Session & State Management**
  ```
  Review session and state handling:
  - How are active sessions tracked and limited?
  - Check for session fixation vulnerabilities
  - Verify logout properly invalidates all tokens
  - Look for stale state issues in React components
  - Ensure "remember me" functionality is secure
  - Check concurrent session limits per patron
  ```

- [ ] **Database Maintenance & Health**
  ```
  Audit database operational readiness:
  - Are VACUUM and ANALYZE scheduled for PostgreSQL?
  - Check for table bloat and dead tuple accumulation
  - Verify connection pool monitoring is in place
  - Look for slow query logging configuration
  - Ensure database size monitoring and alerts exist
  - Check for replication lag monitoring if using replicas
  ```

---

## Phase 4: Accessibility & Compliance

*Legal requirements and inclusive design.*

### 4.1 Core Accessibility

- [ ] **Accessibility Deep Dive**
  ```
  Perform a comprehensive accessibility audit:
  - Run axe-core on all major pages and list violations
  - Check keyboard navigation through complete workflows
  - Verify screen reader announcements for dynamic content
  - Look for missing alt text on images and icons
  - Ensure color contrast meets WCAG 2.1 AA standards
  - Check focus indicators are visible and consistent
  - Verify ARIA live regions for status updates
  ```

- [ ] **Mobile & Responsive Experience**
  ```
  Audit mobile experience for patron use:
  - Test all critical flows on 320px viewport width
  - Check for touch targets that are too small (<44px)
  - Verify horizontal scrolling doesn't occur
  - Look for modals/dropdowns that break on mobile
  - Ensure barcode scanning works on mobile browsers
  - Check that tables are responsive or horizontally scrollable
  ```

- [ ] **High Contrast Mode**
  ```
  Review high contrast accessibility:
  - Does the UI work with Windows High Contrast mode?
  - Check for focus indicators visible in all modes
  - Verify borders/outlines don't disappear
  - Look for information conveyed only by color
  - Ensure forced-colors media query is handled
  - Check that custom themes don't break accessibility
  ```

- [ ] **Keyboard Navigation**
  ```
  Test keyboard-only navigation:
  - Can all interactive elements be reached with Tab?
  - Check for logical tab order on all pages
  - Verify skip links exist for main content
  - Look for keyboard traps (can't escape with keyboard)
  - Ensure custom components are keyboard accessible
  - Check that dropdown menus work with arrow keys
  ```

- [ ] **Screen Reader Testing**
  ```
  Audit screen reader experience:
  - Test with NVDA, VoiceOver, or JAWS on key flows
  - Check that form labels are properly associated
  - Verify error messages are announced
  - Look for meaningful link text (not "click here")
  - Ensure tables have proper headers
  - Check that dynamic content updates are announced
  ```

### 4.2 Specific Accessibility

- [ ] **Focus States & Indicators**
  ```
  Review focus visibility:
  - Are focus rings visible on all interactive elements?
  - Check for custom focus styles that may be insufficient
  - Verify focus is not suppressed with outline: none
  - Look for focus management after modal close
  - Ensure focus moves logically after dynamic updates
  - Check that focus color has sufficient contrast
  ```

- [ ] **Touch Targets**
  ```
  Audit touch target sizes:
  - Are all buttons/links at least 44x44 pixels?
  - Check spacing between adjacent touch targets
  - Verify icon buttons have adequate hit areas
  - Look for links too close together in lists
  - Ensure form inputs are easy to tap
  - Check mobile navigation touch targets
  ```

- [ ] **Print Stylesheet**
  ```
  Audit print styles for library needs:
  - Do patron receipts print cleanly?
  - Check for unnecessary elements hidden in print
  - Verify colors convert well to black and white
  - Look for page break handling on long content
  - Ensure URLs are displayed for printed links
  - Check that barcodes print at scannable quality
  ```

### 4.3 Compliance

- [ ] **Child & Family Account Safety**
  ```
  Review child account protections:
  - Are child reading histories hidden from public view?
  - Check that children can't access age-inappropriate content
  - Verify parental/guardian linking works correctly
  - Look for COPPA-required consent mechanisms
  - Ensure child accounts have appropriate feature restrictions
  - Check that staff can identify child accounts clearly
  ```

- [ ] **State Library Regulations**
  ```
  Audit state-specific compliance:
  - Are patron confidentiality laws enforced (varies by state)?
  - Check for required data retention periods
  - Verify law enforcement request procedures exist
  - Look for mandated accessibility requirements
  - Ensure required statistical reporting is available
  - Check for state ID verification requirements
  ```

---

## Phase 5: Performance & Scalability

*System performs well under load.*

### 5.1 Backend Performance

- [ ] **Performance & Scalability**
  ```
  Identify performance bottlenecks and scalability concerns:
  - Look for expensive queries that could slow down under load
  - Check for missing database connection pool limits
  - Identify endpoints that fetch too much data without pagination
  - Review caching strategy - what should be cached but isn't?
  - Look for blocking operations in async code
  - Check if background jobs are properly offloaded from request handlers
  ```

- [ ] **Database Indexes & N+1 Queries**
  ```
  Analyze database query performance:
  - Are there missing indexes on frequently queried columns?
  - Check for N+1 query patterns in list endpoints
  - Verify composite indexes exist for common filters
  - Look for full table scans in slow query logs
  - Ensure foreign keys have corresponding indexes
  - Check for unused indexes that slow writes
  ```

- [ ] **Cache Invalidation Strategy**
  ```
  Analyze caching logic for correctness:
  - When catalog items are updated, is the cache invalidated?
  - Check for stale data issues after circulation events
  - Verify patron profile changes reflect immediately
  - Look for cache stampede risks on popular items
  - Ensure cache keys are properly namespaced
  - Check TTLs are appropriate for each data type
  ```

- [ ] **API Response Times**
  ```
  Audit API performance:
  - Are all endpoints responding under 200ms?
  - Check for slow endpoints that need optimization
  - Verify pagination prevents large payloads
  - Look for missing database indexes in slow queries
  - Ensure async operations don't block responses
  - Check for unnecessary data in responses
  ```

### 5.2 Infrastructure

- [ ] **Horizontal Scaling Readiness**
  ```
  Assess ability to scale horizontally:
  - Is session state externalized (Redis) not in-memory?
  - Check for sticky session requirements
  - Verify file uploads go to shared storage (S3, etc.)
  - Look for database connection pool limits per instance
  - Ensure scheduled jobs handle multi-instance correctly
  - Check for proper load balancer health checks
  ```

- [ ] **Resource & Cost Optimization**
  ```
  Review infrastructure for cost efficiency:
  - Are database queries using appropriate indexes?
  - Check for oversized Docker images that slow deploys
  - Verify Redis memory limits are configured
  - Look for unnecessary data retention bloating storage
  - Ensure connection pools are sized appropriately
  - Check for runaway logging that fills disk space
  ```

- [ ] **Background Jobs Performance**
  ```
  Audit background job efficiency:
  - Are long-running jobs broken into smaller chunks?
  - Check for jobs that block other jobs
  - Verify job queues don't back up under load
  - Look for memory leaks in recurring jobs
  - Ensure failed jobs retry with backoff
  - Check for job monitoring and alerting
  ```

### 5.3 Frontend Performance

- [ ] **Loading States & Perceived Performance**
  ```
  Audit loading and transition states:
  - Do all async operations show loading indicators?
  - Check for jarring layout shifts when data loads
  - Verify skeleton screens on key pages (catalog, patron dashboard)
  - Look for operations that appear "stuck" with no feedback
  - Ensure optimistic updates are used where appropriate
  - Check timeout messaging for slow operations
  ```

- [ ] **Bundle Size & Tree Shaking**
  ```
  Analyze frontend bundle:
  - What is the total bundle size?
  - Check for large dependencies that could be replaced
  - Verify tree shaking is working correctly
  - Look for duplicate dependencies
  - Ensure code splitting is implemented
  - Check for unused exports increasing bundle size
  ```

- [ ] **Lazy Loading & Code Splitting**
  ```
  Review code splitting strategy:
  - Are routes lazy loaded appropriately?
  - Check for large components that should be split
  - Verify images use lazy loading
  - Look for above-the-fold content loading first
  - Ensure dynamic imports are used for heavy features
  - Check that chunks are reasonably sized
  ```

---

## Phase 6: Operations & Deployment

*Ready for production operations.*

### 6.1 Configuration

- [ ] **Environment & Configuration**
  ```
  Review the configuration and environment setup:
  - Are all required environment variables documented?
  - Check for missing default values that could cause startup failures
  - Verify production vs development settings are properly separated
  - Look for debug mode flags that shouldn't be in production
  - Ensure database connection pooling is configured for production load
  - Check Docker/deployment configs for production best practices
  ```

- [ ] **Health Check Endpoints**
  ```
  Review health check implementation:
  - Do health endpoints check all critical dependencies?
  - Check for separate liveness vs readiness probes
  - Verify database connectivity is checked
  - Look for Redis connectivity verification
  - Ensure health checks are fast (under 1 second)
  - Check that failed health checks trigger alerts
  ```

### 6.2 Deployment

- [ ] **Deployment Pipeline Review**
  ```
  Analyze CI/CD pipeline for production readiness:
  - Are all tests running in the pipeline?
  - Check for missing linting or security scanning steps
  - Verify database migrations run automatically
  - Look for proper staging/production environment separation
  - Ensure rollback procedures are documented and tested
  - Check that secrets aren't exposed in build logs
  ```

- [ ] **Blue/Green & Canary Deployments**
  ```
  Review deployment strategies:
  - Can the system run two versions simultaneously?
  - Check for database migration backward compatibility
  - Verify feature flags enable gradual rollouts
  - Look for traffic splitting capability
  - Ensure quick rollback procedures exist
  - Check for deployment health verification automation
  ```

- [ ] **Maintenance Mode Page**
  ```
  Audit maintenance page:
  - Is there a branded maintenance page?
  - Check for estimated return time display
  - Verify alternative contact methods are shown
  - Look for auto-refresh or "check again" button
  - Ensure the page is static (no API dependency)
  - Check that scheduled maintenance shows advance notice
  ```

### 6.3 Monitoring

- [ ] **Logging, Monitoring & Observability**
  ```
  Evaluate logging and monitoring setup for production debugging:
  - Is structured logging implemented consistently?
  - Are critical operations (auth, payments, circulation) properly logged?
  - Check Sentry integration is capturing errors correctly
  - Verify health check endpoints exist and are comprehensive
  - Look for missing audit trails on sensitive operations
  - Ensure PII is not being logged inappropriately
  ```

- [ ] **Log Management & Rotation**
  ```
  Review logging infrastructure:
  - Is log rotation configured to prevent disk fill?
  - Check for centralized log aggregation (ELK, CloudWatch, etc.)
  - Verify log levels are appropriate for production
  - Look for sensitive data leaking into logs
  - Ensure logs are retained for compliance requirements
  - Check for log-based alerting on errors
  ```

- [ ] **Alerting & On-Call Readiness**
  ```
  Review alerting configuration:
  - Are alerts configured for critical failures?
  - Check for error rate threshold alerts
  - Verify response time degradation alerts
  - Look for disk space and memory alerts
  - Ensure on-call rotation is documented
  - Check for alert fatigue (too many non-actionable alerts)
  ```

### 6.4 Backup & Recovery

- [ ] **Backup & Disaster Recovery**
  ```
  Evaluate disaster recovery readiness:
  - Is database backup strategy documented and tested?
  - Check for data that exists only in Redis without persistence
  - Verify uploaded files (patron photos, documents) are backed up
  - Look for single points of failure in the architecture
  - Ensure database migrations can be rolled back
  - Check if there's a documented recovery procedure
  ```

- [ ] **Scheduled Jobs & Background Tasks**
  ```
  Review all scheduled jobs and background tasks:
  - List all APScheduler jobs and their schedules
  - Check for jobs that could overlap if they run long
  - Verify overdue fine calculation runs at correct intervals
  - Look for jobs missing error handling or retry logic
  - Ensure jobs have proper locking for multi-instance deployments
  - Check that job failures are logged and alerted
  ```

---

## Phase 7: Testing & Quality

*Confidence in code quality.*

### 7.1 Test Coverage

- [ ] **Testing Coverage Gaps**
  ```
  Analyze the test suite for critical gaps:
  - Which critical paths (checkout, returns, fines, auth) lack test coverage?
  - Are there integration tests for the full circulation workflow?
  - Check for missing edge case tests in payment/fine calculation
  - Verify E2E tests cover main user journeys
  - Look for untested error scenarios
  - Identify any critical modules with 0% test coverage
  ```

- [ ] **API Completeness & Contract Validation**
  ```
  Validate the API layer for production:
  - Are all Pydantic schemas complete with proper validation?
  - Check for missing required fields in request/response models
  - Verify pagination is implemented consistently across list endpoints
  - Look for inconsistent naming conventions in endpoints
  - Ensure all endpoints have proper HTTP status codes
  - Check OpenAPI documentation is accurate and complete
  ```

- [ ] **Visual Regression Testing**
  ```
  Review visual testing coverage:
  - Is visual regression testing in place?
  - Check for screenshot comparisons on key pages
  - Verify responsive breakpoints are tested
  - Look for dark mode visual tests if applicable
  - Ensure CI fails on unexpected visual changes
  - Check for cross-browser visual testing
  ```

### 7.2 Code Quality

- [ ] **Code Quality & Technical Debt**
  ```
  Analyze codebase health:
  - Run static analysis and report on code smells
  - Check for TODO/FIXME/HACK comments that need addressing
  - Verify consistent code formatting (prettier, black)
  - Look for duplicated code that should be abstracted
  - Ensure no circular dependencies exist
  - Check for overly complex functions (cyclomatic complexity)
  ```

- [ ] **Dependency & Supply Chain Audit**
  ```
  Audit all project dependencies for production safety:
  - Check for outdated packages with known vulnerabilities (npm audit, pip-audit)
  - Identify deprecated dependencies that need replacement
  - Look for packages that are unmaintained or abandoned
  - Find duplicate dependencies that bloat the bundle
  - Check for license compatibility issues
  - Identify dependencies that should be pinned to specific versions
  ```

### 7.3 Data & Migration

- [ ] **Data Import Validation**
  ```
  Review bulk import functionality:
  - Are MARC record imports validated before processing?
  - Check for duplicate detection on imports
  - Verify patron batch import handles errors gracefully
  - Look for import preview/dry-run capability
  - Ensure import logs capture all issues
  - Check for rollback capability on failed imports
  ```

- [ ] **Legacy System Migration**
  ```
  Assess data migration readiness:
  - Is there a migration plan from the legacy ILS?
  - Check for data mapping documentation
  - Verify patron data import validation
  - Look for circulation history migration
  - Ensure item barcode compatibility
  - Check for parallel running / cutover strategy
  ```

- [ ] **Data Export & Portability**
  ```
  Audit data export capabilities:
  - Can all patron data be exported (GDPR portability)?
  - Check for full catalog export functionality
  - Verify circulation statistics are exportable
  - Look for standard format exports (MARC, CSV)
  - Ensure exports work for large datasets
  - Check that exports respect permission boundaries
  ```

### 7.4 Developer Experience

- [ ] **Local Development Environment**
  ```
  Review developer setup experience:
  - Does the README provide complete setup instructions?
  - Check for Docker Compose local development setup
  - Verify database seeding with realistic test data
  - Look for environment variable documentation
  - Ensure hot reload works for frontend and backend
  - Check that tests run easily locally
  ```

- [ ] **API Documentation & Developer Portal**
  ```
  Review API documentation completeness:
  - Is OpenAPI/Swagger documentation complete and accurate?
  - Check for example requests and responses
  - Verify error response documentation
  - Look for authentication documentation
  - Ensure rate limit documentation exists
  - Check for SDK or client library availability
  ```

---

## Phase 8: UI/UX Polish

*Refined user experience.*

### 8.1 Design System

- [ ] **Design System Audit**
  ```
  Review the design system for consistency:
  - Are colors, spacing, and typography using design tokens?
  - Check for hardcoded values that should use CSS variables
  - Verify component usage is consistent across pages
  - Look for one-off styles that deviate from the system
  - Ensure Tailwind classes follow established patterns
  - Check that the design system is documented
  ```

- [ ] **Component Library Health**
  ```
  Audit the React component library:
  - Are components properly abstracted and reusable?
  - Check for prop consistency across similar components
  - Verify components have proper TypeScript interfaces
  - Look for components that duplicate functionality
  - Ensure components handle all states (loading, error, empty)
  - Check for Storybook or similar documentation
  ```

- [ ] **Visual Hierarchy & Typography**
  ```
  Review typography and visual hierarchy:
  - Is there a clear heading hierarchy (h1-h6)?
  - Check for consistent font sizes and line heights
  - Verify adequate contrast for all text sizes
  - Look for orphaned headings or inconsistent spacing
  - Ensure body text is readable (16px+ on mobile)
  - Check that links are visually distinct from text
  ```

- [ ] **Iconography Consistency**
  ```
  Review icon usage:
  - Is there a consistent icon set (Heroicons, Lucide, etc.)?
  - Check for icons used inconsistently for same concept
  - Verify icons have proper sizing and alignment
  - Look for icons missing accessible labels
  - Ensure icon colors meet contrast requirements
  - Check that icons scale properly at different sizes
  ```

### 8.2 Interaction Patterns

- [ ] **Button & Action Consistency**
  ```
  Audit buttons and interactive elements:
  - Is there a clear primary/secondary/tertiary button hierarchy?
  - Check for consistent button sizing and padding
  - Verify destructive actions use appropriate styling (red)
  - Look for icon-only buttons missing accessible labels
  - Ensure disabled states are visually distinct
  - Check that button loading states prevent double-clicks
  ```

- [ ] **Navigation & Wayfinding**
  ```
  Review navigation patterns:
  - Is the main navigation clear and consistent?
  - Check for breadcrumbs on deep pages
  - Verify active/current page indicators work
  - Look for dead ends without back navigation
  - Ensure mobile navigation is usable (hamburger menu)
  - Check that navigation highlights user's current location
  ```

- [ ] **Modal & Dialog UX**
  ```
  Audit modal and dialog patterns:
  - Do modals trap focus correctly?
  - Check for escape key to close functionality
  - Verify modals don't stack on top of each other
  - Look for modals that are too tall for mobile screens
  - Ensure confirmation dialogs have clear actions
  - Check that backdrop clicks behave consistently
  ```

- [ ] **Toast & Notification UX**
  ```
  Review notification patterns:
  - Are success/error toasts consistent in style?
  - Check for appropriate toast duration (not too fast)
  - Verify toasts don't block important UI elements
  - Look for toasts that stack properly when multiple fire
  - Ensure toasts are announced to screen readers
  - Check for dismiss functionality on persistent notifications
  ```

### 8.3 Data Display

- [ ] **Table & List Design**
  ```
  Audit data table patterns:
  - Are tables responsive (scroll or reflow on mobile)?
  - Check for consistent column alignment
  - Verify sortable columns have clear indicators
  - Look for row hover/selection states
  - Ensure pagination controls are intuitive
  - Check that empty tables show helpful messages
  ```

- [ ] **Card & Grid Layouts**
  ```
  Review card-based layouts:
  - Are card sizes and spacing consistent?
  - Check for proper image aspect ratio handling
  - Verify cards have appropriate hover/focus states
  - Look for truncation on long titles/descriptions
  - Ensure card actions are easily discoverable
  - Check that grids reflow properly at breakpoints
  ```

- [ ] **Data Visualization & Charts**
  ```
  Audit charts and visual data:
  - Are chart colors accessible (not just color-coded)?
  - Check for proper axis labels and legends
  - Verify charts are responsive and don't break on mobile
  - Look for tooltips on data points
  - Ensure alternative text/tables for screen readers
  - Check that charts handle zero/empty data gracefully
  ```

### 8.4 States & Feedback

- [ ] **Empty States**
  ```
  Review empty state designs:
  - Do all lists/tables have meaningful empty states?
  - Check for helpful calls-to-action in empty states
  - Verify empty states have appropriate illustrations/icons
  - Look for search results that say "no results" helpfully
  - Ensure first-time user experiences guide action
  - Check that empty states don't look like errors
  ```

- [ ] **Error State UI**
  ```
  Audit error state handling:
  - Are inline field errors clearly visible?
  - Check for helpful error messages (not just "Error")
  - Verify form errors scroll to the first issue
  - Look for page-level error states (500, 404)
  - Ensure errors don't lose user's entered data
  - Check that retry actions are obvious after errors
  ```

- [ ] **Skeleton & Loading States**
  ```
  Review loading state patterns:
  - Do all async sections have skeleton loaders?
  - Check that skeletons match the content they replace
  - Verify loading spinners have accessible labels
  - Look for jarring layout shifts when content loads
  - Ensure loading states timeout with error messages
  - Check for progress indicators on long operations
  ```

### 8.5 Forms & Input

- [ ] **Form Validation & UX**
  ```
  Review form handling across the application:
  - Is validation consistent between frontend and backend?
  - Check for clear error messages on all form fields
  - Verify required fields are marked consistently
  - Look for forms that lose data on validation failure
  - Ensure date pickers handle edge cases (leap years, timezones)
  - Check that long forms have proper save/draft functionality
  ```

- [ ] **Microcopy & Labels**
  ```
  Audit UI text and labels:
  - Are button labels action-oriented ("Save Changes" not "Submit")?
  - Check for jargon that patrons won't understand
  - Verify placeholder text is helpful, not redundant
  - Look for inconsistent terminology (patron vs user vs member)
  - Ensure error messages are human-readable
  - Check for proper capitalization (sentence vs title case)
  ```

- [ ] **Dark Mode Implementation**
  ```
  Audit dark mode support:
  - Is dark mode fully implemented across all pages?
  - Check for hardcoded colors that don't adapt
  - Verify images/icons work on dark backgrounds
  - Look for contrast issues specific to dark mode
  - Ensure user preference is persisted correctly
  - Check for system preference detection (prefers-color-scheme)
  ```

---

## Phase 9: Staff & Admin Features

*Back-office functionality.*

### 9.1 Staff Tools

- [ ] **Staff Dashboard Design**
  ```
  Review staff dashboard effectiveness:
  - Are key metrics visible at a glance?
  - Check for actionable alerts (holds to pull, overdues)
  - Verify quick actions are prominently placed
  - Look for data freshness indicators
  - Ensure role-appropriate content is shown
  - Check for customizable dashboard widgets
  ```

- [ ] **Staff Workflow Efficiency**
  ```
  Review staff-facing features for usability:
  - Is the circulation desk interface optimized for speed?
  - Check for keyboard shortcuts on repetitive actions
  - Verify batch processing for common tasks (checkin, notices)
  - Look for patron lookup speed and accuracy
  - Ensure staff dashboard shows actionable information
  - Check that common overrides don't require too many clicks
  ```

- [ ] **Catalog Management UI**
  ```
  Review cataloging interface:
  - Is MARC editor functional and usable?
  - Check for copy/paste from external sources
  - Verify item status updates are straightforward
  - Look for bulk editing capabilities
  - Ensure cover image upload is smooth
  - Check for duplicate detection when adding items
  ```

### 9.2 Patron Management

- [ ] **Patron Dashboard UX**
  ```
  Audit the patron dashboard experience:
  - Is the most important info visible immediately?
  - Check for clear display of checked out items and due dates
  - Verify holds queue position is prominently shown
  - Look for overdue/fine alerts that stand out
  - Ensure quick actions (renew, cancel hold) are accessible
  - Check that reading history is easy to browse
  ```

- [ ] **Audit Trail & History**
  ```
  Review audit logging for accountability:
  - Are all patron record changes tracked with who/when?
  - Check for fine waiver and adjustment audit trails
  - Verify staff actions on patron accounts are logged
  - Look for circulation history retention policies
  - Ensure sensitive operations (delete, bulk changes) are auditable
  - Check that audit logs can't be tampered with
  ```

### 9.3 Administration

- [ ] **Vendor & Acquisitions Workflow**
  ```
  Review acquisitions module completeness:
  - Is purchase order workflow complete?
  - Check budget tracking and encumbrance
  - Verify vendor management and communication
  - Look for receiving and invoicing flows
  - Ensure fund allocation and reporting works
  - Check for integration with selection lists
  ```

- [ ] **Board & Governance Features**
  ```
  Analyze board governance module:
  - Is meeting scheduling and agenda management complete?
  - Check voting and quorum tracking functionality
  - Verify minutes recording and approval workflow
  - Look for document management and version control
  - Ensure proper access controls for board materials
  - Check for public meeting notice compliance
  ```

- [ ] **Report Generation & Exports**
  ```
  Analyze reporting functionality:
  - Do large reports timeout or run out of memory?
  - Check for async report generation with download links
  - Verify CSV/Excel exports are properly formatted
  - Look for injection risks in exported data
  - Ensure reports respect permission boundaries
  - Check that date ranges are validated properly
  ```

- [ ] **Batch Operations & Bulk Actions**
  ```
  Review bulk operation capabilities:
  - Can staff check in multiple items at once?
  - Check for timeouts on large batch operations
  - Verify progress indicators on bulk imports
  - Look for partial failure handling (what if 50 of 100 succeed?)
  - Ensure bulk operations don't lock tables too long
  - Check that batch jobs can be cancelled mid-operation
  ```

- [ ] **Grant & Funding Tracking**
  ```
  Review grant management capabilities:
  - Can grants be tracked against expenditures?
  - Check for grant reporting functionality
  - Verify budget allocation by funding source
  - Look for grant deadline and milestone tracking
  - Ensure audit trail for grant-funded purchases
  - Check that grant statistics are exportable
  ```

---

## Phase 10: Extended Features

*Nice-to-have and advanced functionality.*

### 10.1 Digital Resources

- [ ] **Digital Collection Integration**
  ```
  Review digital/electronic resource handling:
  - Is integration with OverDrive, Libby, or similar platforms configured?
  - Check for e-book and audiobook availability display
  - Verify seamless authentication handoff to digital platforms
  - Look for unified search across physical and digital collections
  - Ensure digital checkout counts appear in patron history
  - Check for broken links to external digital resources
  ```

- [ ] **Streaming & Database Access**
  ```
  Audit database and streaming resource access:
  - Are proxy/authentication URLs configured correctly?
  - Check for EZproxy or OpenAthens integration
  - Verify remote access works for patrons off-site
  - Look for expired database subscriptions still listed
  - Ensure usage statistics are being collected
  - Check that access restrictions by patron type work
  ```

### 10.2 Specialized Services

- [ ] **Bookmobile Operations**
  ```
  Review bookmobile-specific functionality:
  - Does offline mode work for checkout/checkin?
  - Check for sync conflict resolution when reconnecting
  - Verify route and stop management features
  - Look for mobile-optimized staff interface
  - Ensure GPS/location tracking integration if used
  - Check that bookmobile inventory is tracked separately
  ```

- [ ] **Homebound Services**
  ```
  Audit homebound patron delivery features:
  - Is delivery scheduling and routing implemented?
  - Check for reading preference profiles
  - Verify volunteer/staff assignment for deliveries
  - Look for delivery confirmation tracking
  - Ensure special accommodation notes are visible
  - Check that delivery history is maintained
  ```

- [ ] **Room & Equipment Booking**
  ```
  Review reservation system functionality:
  - Can patrons book study rooms and meeting spaces?
  - Check for equipment lending (laptops, projectors, etc.)
  - Verify booking conflict prevention works
  - Look for no-show tracking and penalties
  - Ensure booking confirmations and reminders send
  - Check cancellation and modification policies work
  ```

- [ ] **Library of Things**
  ```
  Audit non-traditional lending items:
  - Are unique checkout rules for special items configured?
  - Check for equipment condition tracking
  - Verify deposit/hold requirements work
  - Look for specialized return instructions display
  - Ensure maintenance scheduling for equipment
  - Check that liability waivers are captured if required
  ```

- [ ] **Interlibrary Loan (ILL)**
  ```
  Review interlibrary loan functionality:
  - Is ILL request workflow complete?
  - Check for OCLC WorldShare or similar integration
  - Verify lending and borrowing tracking
  - Look for patron request limits and fees
  - Ensure ILL item return routing works
  - Check for overdue and recall handling on ILL items
  ```

### 10.3 Community

- [ ] **Reading Programs & Gamification**
  ```
  Audit reading program features:
  - Do badges and achievements award correctly?
  - Check for point calculation accuracy
  - Verify leaderboards don't expose private information
  - Look for certificate generation functionality
  - Ensure progress tracking persists correctly
  - Check that program enrollment/completion flows work
  ```

- [ ] **Event & Program Management**
  ```
  Review community events functionality:
  - Can staff create and manage library events?
  - Check event registration and capacity limits
  - Verify waitlist functionality works correctly
  - Look for calendar integration options (iCal export)
  - Ensure event reminders are sent appropriately
  - Check for recurring event support
  ```

- [ ] **Purchase Suggestions & Patron Requests**
  ```
  Review patron request system:
  - Can patrons suggest purchases easily?
  - Check for duplicate request detection
  - Verify staff review and approval workflow
  - Look for patron notification when item arrives
  - Ensure requests feed into acquisitions
  - Check that request statistics are tracked
  ```

### 10.4 Communications

- [ ] **SMS & Multi-Channel Notifications**
  ```
  Audit notification channel options:
  - Is SMS notification configured and working?
  - Check for patron channel preferences (email vs SMS vs both)
  - Verify character limits don't truncate important info
  - Look for opt-in/opt-out compliance
  - Ensure notification costs are tracked if applicable
  - Check for delivery failure handling
  ```

- [ ] **Newsletter & Marketing Integration**
  ```
  Review marketing communication features:
  - Is newsletter signup integrated with patron accounts?
  - Check for interest-based mailing lists
  - Verify unsubscribe functionality works
  - Look for new arrival alerts by category
  - Ensure GDPR/CAN-SPAM compliance
  - Check for integration with Mailchimp or similar
  ```

### 10.5 Advanced Features

- [ ] **Internationalization & Localization**
  ```
  Check i18n/l10n readiness:
  - Are all user-facing strings externalized for translation?
  - Check date/time formatting for locale awareness
  - Verify currency formatting for fine amounts
  - Look for hardcoded English text in the frontend
  - Ensure right-to-left (RTL) layout support if needed
  - Check that email templates support localization
  ```

- [ ] **Multi-Branch & Location Logic**
  ```
  Analyze multi-location functionality:
  - Can items be transferred between branches correctly?
  - Check hold pickup location changes
  - Verify inventory counts are branch-aware
  - Look for floating collection edge cases
  - Ensure staff permissions are branch-scoped properly
  - Check that reports can filter/aggregate by location
  ```

- [ ] **Real-Time Updates**
  ```
  Audit real-time functionality:
  - Do hold queues update without refresh?
  - Check for item availability live updates
  - Verify new notifications appear automatically
  - Look for visual indicators of new content
  - Ensure stale data warnings are shown
  - Check WebSocket/SSE reconnection handling
  ```

- [ ] **First-Time User Onboarding**
  ```
  Audit new user onboarding experience:
  - Is there a welcome flow for new patrons?
  - Check for feature highlights or tooltips
  - Verify the patron is guided to useful first actions
  - Look for progressive disclosure of advanced features
  - Ensure onboarding can be skipped and revisited
  - Check for staff onboarding/training mode
  ```

- [ ] **Library Protocol Integrations**
  ```
  Check library industry standard integrations:
  - Is SIP2 protocol implemented for self-checkout machines?
  - Verify MARC record import/export functionality
  - Check NCIP support for interlibrary loan
  - Look for ISBN/ISSN validation on catalog entries
  - Ensure call number sorting handles LC and Dewey correctly
  - Verify barcode format support (Codabar, Code 39, etc.)
  ```

---

## Summary Statistics

| Phase | Category | Prompts | Priority |
|-------|----------|---------|----------|
| 1 | Critical Blockers | 10 | 🚨 Run First |
| 2 | Core Functionality | 10 | 🔴 Must Work |
| 3 | Reliability | 12 | 🟠 High |
| 4 | Accessibility | 10 | 🟡 Required |
| 5 | Performance | 10 | 🟢 Important |
| 6 | Operations | 10 | 🔵 Important |
| 7 | Testing & Quality | 10 | 🟣 High |
| 8 | UI/UX Polish | 17 | ⚪ Medium |
| 9 | Staff Features | 10 | ⬜ Medium |
| 10 | Extended | 15 | 🔘 Lower |
| **Total** | | **114** | |

---

## Quick Start

Run these 5 prompts first for a rapid assessment:

1. **Security Audit** (Phase 1)
2. **User Journey Completeness** (Phase 2)
3. **Error Handling & Edge Cases** (Phase 3)
4. **Accessibility Deep Dive** (Phase 4)
5. **Testing Coverage Gaps** (Phase 7)

---

*Generated for LSC pre-launch review*
