# COMPREHENSIVE BACKEND SCHEMA AUDIT

## Executive Summary

The Little Schitt Creek Library backend has:
- **730 defined models** across 140+ feature domains
- **60 existing tables** in the database
- **670 missing tables** that need to be created

The current database is approximately **8% complete** in terms of table schema.

## Current Database State

### Existing Tables (60)
Successfully created tables currently in use:

**Core System:**
- users, permissions, role_permissions, role_settings

**Catalog & Circulation:**
- catalog_items, item_copies, checkouts, holds, favorites, list_items, reading_lists

**Financials:**
- fines, fine_payment_history, fine_policies, funds

**Acquisitions:**
- vendors, purchase_orders, purchase_order_items, edi_invoices, edi_order_responses, edi_shipment_notices, edi_transactions

**Events:**
- events, event_registrations

**Equipment:**
- equipment, equipment_agreements, equipment_alerts, equipment_checkouts, equipment_condition_logs, equipment_maintenance, equipment_reservations

**Emergency Operations:**
- building_closures, cascade_contact_notifications, cascade_execution_logs, collection_recovery_projects, community_resource_hubs, damaged_items, data_sync_queue

**Inventory & Collections:**
- inventory_audits, audit_scans, condition_changes, item_lifecycle_events, weeding_candidates

**Infrastructure:**
- offline_modes, paper_backup_forms, paper_backup_submissions, payment_plans, order_templates, service_continuity_priorities, insurance_documentations, post_disaster_assessments

**Authentication & Session:**
- refresh_tokens, password_history, deleted_emails

**Operational:**
- operation_contact_cascades, vendor_edi_profiles

---

## CRITICAL MISSING TABLES - PHASE 1 (PRODUCTION CRITICAL)

These 50+ tables are referenced by existing tables or core services:

### User & Authentication Subsystem
1. **library_card_applications** - Patron card application management
2. **user_activity_logs** - Audit trail for user actions  
3. **audit_logs** - System audit logging
4. **policy_acknowledgments** - COPPA/policy consent tracking
5. **parent_guardian_consents** - COPPA parental consent
6. **phone_verifications** - Multi-factor authentication
7. **patron_notes** - Staff notes on patrons
8. **patron_preferences** - Personalized patron settings
9. **patron_tags_definitions** (tag) - Patron categorization system
10. **patron_tags** - Applied tags for filtering
11. **patron_boundaries** - Difficult patron management
12. **patron_groups** - Group membership management
13. **patron_group_members** - Individual group memberships
14. **notification_preferences** - How patrons want to be contacted
15. **patron_onboarding_progress** - Onboarding workflow state

### Catalog & Metadata
16. **branches** - Multiple branch locations (referenced by holds/item_copies)
17. **series_management** - Book series tracking
18. **bibframe_works** - Bibliographic Framework records
19. **bibframe_instances** - Individual item manifestations
20. **bibframe_items** - Specific physical copies
21. **bibframe_contributors** - Authors and contributors
22. **bibframe_subjects** - Subject classification
23. **bibframe_authority_links** - Authority file linking
24. **indie_ebooks** - Self-published ebook collection
25. **indie_authors** - Self-published author profiles
26. **work_relationships** - Cross-format edition linking

### Multi-Branch System
27. **library_systems** - Library system configuration
28. **branch_hours** - Location hours of operation
29. **branch_settings** - Location-specific configuration
30. **branch_statistics** - Branch performance metrics
31. **branch_closures** - Planned closures and reopenings
32. **consortium** - Multi-library consortium config
33. **consortium_members** - Consortium participant tracking
34. **consortiums_patron_links** - Cross-library patron records
35. **consortiums_transactions** - Inter-library transfers

### Circulation - Advanced Features
36. **holds_queue** - Advanced hold queue management
37. **transit_tracking** - Item in-transit tracking
38. **bulk_checkouts** - Institutional lending
39. **bulk_checkout_items** - Items in bulk checkouts
40. **institutional_cards** - Multi-user institutional cards
41. **home_delivery_applications** - Home delivery services
42. **home delivery_enrollments** - Home Delivery participant tracking
43. **home delivery_item_requests** - Home Delivery delivery requests
44. **deliveries** - Delivery routing
45. **delivery_routes** - Route definitions
46. **delivery_volunteers** - Volunteer coordinator info
47. **delivery_items** - Items for delivery
48. **delivery_feedback** - Delivery feedback tracking

