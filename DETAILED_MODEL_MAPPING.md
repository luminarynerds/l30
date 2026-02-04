# Detailed Model & Feature Mapping Reference

## 1. DATABASE MODELS - SIDE BY SIDE COMPARISON

### User & Authentication Management

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **User Accounts** | user.py | users.py | Atlas: Extended with preferences |
| **Roles & Permissions** | permission.py | rbac.py | Atlas: Full RBAC module |
| **Authentication** | (in user.py) | auth_service.py | Atlas: Dedicated service |
| **Settings** | (minimal) | user_preferences.py, settings.py | Atlas: Comprehensive |
| **Profile** | (in user.py) | (in users.py) | Both handle basics |

### Patron Management

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Basic Patrons** | user.py | patrons.py | Atlas: Dedicated model |
| **Patron Activity** | patron_activity.py | patron_activity.py | Similar core logic |
| **Communication** | patron_communication.py | (in auth_service) | LSC more detailed |
| **Segmentation** | patron_segmentation.py | (in analytics) | Atlas: Built into analytics |
| **Patron Merge/Audit** | patron_merge_audit.py | (in audit service) | LSC specific feature |
| **Family Accounts** | None | patron_family.py | Atlas only |
| **Advocacy/Support** | None | patron_advocacy.py | Atlas only |
| **Payment Plans** | None | patron_payment_plans.py | Atlas only |
| **Reading Goals** | None | patron_reading_goals.py | Atlas only |
| **Wishlist** | favorite.py | patron_wishlist.py | Both exist, different focus |

### Catalog & Materials Management

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Catalog** | catalog.py | books.py, catalog.py | Both comprehensive |
| **BIBFRAME** | bibframe.py | (in catalog models) | LSC explicit, Atlas integrated |
| **Inventory** | inventory.py | inventory.py | Similar |
| **Item Lifecycle** | item_lifecycle.py | item_lifecycle.py | Atlas: More detailed |
| **Authority Control** | (minimal) | authority_control.py | Atlas dedicated module |
| **Serials** | None | serials.py | Atlas only |
| **Standing Orders** | None | standing_orders.py | Atlas only |
| **Linked Data** | linked_data.py | (in catalog) | LSC explicit |
| **Digital Content** | None | digital_content.py | Atlas only |
| **Collection Management** | None | collection_development.py, collection_settings.py | Atlas only |
| **Library Databases** | database_subscription.py | library_databases.py | Atlas more comprehensive |

### Circulation & Transactions

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Circulation** | circulation.py | circulation.py | Both comprehensive |
| **Checkouts** | (in circulation.py) | (in circulation.py) | Similar |
| **Holds/Reserves** | (in circulation.py) | (in circulation.py) | Both handle |
| **Course Reserves** | None | course_reserves.py | Atlas only |
| **Interlibrary Loan** | None | interlibrary_loan.py | Atlas only |
| **Claims Returned** | (in circulation) | (in circulation) | Both handle |
| **Fine Management** | fine.py | (in circulation) | LSC dedicated model |
| **Lost/Damaged** | lost_damaged.py | (in circulation) | LSC explicit |

### Financial Management

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Acquisitions** | acquisition.py | acquisitions_service.py | Both comprehensive |
| **Purchase Orders** | (in acquisition) | (in acquisitions) | Similar |
| **Vendors** | (in acquisition) | vendor_config.py | Atlas explicit model |
| **EDI** | edi.py | (in acquisitions) | LSC explicit |
| **Material Costs** | (in acquisition) | (in acquisitions) | Both track |
| **Financial Reports** | (in reports) | financials.py, financial_enhancements.py | Atlas comprehensive |
| **Grants** | None | grants.py | Atlas only |
| **Payment Plans** | None | patron_payment_plans.py | Atlas only |
| **Tax Revenue** | None | tax_revenue.py | Atlas only |

