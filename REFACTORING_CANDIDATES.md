# Top 5 Refactoring Candidates

Identified by scanning all source files in the project and analyzing code complexity, responsibility count, and structural issues.

## 1. `frontend/src/services/staff-api.ts` (3,684 lines)

**What it does:** Monolithic API client with 126 exported functions covering all staff operations (patrons, catalog, circulation, fines, lost/damaged, outreach, analytics).

**Key issues:**
- **CRITICAL: Duplicate file** exists at `frontend/src/api/domains/staff/staff-api.ts` with diverging content
- God-module pattern — 15+ feature domains in a single file
- 100+ type definitions mixed in with API functions
- No logical grouping of functions

**Refactoring strategy:**
- Eliminate the duplicate file immediately
- Split into domain-specific modules: `patrons.ts`, `catalog.ts`, `circulation.ts`, `fines.ts`, `lost-damaged.ts`, `outreach.ts`, `analytics.ts`, `staff-management.ts`
- Extract type definitions to `types/` directory
- Create a shared API client base with consistent error handling

---

## 2. `backend/app/services/unified_notification_service.py` (2,543 lines)

**What it does:** Consolidated notification service handling 7 business domains with 50+ notification types, including email templating, SMS, queue management, and preference handling.

**Key issues:**
- God-class pattern — 7 unrelated domains in one service
- Inline HTML email templates throughout the file
- Mixed abstraction levels (orchestration + formatting)
- Duplicated template patterns across notification types

**Refactoring strategy:**
- Extract domain-specific services: `CirculationNotificationService`, `EmergencyNotificationService`, `MakerspaceNotificationService`, `DeliveryNotificationService`, `AlertNotificationService`, `AuthorNotificationService`
- Create a `NotificationTemplateEngine` with external template files
- Separate delivery infrastructure (`NotificationQueue`, `NotificationDelivery`, `SMSDeliveryService`)
- Replace monolithic enum with domain-specific notification type enums

---

## 3. `backend/app/api/v1/strategic.py` (2,326 lines)

**What it does:** API router for strategic planning — goals, plans, milestones, templates, comments, notifications, attachments, analytics, and board reporting.

**Key issues:**
- Fat controller with 46 route handlers
- Business logic (especially analytics) embedded in route handlers
- Inconsistent separation of concerns — some logic delegated to services, some not
- Duplicated validation patterns across endpoints

**Refactoring strategy:**
- Split into domain routers: `plans.py`, `goals.py`, `milestones.py`, `templates.py`, `collaboration.py`, `attachments.py`, `analytics.py`
- Extract business logic to service layer: `StrategicPlanService`, `GoalProgressService`, `StrategicAnalyticsService`
- Consolidate common permission checking and pagination patterns

---

## 4. `backend/app/api/v1/board/main.py` (2,260 lines)

**What it does:** Board governance API — meetings, members, agendas, minutes, votes, documents, attendance, action items, public notices, compliance tracking, and PDF generation.

**Key issues:**
- 65 route handlers in one file
- Synchronous PDF generation blocks request handlers
- Complex compliance logic mixed with HTTP handling
- Duplicate GET/POST endpoint pairs

**Refactoring strategy:**
- Split into domain modules: `members.py`, `meetings.py`, `agendas.py`, `minutes.py`, `votes.py`, `documents.py`, `attendance.py`, `action_items.py`, `notices.py`, `reports.py`
- Move PDF generation to async background jobs via `BoardPDFService`
- Extract compliance rules to `BoardComplianceService`
- Use proper HTTP method routing to eliminate duplicates

---

## 5. `backend/app/api/v1/legal.py` (2,120 lines)

**What it does:** Legal resource center API — forms, guides, clinics, court info, service providers, wizards, glossary, deadlines, emergency resources, fee waivers, and expungement checks.

**Key issues:**
- 70 route handlers across 15+ feature areas
- 77 schema class imports
- Wizard state machine logic embedded in HTTP handlers
- Eligibility calculation logic in controllers

**Refactoring strategy:**
- Split into feature modules: `forms.py`, `packets.py`, `guides.py`, `providers.py`, `clinics.py`, `courts.py`, `wizard.py`, `glossary.py`, `calculators.py`, `emergency.py`, `collections.py`
- Extract wizard flow to `LegalWizardService` with proper state management
- Move eligibility logic to `LegalEligibilityService`
- Create shared search/filter infrastructure

---

## Common Patterns and Recommendations

**Recurring anti-patterns:**
1. Single Responsibility Principle violations — files handle many unrelated domains
2. Fat controller — business logic in HTTP handlers instead of services
3. Duplicated CRUD/filter/search patterns within each file
4. Mixed abstraction levels — orchestration alongside low-level formatting

**Recommended approach:**
- Split along domain boundaries into focused modules (200-500 lines each)
- Extract business logic into testable service classes
- Consolidate duplicated patterns into shared utilities
- Work can be done incrementally, one domain at a time, without breaking changes
