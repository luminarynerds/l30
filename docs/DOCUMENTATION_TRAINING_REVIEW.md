# Documentation & Staff Training Review

**Date**: February 24, 2026
**Scope**: Full review of documentation and training materials for the Little Schitt Creek Library System (LSC)

---

## Executive Summary

LSC has an extensive documentation corpus -- 365+ files spanning API docs, architecture, operations, security, and training. The `/training/` directory contains a solid foundation of 14 guides covering core operations (circulation, catalog, patron management, admin). However, the system has **284 frontend pages** representing dozens of feature areas, many of which have **zero staff training coverage**. The existing training materials also focus heavily on text-based reading guides and lack hands-on, scenario-based, and role-specific training paths.

This review identifies the gaps and provides prioritized recommendations for what documentation and training staff need.

---

## What Exists Today

### Training Materials (`/training/`)

| Document | Audience | Coverage |
|----------|----------|----------|
| STAFF_QUICK_START.md | New staff (Day 1) | Login, navigation, basic tasks |
| SYSTEM_ACCESS.md | New staff | Passwords, 2FA, VPN |
| CIRCULATION_GUIDE.md | Circ staff | Checkout, return, holds, fines |
| PATRON_MANAGEMENT_GUIDE.md | All staff | Accounts, search, types, privacy |
| CATALOG_MANAGEMENT_GUIDE.md | Catalog staff | Adding/editing items, search, bulk ops |
| ADMIN_GUIDE.md | Admins | Users, permissions, reports, board, finance, acquisitions |
| TROUBLESHOOTING_GUIDE.md | All staff | Common issues and resolutions |
| TRAINING_SCHEDULE_TEMPLATE.md | Trainers | 4-week onboarding plan |
| COMPETENCY_CHECKLIST.md | Supervisors | Assessment framework |
| VIDEO_TRAINING_PLAN.md | Trainers | 28 planned videos (not yet produced) |
| TEST_SCENARIOS.md | QA | UAT procedures |
| PATRON_REMOTE_ACCESS_GUIDE.md | Staff | Remote patron assistance |
| DELIVERY_SUMMARY.md | Staff | Delivery request overview |

### Other Documentation Hubs

- **`/docs/`**: 150+ files covering API, architecture, development, operations, security, policies, features, guides, audits, and migrations
- **`/docs/training-plans/`**: Implementation plans for staff training features (simulation-based training, skill gap dashboards, peer learning) -- these are *feature specs*, not actual training materials
- **`/backend/docs/`**: 50+ files on journey instrumentation, database performance, API reference
- **`/frontend/`**: 50+ files on architecture, accessibility, components, validation

---

## Gap Analysis: Features Without Training Documentation

The system has grown to 284 pages across many feature domains. The following major features have **no dedicated staff training materials**:

### Priority 1 -- Critical (Staff use daily, no training docs)

| Feature Area | Pages | Why Critical |
|---|---|---|
| **End-of-Day (EOD) Procedures** | EndOfDayPage | Staff need to know closing procedures. Only frontend docs exist (`EOD_QUICK_START.md` in frontend), nothing in `/training/` |
| **Hold Shelf Management** | StaffHoldShelfPage | Core circ function. No dedicated guide for managing physical hold shelves |
| **Staff Dashboard** | StaffDashboardPage | Primary daily interface for all staff. No training on how to read/use it |
| **Print Management** | StaffPrintManagementPage, PrintSubmissionPage, PrintReleaseStationPage | Patrons ask for print help constantly. No staff training on the print system |
| **Equipment/Device Lending** | StaffEquipmentPage | Hotspots, laptops, tablets -- growing program with no training guide |
| **Claims Returned / Lost & Damaged** | StaffClaimsReturnedPage, StaffLostDamagedPage, LostDamagedReportsPage, ItemIssuesUnifiedPage | Complex workflows for disputed items. Circulation guide only mentions basics |
| **Room Booking** | StaffRoomsPage, RoomBookingPage, WalkInRoomManagementPage, RoomReservationReportsPage | Study rooms, meeting rooms -- staff manage daily, no training |
| **Computer Reservation** | StaffComputerManagementPage, ComputerReservationPage | Public computer management. Guide exists in `/docs/guides/` but not in `/training/` |

### Priority 2 -- High (Staff use weekly, patron-facing)