### Learning & Development

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Courses** | learning.py | (in training APIs) | Both support |
| **Learning Paths** | learning_path.py | (in training) | Both support |
| **Assessments** | rubric.py | (in training) | LSC focused on rubrics |
| **Certificates** | (in learning) | (in training) | Both support |
| **Gamification** | gamification.py | gamification.py | Both have it |
| **Reading Programs** | reading.py, reading_minutes.py | (in learning) | LSC explicit |
| **Summer Reading** | None | summer_reading.py | Atlas only |
| **Lessons** | learning_lessons.py | (in training) | LSC explicit |

### Events & Community

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Events** | event.py | events.py | Both comprehensive |
| **Event Registration** | event_registration.py | (in events) | Both handle |
| **Event Reviews** | event_review.py | (in reviews) | LSC explicit model |
| **Book Challenges** | book_challenge.py | book_challenges.py, challenge_defense.py | Atlas adds defense |
| **Book Clubs** | None | book_clubs.py | Atlas only |
| **Community Engagement** | community.py | community_engagement.py | Both support |
| **Community Resources** | None | community_resources.py | Atlas only |
| **Friends of Library** | None | friends_of_library.py | Atlas only |

### Staff & Operations

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Staff Management** | (in user.py) | (in users.py) | Basic in both |
| **Staff Scheduling** | None | staff_scheduling.py | Atlas only |
| **Desk Scheduling** | None | desk_scheduling.py | Atlas only |
| **Staff Preferences** | None | staff_preferences.py | Atlas only |
| **Staff Safety** | None | staff_safety.py | Atlas only |
| **Emergency Coverage** | None | emergency_coverage.py | Atlas only |
| **Reference Statistics** | None | reference_statistics.py | Atlas only |

### Equipment & Facilities

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Equipment** | equipment.py | (in facilities) | LSC explicit |
| **Rooms/Facilities** | room.py | (in facilities) | Both handle |
| **Computer Lab** | None | computer_lab.py | Atlas only |
| **RFID Systems** | rfid.py | (in circulation) | LSC explicit |
| **Book Drops** | book_drop.py | (in circulation) | LSC explicit |

### Specialized Services

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Homebound Services** | homebound.py | homebound_services.py | Both support |
| **Knowledge Base** | knowledge_base.py | help_system.py, help_center | Atlas has help center |
| **AI Tools** | ai_tools.py | (AI services) | Both have AI |
| **Content Flagging** | content_flag.py | (in moderation) | LSC explicit |
| **Reviews & Responses** | review_response.py | reviews.py, professional_review.py | Both handle |
| **Indie Authors** | indie_author.py, indie_features.py | (custom modules) | LSC focused |
| **Cannabis Strains** | cannabis_strain.py | None | LSC specialized |
| **Genealogy** | genealogy.py | None | LSC specialized |
| **Makerspace** | makerspace.py | None | LSC specialized |

### Governance & Administration

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Board Management** | (in community.py) | board_documents.py, board_oversight.py | Atlas comprehensive |
| **Meetings** | event.py | (in board) | Both handle |
| **Motions/Voting** | (in community) | (in board) | Both support |
| **Public Comments** | (in community) | (in board) | Both track |
| **Challenge Defense** | book_challenge.py | challenge_defense.py | Atlas explicit |
| **Public Records** | public_records_request.py | legal_privacy.py | Both handle |
| **Compliance** | state_compliance.py | (compliance docs) | Both track |

### Data Quality & Audit

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Audit Logs** | audit_log.py | audit.py, encrypted_audit_log.py | Both comprehensive |
| **Monitoring** | monitoring.py | (monitoring services) | Both track |
| **Job Failures** | job_failure.py | (background jobs service) | Both handle |
| **Release Tracker** | release_tracker.py | None | LSC specific |
| **Link Health** | link_health.py | (in content management) | Both track |
| **Data Import** | (in services) | imports.py | Atlas explicit |
| **Conflict Resolution** | None | catalog_conflicts.py | Atlas only |

### Notifications & Communications

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Notifications** | notification.py | notifications.py | Both comprehensive |
| **SMS** | sms.py | (in notifications) | LSC explicit |
| **Print Notices** | print_notice.py | (in notifications) | LSC explicit |
| **Email Templates** | None | email_templates.py | Atlas only |
| **Marketing** | marketing.py | marketing.py | Both support |