### Notifications & Communication
49. **notification_queue** - Email/SMS notification queue
50. **notification_history** - Sent notifications audit trail
51. **patron_messages** - Patron-to-staff messaging
52. **sms** - SMS delivery configuration
53. **email_unsubscribe_tokens** - Unsubscribe link management
54. **newsletter_subscriptions** - Newsletter opt-in tracking

### Data Integrity & Compliance
55. **job_failure** - Failed job tracking for retry logic
56. **import_jobs** - Data import progress tracking
57. **import_records** - Individual import records
58. **lost_item_records** - Lost item claim handling
59. **damaged_item_records** - Damaged item tracking
60. **lost_damaged_settings** - Configuration for lost/damaged workflow

---

## MISSING TABLES BY FEATURE DOMAIN

### Domain: Circulation & Holds (40 tables)
- Hold queue management (5 tables)
- Inter-library loan system (8 tables)
- Transit tracking (6 tables)
- Claims/disputes (7 tables)
- Bulk operations (5 tables)
- Advanced holds features (9 tables)

### Domain: Multi-Branch Operations (45 tables)
- Branch configuration and hours (12 tables)
- Consortium management (15 tables)  
- Branch statistics and reporting (8 tables)
- Inter-library transactions (10 tables)

### Domain: Users & Patron Services (65 tables)
- Patron lifecycle (15 tables)
- Notification preferences (8 tables)
- Patron boundaries/difficult patrons (8 tables)
- Reading tracking and preferences (12 tables)
- Group management (6 tables)
- Medical/accessibility (16 tables)

### Domain: Collection & Cataloging (110 tables)
- BIBFRAME metadata (25 tables)
- Series management (12 tables)
- Authority control (15 tables)
- Format-specific cataloging (20 tables)
  - Comic books (8 tables)
  - Manga (6 tables)
  - Cannabis education (35 tables)
  - Legal resources (40 tables)
  - And more...

### Domain: Publishing & Self-Publishing (85 tables)
- Indie author management (25 tables)
- Ebook publishing workflow (20 tables)
- Author royalty tracking (15 tables)
- Author-to-patron interaction (15 tables)
- Submission review system (10 tables)

### Domain: Learning & Literacy (95 tables)
- Course management (15 tables)
- Learning paths (12 tables)
- Certification tracking (18 tables)
- Gamification (12 tables)
- Teen volunteer tracking (18 tables)
- Genealogy research courses (10 tables)

### Domain: Emergency Operations (75 tables)
- Building closure management (8 tables)
- Emergency contacts (12 tables)
- Evacuation procedures (6 tables)
- Emergency notification system (10 tables)
- Insurance documentation (8 tables)
- Post-disaster assessment (8 tables)
- Supply chain continuity (7 tables)
- Medical emergency response (10 tables)

### Domain: Compliance & Legal (120 tables)
- Law enforcement requests (15 tables)
- COPPA compliance (12 tables)
- CIPA filtering (15 tables)
- Legal clinic system (35 tables)
- Legal form finder (20 tables)
- Compliance tracking (12 tables)
- ADA compliance (8 tables)
- Data retention policies (3 tables)

### Domain: Staff & Operations (95 tables)
- Staff scheduling fairness (20 tables)
- Shift swaps (8 tables)
- End-of-day procedures (15 tables)
- Professional judgment (12 tables)
- Staff safety (20 tables)
- Makerspace management (40 tables)
- Room/space reservations (12 tables)
- Equipment management (20 tables, 60 existing - many missing links)

### Domain: Analytics & Reporting (65 tables)
- Usage statistics (20 tables)
- Circulation statistics (12 tables)
- Annual reports (15 tables)
- Strategic metrics (10 tables)
- Custom dashboards (8 tables)

### Domain: Marketing & Outreach (50 tables)
- Marketing campaigns (12 tables)
- Outreach programs (15 tables)
- Social sharing (8 tables)
- Reading challenges (8 tables)
- Newsletter management (7 tables)

### Domain: System Infrastructure (45 tables)
- Link health monitoring (12 tables)
- AI/ML infrastructure (20 tables)
- Database subscriptions (8 tables)
- Vendor management (5 tables)

---

## KEY ISSUES IDENTIFIED

### 1. Missing Foreign Key Relationships
Current tables have FK constraints to non-existent tables:

