# Backend Router Registration Audit

**Date**: February 24, 2026
**Scope**: Audit of all API routers in `backend/app/api/v1/` vs. what is registered in `registry.py`

---

## Summary

| Metric | Value |
|--------|-------|
| Total router files in `/v1` | 386 |
| Files defining routers | 278 (72%) |
| Registered routers | 128 (46%) |
| **Unregistered routers** | **151 (54%)** |

Over half the backend routers are not registered, meaning their frontend pages return 404 errors on API calls. This affects staff workflows, patron-facing features, and safety systems.

---

## HIGH Priority -- Must Register (22 routers)

These serve features staff and patrons use daily. Without them, corresponding frontend pages are non-functional.

### Core Circulation & Inventory
| Router File | Feature | Impact |
|---|---|---|
| `book_drop.py` | Book drop batch check-in | Staff cannot process book drops |
| `inventory.py` | Inventory tracking and audits | InventoryManagementPage broken |
| `end_of_day.py` | End-of-day operations | EndOfDayPage broken |
| `end_of_shift.py` | End-of-shift operations | Shift handoff broken |

### Patron Communications
| Router File | Feature | Impact |
|---|---|---|
| `print.py` | Print submission and quotas | PrintSubmissionPage, PrintReleaseStationPage broken |
| `sms.py` | SMS notifications | Patron SMS alerts non-functional |
| `patron_engagement.py` | Patron engagement tracking | Engagement analytics broken |
| `immigrant_services.py` | Immigrant services | ImmigrantServicesPage broken |

### Staff Operations
| Router File | Feature | Impact |
|---|---|---|
| `staff/main.py` | Main staff router | Core staff features missing |
| `staff/catalog.py` | Staff cataloging | StaffCatalogingPage broken |
| `staff/directory.py` | Staff directory | Staff lookup broken |
| `staff/patron_operations.py` | Patron account management | StaffPatronsPage limited |
| `staff/outreach.py` | Staff outreach | StaffOutreachPage broken |
| `staff/collection_alerts.py` | Collection alerts | No collection notifications |
| `staff/knowledge.py` | Staff knowledge base | StaffKnowledgeBase broken |
| `staff/rooms.py` | Room management | StaffRoomsPage, RoomBookingPage broken |

### Staff Safety & Emergency
| Router File | Feature | Impact |
|---|---|---|
| `staff_panic_alerts.py` | Panic alert system | **SAFETY CRITICAL** -- StaffPanicAlertsPage non-functional |
| `staff_lost_damaged/lost_items.py` | Lost items processing | StaffLostDamagedPage broken |
| `staff_lost_damaged/damaged_items.py` | Damaged items processing | Damage assessment broken |
| `threat_response.py` | Threat response | **SAFETY CRITICAL** -- No threat response |
| `emergency_routing.py` | Emergency routing | **SAFETY CRITICAL** -- Emergency procedures broken |
| `staff/medical_emergency_alerts.py` | Medical emergency alerts | **SAFETY CRITICAL** -- StaffMedicalEmergencyPage broken |

---

## MEDIUM Priority -- Register Next Sprint (41 routers)

Features used weekly or by specialized staff roles.

### Staff & Scheduling
- `fair_scheduling.py` -- FairSchedulingDashboard
- `intelligent_scheduling.py` -- Smart schedule generation
- `shift_swap.py` -- ShiftSwapBoard
- `training.py` -- StaffTrainingDashboard
- `support.py` -- TechSupportPage

### Patron Services
- `patron_segmentation.py` -- StaffPatronSegmentationPage
- `patron_boundaries.py` -- Patron behavior boundaries
- `patron_claims_returned.py` -- StaffClaimsReturnedPage
- `law_enforcement.py` -- AdminLawEnforcementPage
- `teen_volunteer.py` -- YouthTeenMentorsPage

### Communication & Collaboration
- `faq_chatbot.py` -- FAQPage
- `knowledge_base.py` -- KnowledgeBasePage
- `community.py` -- CommunityResourcesPage
- `partner_collaboration.py` -- Partnership management

### Analytics & Reporting
- `journey_analytics.py` -- JourneyAnalyticsDashboard
- `unified_reports.py` -- Consolidated reporting
- `lifecycle.py` -- StaffLifecycleManagementPage
- `link_health.py` -- AdminLinkHealthPage

### System & Integration
- `monitoring.py` -- AdminMonitoringPage
- `task_batching.py` -- Batch operations
- `undo_operations.py` -- StaffAuditReversalPage
- `workflows.py` -- StaffWorkflowsPage
- `overdrive_webhooks.py` -- AdminOverDriveWebhooksPage
- `patron_ws.py` -- WebSocket patron notifications

### Privacy & Compliance
- `privacy.py` -- Privacy management
- `compliance.py` -- ComplianceDashboard
- `professional_judgment.py` -- Professional judgment tracking
- `rubrics.py` -- RubricsPage

### Content & Marketing
- `marketing.py` -- MarketingHubPage
- `signage.py` -- Digital signage
- `meta_tags.py` -- AdminMetaTagsPage
- `material_cost.py` -- AdminMaterialCostsPage, MaterialCostComparisonPage
- `edi.py` -- AdminEDISettingsPage
- `import_routes.py` -- StaffBulkImportPage

---

## LOW Priority -- Evaluate Later (88 routers)

Includes legacy duplicates (18), subpackage modules that may already be covered by aggregators (53), and niche/specialty features (17) like manga cataloging, SPARQL, cannabis strains, and linked data.

---

## Recommended Action Plan

### Phase 1 -- Immediate (this week)
1. Register all 4 **safety-critical** routers (panic alerts, threat response, emergency routing, medical emergency)
2. Register `print.py` (patron-facing, daily use)
3. Register `book_drop.py`, `end_of_day.py` (daily staff operations)
4. Register `staff/rooms.py` (room booking is patron-facing)
5. Test each for functionality after registration

### Phase 2 -- This sprint
1. Register remaining HIGH priority routers (staff operations, inventory, SMS)
2. Verify no duplicate registrations conflict with subpackage aggregators
3. Test staff dashboard and cataloging workflows

### Phase 3 -- Next sprint
1. Selectively register MEDIUM priority routers
2. Remove or archive duplicate files (e.g., `acquisition_po.py` vs `acquisition/po.py`)
3. Document the aggregation pattern for subpackages

### Phase 4 -- Cleanup
1. Audit LOW priority routers for relevance
2. Archive legacy duplicates
3. Update `registry.py` with comments documenting each router's purpose

---

**Related**: See [Documentation & Training Review](DOCUMENTATION_TRAINING_REVIEW.md) for the full documentation gap analysis.

**Last Updated**: February 24, 2026