### Analytics & Reporting

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Usage Statistics** | usage_statistics.py | usage_tracking.py | Both track |
| **Reports** | (in services) | reports.py, analytics_reports.py | Atlas more comprehensive |
| **Analytics Config** | None | dashboard_config.py | Atlas only |
| **Predictive Analytics** | None | predictive_analytics.py | Atlas only |
| **Intelligence** | None | intelligence.py | Atlas only |
| **Recommendations** | None | recommendations.py | Atlas only |

### Multi-Instance & Enterprise

| Category | LSC Models | Atlas Models | Notes |
|----------|-----------|-------------|-------|
| **Branches** | multi_branch.py | (in facilities) | Both support |
| **Consortium** | consortiums.py | consortium.py | Both support |
| **Branch Closures** | None | branch_closures.py | Atlas only |

---

## 2. API ENDPOINT ORGANIZATION

### LSC API Structure
```
/api/v1/
├── acquisition/
├── admin/
├── announcements/
├── audit_logs/
├── auth/
├── board/
├── book_challenges/
├── catalog/
├── circulation/
├── community/
├── events/
├── favorites/
├── learning/
├── notifications/
├── patron_communication/
├── patron_segmentation/
├── reading_lists/
├── reports/
├── roles/
├── staff/
├── users/
└── (30+ more endpoints)
```

### Atlas API Structure
```
/api/
├── v1/                  # Legacy endpoints
├── v2/                  # New endpoints
├── auth/                # Authentication services
├── catalog/             # Catalog operations
├── patron_portal/       # Public patron interface
├── admin/               # Admin operations
├── staff_scheduling/    # Staff scheduling
├── challenges/          # Book challenges
├── analytics/           # Analytics & reports
├── acquisitions/        # Acquisition management
├── inventory/           # Inventory management
├── circulation/         # Circulation workflows
├── patrons/             # Patron management
├── domains/             # Domain-specific APIs
├── training/            # Training & learning
├── websocket/           # Real-time communications
├── resources/           # Resource management
└── (20+ more endpoints)
```

---

## 3. SERVICE LAYER MAPPING

### Highly Similar Services
```
LSC Service                     Atlas Equivalent
─────────────────────────────────────────────────
authentication_service       ↔ auth_service.py
catalog_search_service       ↔ advanced_search_api.py
circulation_service          ↔ circulation.py (in models/services)
analytics_service            ↔ analytics_report_service.py
notification_service         ↔ (in notifications model)
audit_service                ↔ audit_service.py
```

### LSC-Specific Services (No Direct Atlas Equivalent)
```
- barcode_service.py
- batch_checkin_service.py
- bibframe_rdf_service.py
- board_pdf.py
- book_drop_service.py
- call_number_service.py
- cannabis_strain_service.py
- certificate_monitor_service.py
- claims_returned_service.py
- consortium_billing_service.py
```

### Atlas-Specific Services (No Direct LSC Equivalent)
```
- ai_assistant_service.py
- ai_cataloging_assistant.py
- ai_content_generator.py
- ai_marketing_service.py
- ai_orchestration_service.py
- availability_service.py
- auto_assignment_service.py
- automation_scheduler.py
- background_job_service.py
- banned_books_ai_service.py
- board_action_extractor.py
- predictive_analytics.py
- staff_scheduling services (5+)
- recommendation_engine.py
```

---

## 4. FRONTEND COMPONENT MAPPING

### Component Categories - LSC
```
account/                    - User account management
acquisition/                - Purchase order UI
admin/                       - Admin dashboard
board/                       - Board governance UI
catalog/                     - Catalog search & browse
charts/                      - Data visualization
circulation/                 - Checkout/checkin UI
events/                      - Event management
examples/                    - Demo components
indie/                       - Indie author features
learning-paths/              - Learning modules
linked-data/                 - Linked data UI
onboarding/                  - First-time setup
overdrive/                   - OverDrive integration
print/                       - Print layout components
rubrics/                     - Assessment rubrics
skeletons/                   - Loading states
staff/                       - Staff dashboard
training/                    - Training modules
ui/                          - Reusable UI components
```