| Feature Area | Pages | Gap |
|---|---|---|
| **Event Management** | EventManagementPage, EventDetailPage, EventsPage | Creating, editing, managing library events. No training |
| **Reading Programs** | ReadingProgramsPage, AdminReadingProgramsPage, ReadingLogsPage, StaffBookChallengesPage, FamilyReadingChallengesPage | Summer reading, book challenges -- seasonal but high-impact. No training |
| **Home Delivery Service** | HomeDeliveryPage, HomeDeliveryManagementPage, HomeDeliveryReportsPage, HomeDeliveryVolunteersPage, StaffHomeDeliveryPage | Full delivery program with no training coverage |
| **Curbside Pickup** | (Curbside feature exists in backend) | Arrival notifications, staff queue, car delivery -- no training |
| **Indie Author Program** | IndieAuthorDashboardPage, StaffIndieReviewPage, IndieBookFormPage, IndieCatalogPage + 10 more pages | Complex submission/review workflow. No staff training on review process |
| **Digital Resources** | DigitalResourcesPage, GutenbergPage, StreamingPage | Staff need to help patrons find Open Library, LibriVox, Project Gutenberg. Admin guide mentions it briefly but no dedicated guide |
| **Outreach** | StaffOutreachPage | Community outreach tracking. No training |
| **Ask-a-Librarian** | AskLibrarianPage | Virtual reference service. No training on handling requests |

### Priority 3 -- Medium (Specialized staff or less frequent)

| Feature Area | Pages | Gap |
|---|---|---|
| **Board Management** | BoardManagementPage, BoardTreasurerDashboardPage | Admin guide covers basics, but treasurer/secretary roles need specialized training |
| **Makerspace** | MakerspacePage, StaffMakerspacePage, MakerspaceReportsPage, YouthMakerspacePage | Equipment, safety, scheduling -- complex program with no training |
| **Genealogy Services** | GenealogyPage, GenealogyResearchPage, GenealogyDNAPage, FamilyTreePage, AskGenealogyPage, GenealogyDocumentsPage, GenealogyTrainingPage | Specialized reference service. No staff training |
| **Community Archives** | CommunityArchivesPage, YouthCommunityArchivesPage, ArchiveSubmissionFormPage | Local history collection. No training |
| **Youth Programs** | YouthPage, YouthCodingTracksPage, YouthHomeworkHelpPage, YouthTeenMentorsPage | Teen/youth services. No training |
| **Volunteer Management** | (Backend feature) | Application review, scheduling, hour verification. No training |
| **Seed Library** | SeedLibraryPage, AdminSeedLibraryPage | Community seed lending. No training |
| **RFID** | StaffRFIDPage, RFIDSimulatorPage | RFID tag management. No training |
| **Staff Scheduling** | FairSchedulingDashboard, ShiftSwapBoard, PTOManagementPage | Shift management, swaps, PTO. No training |
| **Marketing** | MarketingHubPage, MarketingCampaignsPage | Campaign creation and tracking. No training |
| **Compliance/Legal** | ComplianceDashboard, ComplianceAlerts, AdminCIPACompliancePage, AdminLegalPage, AdminLawEnforcementPage, AdminPublicRecordsPage, LegalResourcesPage | CIPA filtering, public records requests, law enforcement requests. No training |
| **Emergency Operations** | 11 Emergency Operations pages | Evacuation, closures, recovery, paper backups. No training (only feature specs in `/docs/`) |
| **Strategic Planning** | StaffStrategicPage, StrategicPlanPage, StrategicAnalyticsPage | Strategic planning tools. No training |
| **Staff Safety** | StaffPanicAlertsPage, StaffMedicalEmergencyPage, PanicAlertPreferencesPage | Panic button, medical emergency procedures. Backend docs exist but no training |
| **Inventory Management** | InventoryManagementPage, StaffInventoryPage | Physical inventory counts. Catalog guide covers basics but no standalone training |
| **Analytics** | AnalyticsDashboardPage, JourneyAnalyticsDashboard, StaffAnalyticsPage, various reports pages | Multiple analytics dashboards. No training on interpreting data |
| **Tech Booking** | StaffTechBookingPage, TechBookingPage | Technology resource booking. No training |
| **Staff Knowledge Base** | KnowledgeBasePage, StaffKnowledgeBase | Internal wiki. No training on contributing/searching |
| **Notifications** | NotificationsPage, NotificationPreferencesPage, AdminEmailNotificationConfigPage, AdminSMSSettingsPage | Notification configuration and management. No training |

---

## Structural Issues with Existing Documentation

### 1. Training materials are text-only
The VIDEO_TRAINING_PLAN.md outlines 28 videos, but none have been produced. Staff learn differently -- some need visual walkthroughs, not 20-minute reading guides.

**Recommendation**: Prioritize recording at least Module 1 (Getting Started, 5 videos) and Module 2 (Circulation, 6 videos) before anything else.

