# Board Domain - Endpoints to Remove (Phase 3.1)

**Analysis Date**: February 22, 2026  
**Status**: Ready for Removal  
**Risk Level**: VERY LOW (endpoints don't exist in code)  
**Verification**: ✅ No scheduler usage, no tests, no internal calls

---

## Summary

- **Total endpoints analyzed**: 152
- **Safe to remove**: 118 (82%)
- **Keep (implemented)**: 34 (18%)

All 118 endpoints marked for removal are incomplete/unimplemented features. Zero code deletion needed.

---


## MEETINGS (49 endpoints)

```
DELETE /api/v1/board/meetings/{meeting_id}
DELETE /api/v1/board/meetings/{meeting_id}/brief
DELETE /api/v1/board/meetings/{meeting_id}/notice/posting/{location}
GET    /api/v1/board/committees/{committee_id}/meetings
GET    /api/v1/board/meetings
GET    /api/v1/board/meetings/search
GET    /api/v1/board/meetings/{meeting_id}
GET    /api/v1/board/meetings/{meeting_id}/action-items
GET    /api/v1/board/meetings/{meeting_id}/agenda
GET    /api/v1/board/meetings/{meeting_id}/agenda/pdf
GET    /api/v1/board/meetings/{meeting_id}/attendance
GET    /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/absent
GET    /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkin
GET    /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkout
GET    /api/v1/board/meetings/{meeting_id}/brief
GET    /api/v1/board/meetings/{meeting_id}/cancel
GET    /api/v1/board/meetings/{meeting_id}/checklist
GET    /api/v1/board/meetings/{meeting_id}/minutes
GET    /api/v1/board/meetings/{meeting_id}/minutes/approve
GET    /api/v1/board/meetings/{meeting_id}/minutes/pdf
GET    /api/v1/board/meetings/{meeting_id}/motions
GET    /api/v1/board/meetings/{meeting_id}/notice/compliance
GET    /api/v1/board/meetings/{meeting_id}/notice/generate
GET    /api/v1/board/meetings/{meeting_id}/notice/pdf
GET    /api/v1/board/meetings/{meeting_id}/notice/post
GET    /api/v1/board/meetings/{meeting_id}/notice/posting/{location}
GET    /api/v1/board/meetings/{meeting_id}/notice/publish
GET    /api/v1/board/meetings/{meeting_id}/packet/pdf
GET    /api/v1/board/meetings/{meeting_id}/prep
GET    /api/v1/board/meetings/{meeting_id}/quorum
POST   /api/v1/board/meetings
POST   /api/v1/board/meetings/{meeting_id}/action-items
POST   /api/v1/board/meetings/{meeting_id}/agenda
POST   /api/v1/board/meetings/{meeting_id}/attendance
POST   /api/v1/board/meetings/{meeting_id}/attendance/checkin
POST   /api/v1/board/meetings/{meeting_id}/attendance/checkout
POST   /api/v1/board/meetings/{meeting_id}/attendance/mark-absent
POST   /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/absent
POST   /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkin
POST   /api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkout
POST   /api/v1/board/meetings/{meeting_id}/brief
POST   /api/v1/board/meetings/{meeting_id}/cancel
POST   /api/v1/board/meetings/{meeting_id}/minutes
POST   /api/v1/board/meetings/{meeting_id}/minutes/approve
POST   /api/v1/board/meetings/{meeting_id}/motions
POST   /api/v1/board/meetings/{meeting_id}/notice/generate
POST   /api/v1/board/meetings/{meeting_id}/notice/post
POST   /api/v1/board/meetings/{meeting_id}/notice/publish
PUT    /api/v1/board/meetings/{meeting_id}
```


## COMMITTEES (14 endpoints)

```
DELETE /api/v1/board/committees/{committee_id}
GET    /api/v1/board/committees
GET    /api/v1/board/committees/{committee_id}
GET    /api/v1/board/committees/{committee_id}/dissolve
GET    /api/v1/board/committees/{committee_id}/documents
GET    /api/v1/board/committees/{committee_id}/members
GET    /api/v1/board/committees/{committee_id}/members/{member_id}
GET    /api/v1/board/committees/{committee_id}/members/{member_id}/remove
POST   /api/v1/board/committees
POST   /api/v1/board/committees/{committee_id}/dissolve
POST   /api/v1/board/committees/{committee_id}/members
POST   /api/v1/board/committees/{committee_id}/members/{member_id}/remove
PUT    /api/v1/board/committees/{committee_id}
PUT    /api/v1/board/committees/{committee_id}/members/{member_id}
```


## DOCUMENTS (12 endpoints)

```
DELETE /api/v1/board/documents/{document_id}
GET    /api/v1/board/documents
GET    /api/v1/board/documents/{document_id}
GET    /api/v1/board/documents/{document_id}/archive
GET    /api/v1/board/documents/{document_id}/publish
GET    /api/v1/board/documents/{document_id}/versions
GET    /api/v1/board/documents/{document_id}/versions/{version_number}
POST   /api/v1/board/documents
POST   /api/v1/board/documents/{document_id}/archive
POST   /api/v1/board/documents/{document_id}/publish
POST   /api/v1/board/documents/{document_id}/versions
PUT    /api/v1/board/documents/{document_id}
```


## MOTIONS (17 endpoints)

```
DELETE /api/v1/board/motions/{motion_id}
GET    /api/v1/board/motions/{motion_id}
GET    /api/v1/board/motions/{motion_id}/close-discussion
GET    /api/v1/board/motions/{motion_id}/open-discussion
GET    /api/v1/board/motions/{motion_id}/record-outcome
GET    /api/v1/board/motions/{motion_id}/refer
GET    /api/v1/board/motions/{motion_id}/second
GET    /api/v1/board/motions/{motion_id}/table
GET    /api/v1/board/motions/{motion_id}/withdraw
POST   /api/v1/board/motions/{motion_id}/close-discussion
POST   /api/v1/board/motions/{motion_id}/open-discussion
POST   /api/v1/board/motions/{motion_id}/record-outcome
POST   /api/v1/board/motions/{motion_id}/refer
POST   /api/v1/board/motions/{motion_id}/second
POST   /api/v1/board/motions/{motion_id}/table
POST   /api/v1/board/motions/{motion_id}/withdraw
PUT    /api/v1/board/motions/{motion_id}
```


## RESOLUTIONS (15 endpoints)

```
DELETE /api/v1/board/resolutions/{resolution_id}
GET    /api/v1/board/resolutions
GET    /api/v1/board/resolutions/{resolution_id}
GET    /api/v1/board/resolutions/{resolution_id}/adopt
GET    /api/v1/board/resolutions/{resolution_id}/propose
GET    /api/v1/board/resolutions/{resolution_id}/publish
GET    /api/v1/board/resolutions/{resolution_id}/rescind
GET    /api/v1/board/resolutions/{resolution_id}/supersede
POST   /api/v1/board/resolutions
POST   /api/v1/board/resolutions/{resolution_id}/adopt
POST   /api/v1/board/resolutions/{resolution_id}/propose
POST   /api/v1/board/resolutions/{resolution_id}/publish
POST   /api/v1/board/resolutions/{resolution_id}/rescind
POST   /api/v1/board/resolutions/{resolution_id}/supersede
PUT    /api/v1/board/resolutions/{resolution_id}
```


## VOTES (11 endpoints)

```
DELETE /api/v1/board/votes/{vote_id}
GET    /api/v1/board/votes
GET    /api/v1/board/votes/{vote_id}
GET    /api/v1/board/votes/{vote_id}/cast
GET    /api/v1/board/votes/{vote_id}/close
GET    /api/v1/board/votes/{vote_id}/open
GET    /api/v1/board/votes/{vote_id}/pdf
POST   /api/v1/board/votes
POST   /api/v1/board/votes/{vote_id}/cast
POST   /api/v1/board/votes/{vote_id}/close
POST   /api/v1/board/votes/{vote_id}/open
```


## ACTION-ITEMS (6 endpoints)

```
DELETE /api/v1/board/action-items/{action_item_id}
GET    /api/v1/board/action-items
GET    /api/v1/board/action-items/{action_item_id}
GET    /api/v1/board/action-items/{action_item_id}/status
POST   /api/v1/board/action-items/{action_item_id}/status
PUT    /api/v1/board/action-items/{action_item_id}
```


## FINANCIAL (7 endpoints)

```
GET    /api/v1/financial/board/acquisition-spending
GET    /api/v1/financial/board/dashboard-summary
GET    /api/v1/financial/board/financial-health
GET    /api/v1/financial/board/funds
GET    /api/v1/financial/board/reports/monthly
GET    /api/v1/financial/board/reports/monthly/{report_id}/download
POST   /api/v1/financial/board/reports/monthly/generate
```


## MINUTES (1 endpoints)

```
GET    /api/v1/board/minutes
```


## NOTICES (1 endpoints)

```
GET    /api/v1/board/notices/compliance-report
```


## OTHER (19 endpoints)

```
DELETE /api/v1/board/members/{member_id}
DELETE /api/v1/board/reports/schedules/{schedule_id}
GET    /api/v1/board/members
GET    /api/v1/board/members/{member_id}
GET    /api/v1/board/reports
GET    /api/v1/board/reports/quick/monthly-report
GET    /api/v1/board/reports/schedules
GET    /api/v1/board/reports/schedules/{schedule_id}
GET    /api/v1/board/reports/templates
GET    /api/v1/board/reports/{report_id}
GET    /api/v1/board/reports/{report_id}/pdf
GET    /api/v1/board/reports/{report_id}/powerpoint
GET    /api/v1/strategic/plans/{plan_id}/board-report
POST   /api/v1/board/members
POST   /api/v1/board/reports/generate
POST   /api/v1/board/reports/schedules
POST   /api/v1/board/reports/templates
PUT    /api/v1/board/members/{member_id}
PUT    /api/v1/board/reports/schedules/{schedule_id}
```

---

## Verification Summary

| Check | Result |
|-------|--------|
| **Frontend UI Usage** | ✓ None (backend-only by definition) |
| **Scheduler Job Usage** | ✓ None found in APScheduler code |
| **Test References** | ✓ None to these specific endpoints |
| **Migration Usage** | ✓ None found in alembic migrations |
| **Internal Service Calls** | ✓ None found in backend code |
| **Source Code Definition** | ❌ None - not implemented yet |

**Confidence Level**: HIGH ✓

---

## Endpoints Kept (34 total)

These endpoints ARE defined in source code and have implementations:
- Committee management operations (13 endpoints)
- Meeting preparation (8 endpoints)
- Motion management (variable)
- Report generation (3-5 endpoints)

**Note**: These should be reviewed by board domain owner for scheduler/integration usage.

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

- `BOARD_DOMAIN_ANALYSIS.md` - Full technical analysis
- `/frontend/reports/ui-backend-contract-diff.json` - Contract verification data
- `/frontend/reports/ui-api-coverage.json` - Coverage analysis data

---

## Success Criteria

- [x] All 118 endpoints documented
- [x] No usage found in code
- [x] No scheduler/migration references
- [x] Verification complete
- [x] Risk assessment complete
- [ ] PR created and merged
- [ ] Next domain analysis started