### Component Categories - Atlas (Enhanced Set)
```
All LSC categories PLUS:
AISettings/                  - AI configuration UI
admin-catalog/               - Admin catalog tools
analytics/                   - Advanced analytics UI
audit/                       - Audit log viewer
challenges/                  - Book challenge workflows
circulation/                 - Enhanced circulation
computer_lab/                - Lab management
accessibility/               - Accessibility features
acquisitions/                - Acquisition tools
advocacy/                    - Patron advocacy
ai/                          - AI integration UI
auth/                        - Authentication UI
blog/                        - Blog management
book_clubs/                  - Book club features
conservation/                - Item conservation
dashboard/                   - Dashboard system
defense/                     - Challenge defense
design/                      - Design system
digital/                     - Digital content
emergency/                   - Emergency alerts
facilities/                  - Facility management
gamification/                - Gamification UI
help/                        - Help system
holdings/                    - Holdings display
imaging/                     - Image processing
inventory/                   - Inventory mgmt
orders/                      - Order management
patron_portal/               - Public portal
reading/                     - Reading features
reporting/                   - Reporting UI
scheduling/                  - Staff scheduling
search/                      - Advanced search
serials/                      - Serials mgmt
staffing/                    - Staff features
summer/                      - Summer reading
support/                     - Support tickets
templates/                   - Email templates
tours/                       - User guides
workflow/                    - Workflow mgmt
```

---

## 5. MIGRATION COMPLEXITY MATRIX

### Direct Port (Minimal Changes)
- Authentication & JWT handling
- User management basics
- Patron account creation
- Basic circulation workflows
- Catalog search
- Favorite/reading list management

### Requires Adaptation (20-40% changes)
- Analytics and reporting
- Board governance
- Event management
- Learning/course modules
- Fine management

### Requires Significant Refactoring (40-70% changes)
- Multi-branch support
- Consortium operations
- Advanced analytics
- Scheduling systems
- Digital content management

### Complete Rewrite (70%+ changes)
- AI integration suite
- Predictive analytics
- Advanced patron services
- Challenge defense system
- Support/help center

---

## 6. DATABASE TABLE Count Estimation

### LSC Models
Approximate tables per model:
- User/Auth: 5 tables
- Patron: 8 tables
- Catalog: 12 tables
- Circulation: 10 tables
- Financial: 6 tables
- Learning: 8 tables
- Events: 5 tables
- Other (50 models): 47 tables

**Total: ~100 tables**

### Atlas Models
Approximate tables per model:
- User/Auth: 8 tables
- Patron (expanded): 15 tables
- Catalog (expanded): 18 tables
- Circulation (expanded): 15 tables
- Financial (expanded): 10 tables
- Learning (expanded): 12 tables
- Events (expanded): 8 tables
- Scheduling: 8 tables
- AI/Analytics: 12 tables
- Other (75 models): 75 tables

**Total: ~180 tables**

---

## 7. Feature Backlog Mapping

### High Priority for LSC Users Considering Atlas
1. Multi-branch management
2. Advanced staff scheduling
3. Predictive analytics
4. AI-powered recommendations
5. Enhanced patron services
6. Digital content support

### Should NOT Expect from Atlas (Niche LSC Features)
1. Cannabis strain tracking
2. Genealogy features
3. Makerspace management
4. Indie author community
5. Outdoor program tracking

### Should NOT Expect from LSC (Enterprise Atlas Features)
1. Advanced multi-branch operations
2. Consortium billing
3. AI cataloging automation
4. Support ticketing system
5. Blog/publication management
6. Emergency coverage planning

---

## File Locations Summary

### LSC
- Models: `/opt/lsc/backend/app/models/` (78 files)
- API: `/opt/lsc/backend/app/api/v1/` (30+ files)
- Services: `/opt/lsc/backend/app/services/` (~50 files)
- Frontend: `/opt/lsc/frontend/src/components/` (21 categories)

### Atlas
- Models: `/opt/atlas/backend/app/models/` (130+ files)
- API: `/opt/atlas/backend/app/api/` (36+ subdirectories)
- Services: `/opt/atlas/backend/app/services/` (80+ files)
- Frontend: `/opt/atlas/frontend/src/components/` (40+ categories)

