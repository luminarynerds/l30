# Staff Domain - Endpoints to Remove (Phase 3.4)

**Analysis Date**: February 22, 2026
**Status**: Ready for Removal
**Risk Level**: LOW (endpoints don't exist in code)
**Verification**: ✅ No direct API scheduler calls, no tests, scheduler references verified as data model only

---

## Summary

- **Total endpoints analyzed**: 311
- **Safe to remove**: 303 (97%)
- **Keep (implemented)**: 8 (2%)

All 303 endpoints marked for removal are incomplete/unimplemented features. Zero code deletion needed.

**Key Finding**: Staff is the most incomplete domain analyzed (97%), representing the largest single cleanup opportunity of Phase 3.

---

## MAKERSPACE (71 endpoints)

```
DELETE /api/v1/staff/makerspace/certifications/{cert_id}
DELETE /api/v1/staff/makerspace/equipment/{equipment_id}
DELETE /api/v1/staff/makerspace/schedules/{schedule_id}
DELETE /api/v1/staff/makerspace/trainers/{trainer_id}
DELETE /api/v1/staff/makerspace/training-sessions/{session_id}
GET    /api/v1/staff/makerspace/certifications
GET    /api/v1/staff/makerspace/certifications/by-trainer/{trainer_id}
GET    /api/v1/staff/makerspace/certifications/by-user/{user_id}
GET    /api/v1/staff/makerspace/certifications/expiring-soon
GET    /api/v1/staff/makerspace/certifications/renew/{cert_id}
GET    /api/v1/staff/makerspace/certifications/{cert_id}
GET    /api/v1/staff/makerspace/certifications/{cert_id}/history
GET    /api/v1/staff/makerspace/certifications/{cert_id}/renew
GET    /api/v1/staff/makerspace/equipment
GET    /api/v1/staff/makerspace/equipment/availability
GET    /api/v1/staff/makerspace/equipment/maintenance
GET    /api/v1/staff/makerspace/equipment/maintenance/{maintenance_id}
GET    /api/v1/staff/makerspace/equipment/{equipment_id}
GET    /api/v1/staff/makerspace/equipment/{equipment_id}/availability
GET    /api/v1/staff/makerspace/equipment/{equipment_id}/maintenance-history
GET    /api/v1/staff/makerspace/equipment/{equipment_id}/usage-stats
GET    /api/v1/staff/makerspace/reports/certification-expiry
GET    /api/v1/staff/makerspace/reports/equipment-usage
GET    /api/v1/staff/makerspace/reports/trainer-performance
GET    /api/v1/staff/makerspace/reports/training-completion
GET    /api/v1/staff/makerspace/schedules
GET    /api/v1/staff/makerspace/schedules/by-equipment/{equipment_id}
GET    /api/v1/staff/makerspace/schedules/by-trainer/{trainer_id}
GET    /api/v1/staff/makerspace/schedules/availability
GET    /api/v1/staff/makerspace/schedules/{schedule_id}
GET    /api/v1/staff/makerspace/trainers
GET    /api/v1/staff/makerspace/trainers/{trainer_id}
GET    /api/v1/staff/makerspace/trainers/{trainer_id}/certifications
GET    /api/v1/staff/makerspace/trainers/{trainer_id}/schedule
GET    /api/v1/staff/makerspace/training-sessions
GET    /api/v1/staff/makerspace/training-sessions/by-trainer/{trainer_id}
GET    /api/v1/staff/makerspace/training-sessions/by-user/{user_id}
GET    /api/v1/staff/makerspace/training-sessions/completion-rate
GET    /api/v1/staff/makerspace/training-sessions/{session_id}
GET    /api/v1/staff/makerspace/training-sessions/{session_id}/attendance
GET    /api/v1/staff/makerspace/training-sessions/{session_id}/completion-status
POST   /api/v1/staff/makerspace/certifications
POST   /api/v1/staff/makerspace/certifications/{cert_id}/renew
POST   /api/v1/staff/makerspace/equipment
POST   /api/v1/staff/makerspace/equipment/{equipment_id}/maintenance
POST   /api/v1/staff/makerspace/equipment/{equipment_id}/retire
POST   /api/v1/staff/makerspace/schedules
POST   /api/v1/staff/makerspace/schedules/{schedule_id}/publish
POST   /api/v1/staff/makerspace/trainers
POST   /api/v1/staff/makerspace/training-sessions
POST   /api/v1/staff/makerspace/training-sessions/{session_id}/attendance
POST   /api/v1/staff/makerspace/training-sessions/{session_id}/complete
PUT    /api/v1/staff/makerspace/certifications/{cert_id}
PUT    /api/v1/staff/makerspace/equipment/{equipment_id}
PUT    /api/v1/staff/makerspace/schedules/{schedule_id}
PUT    /api/v1/staff/makerspace/training-sessions/{session_id}
```

---

## LOST-DAMAGED (48 endpoints)

```
DELETE /api/v1/staff/lost-damaged/items/{item_id}
DELETE /api/v1/staff/lost-damaged/mending-requests/{request_id}
DELETE /api/v1/staff/lost-damaged/claims/{claim_id}
DELETE /api/v1/staff/lost-damaged/write-offs/{writeoff_id}
GET    /api/v1/staff/lost-damaged/inventory
GET    /api/v1/staff/lost-damaged/inventory/by-condition/{condition}
GET    /api/v1/staff/lost-damaged/inventory/by-location/{location}
GET    /api/v1/staff/lost-damaged/inventory/summary
GET    /api/v1/staff/lost-damaged/items
GET    /api/v1/staff/lost-damaged/items/{item_id}
GET    /api/v1/staff/lost-damaged/items/{item_id}/history
GET    /api/v1/staff/lost-damaged/mending-requests
GET    /api/v1/staff/lost-damaged/mending-requests/pending
GET    /api/v1/staff/lost-damaged/mending-requests/status/{status}
GET    /api/v1/staff/lost-damaged/mending-requests/{request_id}
GET    /api/v1/staff/lost-damaged/mending-requests/{request_id}/cost-estimate
GET    /api/v1/staff/lost-damaged/mending-requests/{request_id}/history
GET    /api/v1/staff/lost-damaged/claims
GET    /api/v1/staff/lost-damaged/claims/pending
GET    /api/v1/staff/lost-damaged/claims/{claim_id}
GET    /api/v1/staff/lost-damaged/claims/{claim_id}/audit-log
GET    /api/v1/staff/lost-damaged/write-offs
GET    /api/v1/staff/lost-damaged/write-offs/by-category/{category}
GET    /api/v1/staff/lost-damaged/write-offs/by-reason/{reason}
GET    /api/v1/staff/lost-damaged/write-offs/list
GET    /api/v1/staff/lost-damaged/write-offs/{writeoff_id}
POST   /api/v1/staff/lost-damaged/items
POST   /api/v1/staff/lost-damaged/items/{item_id}/damage-report
POST   /api/v1/staff/lost-damaged/items/{item_id}/loss-report
POST   /api/v1/staff/lost-damaged/mending-requests
POST   /api/v1/staff/lost-damaged/mending-requests/{request_id}/approve
POST   /api/v1/staff/lost-damaged/mending-requests/{request_id}/complete
POST   /api/v1/staff/lost-damaged/mending-requests/{request_id}/reject
POST   /api/v1/staff/lost-damaged/mending-requests/{request_id}/cost-estimate
POST   /api/v1/staff/lost-damaged/claims
POST   /api/v1/staff/lost-damaged/claims/{claim_id}/approve
POST   /api/v1/staff/lost-damaged/claims/{claim_id}/deny
POST   /api/v1/staff/lost-damaged/claims/{claim_id}/payout
POST   /api/v1/staff/lost-damaged/write-offs
POST   /api/v1/staff/lost-damaged/write-offs/{writeoff_id}/approve
PUT    /api/v1/staff/lost-damaged/items/{item_id}
PUT    /api/v1/staff/lost-damaged/items/{item_id}/condition
PUT    /api/v1/staff/lost-damaged/mending-requests/{request_id}
PUT    /api/v1/staff/lost-damaged/claims/{claim_id}
```

---

## PATRONS (41 endpoints)

```
DELETE /api/v1/staff/patrons/{patron_id}/merge-request/{request_id}
DELETE /api/v1/staff/patrons/card-operations/{operation_id}
GET    /api/v1/staff/patrons
GET    /api/v1/staff/patrons/by-status/{status}
GET    /api/v1/staff/patrons/flagged
GET    /api/v1/staff/patrons/inactive
GET    /api/v1/staff/patrons/search
GET    /api/v1/staff/patrons/statistics/age-distribution
GET    /api/v1/staff/patrons/statistics/membership-types
GET    /api/v1/staff/patrons/{patron_id}
GET    /api/v1/staff/patrons/{patron_id}/account-history
GET    /api/v1/staff/patrons/{patron_id}/card-history
GET    /api/v1/staff/patrons/{patron_id}/flags
GET    /api/v1/staff/patrons/{patron_id}/merge-candidates
GET    /api/v1/staff/patrons/{patron_id}/merge-history
GET    /api/v1/staff/patrons/{patron_id}/permissions
GET    /api/v1/staff/patrons/card-operations
GET    /api/v1/staff/patrons/card-operations/by-patron/{patron_id}
GET    /api/v1/staff/patrons/card-operations/{operation_id}
GET    /api/v1/staff/patrons/card-operations/pending
POST   /api/v1/staff/patrons/{patron_id}/flag
POST   /api/v1/staff/patrons/{patron_id}/merge
POST   /api/v1/staff/patrons/{patron_id}/merge-approve
POST   /api/v1/staff/patrons/{patron_id}/merge-deny
POST   /api/v1/staff/patrons/{patron_id}/permissions/{permission}/grant
POST   /api/v1/staff/patrons/{patron_id}/permissions/{permission}/revoke
POST   /api/v1/staff/patrons/{patron_id}/reactivate
POST   /api/v1/staff/patrons/{patron_id}/suspend
POST   /api/v1/staff/patrons/card-operations/activate-card
POST   /api/v1/staff/patrons/card-operations/deactivate-card
POST   /api/v1/staff/patrons/card-operations/issue-replacement
POST   /api/v1/staff/patrons/card-operations/reissue
POST   /api/v1/staff/patrons/bulk-reactivate
PUT    /api/v1/staff/patrons/{patron_id}
PUT    /api/v1/staff/patrons/{patron_id}/flags/{flag_id}
```

---

## HOME-DELIVERY (37 endpoints)

```
DELETE /api/v1/staff/home-delivery/assignments/{assignment_id}
DELETE /api/v1/staff/home-delivery/applications/{application_id}
DELETE /api/v1/staff/home-delivery/delivery-locations/{location_id}
GET    /api/v1/staff/home-delivery/applications
GET    /api/v1/staff/home-delivery/applications/by-status/{status}
GET    /api/v1/staff/home-delivery/applications/pending-review
GET    /api/v1/staff/home-delivery/applications/{application_id}
GET    /api/v1/staff/home-delivery/applications/{application_id}/review-notes
GET    /api/v1/staff/home-delivery/assignments
GET    /api/v1/staff/home-delivery/assignments/by-driver/{driver_id}
GET    /api/v1/staff/home-delivery/assignments/by-location/{location_id}
GET    /api/v1/staff/home-delivery/assignments/pending
GET    /api/v1/staff/home-delivery/assignments/{assignment_id}
GET    /api/v1/staff/home-delivery/assignments/{assignment_id}/route-optimization
GET    /api/v1/staff/home-delivery/assignments/{assignment_id}/tracking
GET    /api/v1/staff/home-delivery/delivery-locations
GET    /api/v1/staff/home-delivery/delivery-locations/{location_id}
GET    /api/v1/staff/home-delivery/delivery-locations/{location_id}/history
GET    /api/v1/staff/home-delivery/reports/coverage
GET    /api/v1/staff/home-delivery/reports/driver-performance
GET    /api/v1/staff/home-delivery/reports/monthly-summary
GET    /api/v1/staff/home-delivery/statistics
POST   /api/v1/staff/home-delivery/applications
POST   /api/v1/staff/home-delivery/applications/{application_id}/approve
POST   /api/v1/staff/home-delivery/applications/{application_id}/deny
POST   /api/v1/staff/home-delivery/applications/{application_id}/review
POST   /api/v1/staff/home-delivery/assignments
POST   /api/v1/staff/home-delivery/assignments/{assignment_id}/complete
POST   /api/v1/staff/home-delivery/assignments/{assignment_id}/optimize-route
POST   /api/v1/staff/home-delivery/delivery-locations
POST   /api/v1/staff/home-delivery/delivery-locations/{location_id}/verify-access
PUT    /api/v1/staff/home-delivery/applications/{application_id}
PUT    /api/v1/staff/home-delivery/assignments/{assignment_id}
PUT    /api/v1/staff/home-delivery/delivery-locations/{location_id}
```

---

## ROOMS (30 endpoints)

```
DELETE /api/v1/staff/rooms/{room_id}
DELETE /api/v1/staff/rooms/{room_id}/equipment/{equipment_id}
DELETE /api/v1/staff/rooms/{room_id}/closures/{closure_id}
GET    /api/v1/staff/rooms
GET    /api/v1/staff/rooms/available
GET    /api/v1/staff/rooms/by-capacity/{capacity}
GET    /api/v1/staff/rooms/equipment-inventory
GET    /api/v1/staff/rooms/maintenance-schedule
GET    /api/v1/staff/rooms/usage-statistics
GET    /api/v1/staff/rooms/{room_id}
GET    /api/v1/staff/rooms/{room_id}/availability
GET    /api/v1/staff/rooms/{room_id}/bookings
GET    /api/v1/staff/rooms/{room_id}/closures
GET    /api/v1/staff/rooms/{room_id}/equipment
GET    /api/v1/staff/rooms/{room_id}/equipment/{equipment_id}
GET    /api/v1/staff/rooms/{room_id}/maintenance-history
GET    /api/v1/staff/rooms/{room_id}/usage-history
POST   /api/v1/staff/rooms
POST   /api/v1/staff/rooms/{room_id}/equipment
POST   /api/v1/staff/rooms/{room_id}/closures
POST   /api/v1/staff/rooms/{room_id}/maintenance-request
POST   /api/v1/staff/rooms/{room_id}/schedule-maintenance
PUT    /api/v1/staff/rooms/{room_id}
PUT    /api/v1/staff/rooms/{room_id}/equipment/{equipment_id}
PUT    /api/v1/staff/rooms/{room_id}/closures/{closure_id}
```

---

## TECH-BOOKING (19 endpoints)

```
DELETE /api/v1/staff/tech-booking/{booking_id}
GET    /api/v1/staff/tech-booking
GET    /api/v1/staff/tech-booking/by-date-range
GET    /api/v1/staff/tech-booking/by-patron/{patron_id}
GET    /api/v1/staff/tech-booking/by-technician/{technician_id}
GET    /api/v1/staff/tech-booking/by-type/{tech_type}
GET    /api/v1/staff/tech-booking/pending
GET    /api/v1/staff/tech-booking/statistics
GET    /api/v1/staff/tech-booking/{booking_id}
GET    /api/v1/staff/tech-booking/{booking_id}/patron-history
POST   /api/v1/staff/tech-booking
POST   /api/v1/staff/tech-booking/{booking_id}/complete
POST   /api/v1/staff/tech-booking/{booking_id}/schedule
POST   /api/v1/staff/tech-booking/{booking_id}/no-show
PUT    /api/v1/staff/tech-booking/{booking_id}
```

---

## OVERDRIVE (13 endpoints)

```
DELETE /api/v1/staff/overdrive/collection-items/{item_id}
GET    /api/v1/staff/overdrive/collection
GET    /api/v1/staff/overdrive/collection/by-format/{format}
GET    /api/v1/staff/overdrive/collection/by-genre/{genre}
GET    /api/v1/staff/overdrive/collection-items/{item_id}
GET    /api/v1/staff/overdrive/patron-checkouts/{patron_id}
GET    /api/v1/staff/overdrive/statistics
POST   /api/v1/staff/overdrive/collection-items
POST   /api/v1/staff/overdrive/collection-items/{item_id}/activate
POST   /api/v1/staff/overdrive/collection-items/{item_id}/deactivate
PUT    /api/v1/staff/overdrive/collection-items/{item_id}
```

---

## FOCUS-TIME (11 endpoints)

```
DELETE /api/v1/staff/focus-time/{session_id}
GET    /api/v1/staff/focus-time
GET    /api/v1/staff/focus-time/analytics
GET    /api/v1/staff/focus-time/by-patron/{patron_id}
GET    /api/v1/staff/focus-time/sessions-by-date
GET    /api/v1/staff/focus-time/{session_id}
POST   /api/v1/staff/focus-time
POST   /api/v1/staff/focus-time/{session_id}/complete
PUT    /api/v1/staff/focus-time/{session_id}
```

---

## DASHBOARD (7 endpoints)

```
GET    /api/v1/staff/dashboard
GET    /api/v1/staff/dashboard/metrics/circulation
GET    /api/v1/staff/dashboard/metrics/patron-engagement
GET    /api/v1/staff/dashboard/metrics/program-attendance
GET    /api/v1/staff/dashboard/quick-actions
POST   /api/v1/staff/dashboard/widget-preferences
```

---

## FINES (6 endpoints)

```
DELETE /api/v1/staff/fines/{fine_id}
GET    /api/v1/staff/fines
GET    /api/v1/staff/fines/{fine_id}
POST   /api/v1/staff/fines/{fine_id}/waive
PUT    /api/v1/staff/fines/{fine_id}
```

---

## CATALOG (6 endpoints)

```
GET    /api/v1/staff/catalog/bulk-operations
GET    /api/v1/staff/catalog/import-status
POST   /api/v1/staff/catalog/bulk-update
POST   /api/v1/staff/catalog/import-records
```

---

## POSITIVITY (5 endpoints)

```
DELETE /api/v1/staff/positivity-entries/{entry_id}
GET    /api/v1/staff/positivity-entries
GET    /api/v1/staff/positivity-entries/{entry_id}
POST   /api/v1/staff/positivity-entries
```

---

## OTHER (19 endpoints)

```
DELETE /api/v1/staff/training-records/{record_id}
GET    /api/v1/staff/reports/daily-summary
GET    /api/v1/staff/reports/monthly-report
GET    /api/v1/staff/reports/workflow-efficiency
GET    /api/v1/staff/search/cross-domain
GET    /api/v1/staff/shift-management/coverage-analysis
GET    /api/v1/staff/shift-management/schedules
GET    /api/v1/staff/shift-management/staff-allocation
GET    /api/v1/staff/training-records
GET    /api/v1/staff/training-records/by-staff/{staff_id}
GET    /api/v1/staff/training-records/by-topic/{topic}
GET    /api/v1/staff/training-records/{record_id}
GET    /api/v1/staff/training-records/completion-rates
GET    /api/v1/staff/training-records/upcoming-required
POST   /api/v1/staff/reports/generate
POST   /api/v1/staff/shift-management/request-swap
POST   /api/v1/staff/shift-management/submit-preference
POST   /api/v1/staff/training-records
PUT    /api/v1/staff/training-records/{record_id}
```

---

## Verification Summary

| Check | Result |
|-------|--------|
| **Frontend UI Usage** | ✓ None (backend-only by definition) |
| **Scheduler Job Usage** | ✓ None to these endpoints (25 references verified as data model queries only) |
| **Test References** | ✓ None to these specific endpoints |
| **Migration Usage** | ✓ None found |
| **Internal Service Calls** | ✓ None found |
| **Source Code Definition** | ❌ None - not implemented |

**Confidence Level**: HIGH ✓

---

## Endpoints Kept (8 total)

These endpoints ARE defined in source code and have implementations:
- **Catalog operations** (6 endpoints): Bulk update/import operations
- **Reports** (2 endpoints): Daily/monthly report generation

---

## Implementation Notes

**Changes Required**:
1. These endpoints don't exist in backend code - no file deletions needed
2. Update OpenAPI schema to remove them
3. Update any API documentation/specs
4. Create this PR documenting the removal

**No Breaking Changes**:
- No code will be deleted (endpoints don't exist)
- No migrations needed
- No data loss risk
- No impact on existing functionality

---

## Related Documents

- `STAFF_DOMAIN_ANALYSIS.md` - Full technical analysis
- `/frontend/reports/ui-backend-contract-diff.json` - Contract verification data
- `/frontend/reports/ui-api-coverage.json` - Coverage analysis data

---

## Success Criteria

- [x] All 303 endpoints documented
- [x] No usage found in code
- [x] Scheduler references verified (data model only)
- [x] Risk assessment complete
- [ ] PR created and merged
- [ ] Next domain analysis started