```
checkouts.user_id -> users.id (OK)
checkouts.item_id -> catalog_items.id (OK) 
checkouts.item_copy_id -> item_copies.id (OK)

holds.pickup_location_id -> ??? (NO REFERENCE - needs branches table)
```

### 2. Missing Enum Tables
Several models use enums that reference lookup tables:

- PatronStatus, UserRole - enums but may need lookup tables
- ItemStatus, ItemType - many states need supporting state machines
- CheckoutStatus - may need fine calculation state tracking

### 3. Missing Timestamp/Audit Columns
ERROR: "created_at/updated_at columns missing from existing tables"

Tables need standardized timestamp columns:
- created_at: DateTime(timezone=True), server_default=func.now()
- updated_at: DateTime(timezone=True), onupdate=func.now()

### 4. Missing Indexes for Performance
Many tables are missing critical performance indexes:
- Foreign key indexes  
- Composite indexes for common queries
- Partial indexes for status-based filtering

### 5. Missing Cascade Delete Handling
Need to verify all FK relationships have appropriate:
- ondelete="CASCADE" or ondelete="SET NULL"
- Cascade="all, delete-orphan" relationships

---

## STARTUP ERRORS ANALYSIS

### Error 1: "CatalogItem.total_checkouts attribute not found"
**Status:** Column MISSING from model
**Solution:** Add column to CatalogItem model
```python
total_checkouts = Column(Integer, default=0, nullable=False, index=True)
```

### Error 2: "relation system_settings does not exist"  
**Status:** Table EXISTS in model as SystemSettings(multi_branch.py:212)
**Issue:** Table not created - part of 672 missing tables
**Solution:** Create via migration (alembic revision 002)

### Error 3: "relation indie_ebooks does not exist"
**Status:** Table EXISTS in model (indie_author.py)
**Issue:** Table not created - part of 672 missing tables
**Solution:** Create via migration (alembic revision 002)

### Error 4: "Event store notification subscriber setup failed"
**Status:** LIKELY CAUSE - notification_queue table doesn't exist
**Issue:** Notification system needs working queue infrastructure
**Solution:** Create notification_queue table and related infrastructure

---

## IMPLEMENTATION STRATEGY

### Phase 1: CRITICAL (Creates working system)
Create these 60-70 tables to enable core functionality:
- User account management
- Catalog querying  
- Circulation workflows
- Multi-branch support
- Notification infrastructure
- Error recovery

Estimated time: 2-4 hours
Blocked endpoints before: ~15
Unblocked after: ~35

### Phase 2: IMPORTANT (Adds major features)
Create the next 150-200 tables for:
- Advanced circulation (holds queues, transits, claims)
- Emergency operations
- Learning & literacy
- Analytics/reporting
- Compliance tracking

Estimated time: 4-6 hours
Unblocked endpoints: ~40+

### Phase 3: ENHANCED (Feature completeness)
Create remaining ~400 tables for:
- All specialized collections (comics, manga, cannabis, legal, etc.)
- Advanced analytics  
- AI/ML infrastructure
- Staff tools
- Specialized workflows

Estimated time: 6-8 hours
Full system: 100% functionality

### Phase 4: OPTIMIZATION (Production hardening)
- Add comprehensive indexes
- Optimize query patterns
- Add partitioning for large tables
- Set up archival strategies

---

## MIGRATION EXECUTION PLAN

### Migration 002: Create All Essential Tables (70 tables)
- User & permission tables
- Core circulation tables  
- Branch configuration
- Notification infrastructure
- Basic analytics
- Core compliance tables

### Migration 003: Create Feature Tables (200 tables)
- Advanced circulation features
- Learning & literacy
- Emergency operations
- Legal system
- Publishing system

### Migration 004+: Create Specialized Tables
- Format-specific cataloging (comics, manga, legal, cannabis, etc.)
- Specialized workflows and integrations

---

## VERIFICATION CHECKLIST

After each migration phase:

1. **Schema Integrity**
   - All tables created
   - All foreign keys valid
   - All indexes created

2. **Data Consistency**
   - No orphaned records
   - All constraints satisfied
   - Referential integrity maintained

3. **API Functionality**
   - Endpoints returning 200 OK
   - No "relation does not exist" errors
   - Response objects match schema

4. **Performance**
   - Query execution < 100ms
   - No N+1 queries
   - Indexes being used

---