### 2. No screenshots or annotated UI walkthroughs
Every training guide describes UI actions ("Click Admin > User Management > Create User") but includes zero screenshots. For a system with 284 pages, staff need visual anchors.

**Recommendation**: Add annotated screenshots to the top 5 most-used guides (Quick Start, Circulation, Patron Management, Catalog, Troubleshooting).

### 3. Role-based training paths are incomplete
The training README defines audiences (Circulation Staff, Catalog Staff, Admin) but only for the existing guides. Staff in roles like Events Coordinator, Youth Services, Makerspace Manager, or Outreach Specialist have no defined training path.

**Recommendation**: Define training paths for all staff roles, mapping each role to the features they need. See Appendix A below.

### 4. No "cheat sheets" or quick-reference cards
The guides are thorough (15-30 minute reads) but staff at a busy desk need one-page reference cards for common tasks.

**Recommendation**: Create laminated desk reference cards for:
- Checkout/Return/Renewal quick steps
- Hold shelf management
- Patron account lookup
- Common troubleshooting (barcode won't scan, patron locked out, etc.)
- Print management quick steps

### 5. Training plan vs. actual training content confusion
`/docs/training-plans/STAFF_TRAINING_PLAN.md` is a *feature implementation spec* (database schemas, API endpoints, React components) for a training *application* -- it is not training content itself. Staff or trainers opening this expecting training instructions will be confused.

**Recommendation**: Rename or relocate the training-plans directory to `/docs/features/training-features/` to avoid confusion. Keep `/training/` exclusively for actual staff-facing training materials.

### 6. Documentation sprawl and discoverability
With 365+ documentation files spread across `/docs/`, `/training/`, `/backend/docs/`, and `/frontend/`, staff cannot easily find what they need. The `/docs/README.md` index exists but is developer-focused.

**Recommendation**: Create a single staff-facing documentation portal page (or a simple `STAFF_DOCS_INDEX.md`) that links only to documents relevant to library staff, organized by task rather than by technical structure.

### 7. No documentation on accessibility features for patrons
The system has extensive accessibility features (neurodivergent support, dyslexia fonts, reduced motion, high contrast, keyboard navigation) but no staff guide on how to help patrons enable or use them.

**Recommendation**: Create an "Assisting Patrons with Accessibility Features" guide.

---

## Recommended Training Materials to Create (Prioritized)

### Immediate (Before Next Staff Onboarding)

1. **Staff Dashboard Guide** -- How to read and use the daily dashboard
2. **End-of-Day Procedures Guide** -- Closing checklist and EOD system walkthrough
3. **Hold Shelf Management Guide** -- Processing holds, shelf organization, expired holds
4. **Print Management Guide** -- Submitting, releasing, troubleshooting print jobs
5. **Equipment/Device Lending Guide** -- Checkout agreements, returns, damage assessment
6. **Desk Quick-Reference Cards** -- One-page cards for top 5 daily workflows

### Short-term (Within 1 Month)

7. **Room Booking & Computer Reservation Guide** -- Reservations, walk-ins, troubleshooting
8. **Event Management Guide** -- Creating, editing, and managing library events
9. **Digital Resources Staff Guide** -- Helping patrons use Open Library, LibriVox, Gutenberg, Hoopla, Kanopy
10. **Claims Returned & Lost/Damaged Items Guide** -- Dispute handling, damage assessment, write-offs
11. **Reading Programs Guide** -- Setting up, managing, and reporting on reading challenges
12. **Home Delivery & Curbside Guide** -- Full delivery/pickup workflow training
13. **Training Video Module 1** -- Record "Getting Started" videos (5 videos, ~25 min)
14. **Training Video Module 2** -- Record "Circulation" videos (6 videos, ~45 min)

### Medium-term (Within 3 Months)

15. **Indie Author Review Guide** -- How to review submissions, approve/reject, quality standards
16. **Ask-a-Librarian / Virtual Reference Guide** -- Handling online reference requests
17. **Youth Services Training** -- Youth programs, homework help, teen mentors, coding tracks
18. **Makerspace Operations Guide** -- Equipment, safety, scheduling, reporting
19. **Genealogy Services Guide** -- Research tools, DNA, documents, patron assistance
20. **Community Archives Guide** -- Accepting submissions, cataloging local history
21. **Volunteer Management Guide** -- Applications, background checks, scheduling, hours
22. **Staff Safety & Emergency Guide** -- Panic alerts, medical emergencies, emergency operations
23. **Accessibility Features Guide** -- Helping patrons use neurodivergent, high-contrast, and keyboard nav features
24. **Analytics & Reports Interpretation Guide** -- How to read dashboards and use data for decisions
25. **Staff Scheduling Guide** -- Shift swaps, PTO, fair scheduling dashboard

### Longer-term (Within 6 Months)

26. **Compliance & Legal Training** -- CIPA filtering, public records requests, law enforcement procedures
27. **Strategic Planning Tools Guide** -- Using strategic planning features
28. **Marketing & Outreach Training** -- Campaign creation, partner management
29. **Board Management Deep Dive** -- Treasurer, secretary, and chair role-specific training
30. **Seed Library Operations Guide** -- Running the community seed lending program
31. **RFID Operations Guide** -- Tag management, inventory scanning
32. **Knowledge Base Contributor Guide** -- How to write and maintain internal wiki articles

---

## Appendix A: Recommended Role-Based Training Paths

### Circulation Desk Staff
1. Staff Quick Start (Day 1)
2. System Access (Day 1)
3. Staff Dashboard Guide (new)
4. Circulation Guide
5. Patron Management Guide
6. Hold Shelf Management Guide (new)
7. Print Management Guide (new)
8. Equipment/Device Lending Guide (new)
9. Room Booking Guide (new)
10. Claims Returned / Lost & Damaged Guide (new)
11. End-of-Day Procedures (new)
12. Troubleshooting Guide
13. Desk Quick-Reference Cards (new)

### Catalog / Technical Services Staff
1. Staff Quick Start (Day 1)
2. System Access (Day 1)
3. Catalog Management Guide
4. Inventory Management (from Catalog Guide + expansion)
5. RFID Operations Guide (new)
6. Indie Author Review Guide (new)
7. Digital Resources Staff Guide (new)

### Youth Services Staff
1. Staff Quick Start (Day 1)
2. System Access (Day 1)
3. Circulation Guide
4. Patron Management Guide
5. Youth Services Training (new)
6. Reading Programs Guide (new)
7. Makerspace Operations Guide (new)
8. Event Management Guide (new)

### Reference / Adult Services Staff
1. Staff Quick Start (Day 1)
2. System Access (Day 1)
3. Circulation Guide
4. Patron Management Guide
5. Ask-a-Librarian Guide (new)
6. Digital Resources Staff Guide (new)
7. Genealogy Services Guide (new)
8. Community Archives Guide (new)

### Library Director / Administration
1. Admin Guide (existing)
2. Board Management Deep Dive (new)
3. Financial / Treasurer Dashboard (new)
4. Strategic Planning Tools (new)
5. Analytics & Reports Guide (new)
6. Compliance & Legal Training (new)
7. Marketing & Outreach Training (new)
8. Staff Scheduling Guide (new)

### Building / Facilities Staff
1. Staff Quick Start (Day 1)
2. System Access (Day 1)
3. Room Booking Guide (new)
4. Computer Reservation Management (new)
5. Makerspace Operations Guide (new)
6. Staff Safety & Emergency Guide (new)

---

## Appendix B: Training Delivery Format Recommendations

| Format | Use Case | Priority |
|--------|----------|----------|
| **Written guides** (existing) | Reference material for detailed procedures | Maintain and expand |
| **Quick-reference cards** (new) | Desk-side reminders for daily tasks | High -- create first |
| **Recorded video walkthroughs** (planned) | New staff onboarding, visual learners | High -- record Module 1-2 |
| **Live training sessions** | New hire onboarding weeks 1-4 | Continue per schedule template |
| **Interactive simulations** (planned feature) | Patron interaction practice | Medium -- depends on feature build |
| **Hands-on sandbox environment** | Practice without affecting live data | High -- ensure test environment is maintained |
| **Monthly refresher sessions** | Ongoing skill maintenance | Already in schedule template |

---

## Summary of Key Findings

1. **Core operations are well-covered** -- Circulation, catalog, patron management, and admin have solid training guides
2. **28 of 284 pages have training coverage** -- roughly 10% of the system's UI
3. **Major staff-facing features lack any training** -- Print management, equipment lending, room booking, events, reading programs, home delivery, curbside, indie author review, EOD procedures
4. **No visual training exists** -- 28 planned videos, 0 produced; no screenshots in guides
5. **No quick-reference materials** -- Staff at busy desks need one-pagers, not 20-minute reads
6. **Specialized roles have no training paths** -- Youth services, reference, facilities, outreach
7. **Documentation sprawl** -- 365+ files make it hard for non-developers to find what they need
8. **Training plans vs. training content confusion** -- Feature specs are mixed with actual training materials

---

*Review prepared: February 24, 2026*
*LSC Library System Documentation & Training Gap Analysis*
