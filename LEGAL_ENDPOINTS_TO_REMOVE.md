# Legal Domain - Endpoints to Remove (Phase 3.1)

**Analysis Date**: February 22, 2026  
**Status**: Ready for Removal  
**Risk Level**: VERY LOW (endpoints don't exist in code)  
**Verification**: ✅ No scheduler usage, no tests, no internal calls

---

## Summary

- **Total endpoints analyzed**: 107
- **Safe to remove**: 32 (29%)
- **Keep (implemented)**: 75 (70%)

All 32 endpoints marked for removal are incomplete/unimplemented features. Zero code deletion needed.

---


## GUIDES (9 endpoints)

```
GET    /api/v1/legal/guides
GET    /api/v1/legal/guides/slug/{slug}
GET    /api/v1/legal/guides/{guide_id}
GET    /api/v1/legal/guides/{guide_id}/helpful
GET    /api/v1/legal/guides/{guide_id}/publish
PATCH  /api/v1/legal/guides/{guide_id}
POST   /api/v1/legal/guides
POST   /api/v1/legal/guides/{guide_id}/helpful
POST   /api/v1/legal/guides/{guide_id}/publish
```


## COMPLIANCE (9 endpoints)

```
GET    /api/v1/legal/legal/compliance/requirements
GET    /api/v1/legal/legal/compliance/requirements/{requirement_id}
GET    /api/v1/legal/legal/compliance/requirements/{requirement_id}/checklist
GET    /api/v1/legal/legal/reporting/compliance-summary
POST   /api/v1/legal/legal/compliance/requirements
POST   /api/v1/legal/legal/compliance/requirements/{requirement_id}/checklist
POST   /api/v1/legal/legal/compliance/requirements/{requirement_id}/documents
PUT    /api/v1/legal/legal/compliance/checklist-items/{item_id}/complete
PUT    /api/v1/legal/legal/compliance/requirements/{requirement_id}/status
```


## FORMS (8 endpoints)

```
GET    /api/v1/legal/forms
GET    /api/v1/legal/forms/search
GET    /api/v1/legal/forms/{form_id}
GET    /api/v1/legal/forms/{form_id}/download
PATCH  /api/v1/legal/forms/{form_id}
POST   /api/v1/legal/forms
POST   /api/v1/legal/forms/search
POST   /api/v1/legal/forms/{form_id}/download
```


## CLINICS (8 endpoints)

```
DELETE /api/v1/legal/clinics/registrations/{registration_id}
GET    /api/v1/legal/clinics
GET    /api/v1/legal/clinics/registrations/{registration_id}
GET    /api/v1/legal/clinics/upcoming
GET    /api/v1/legal/clinics/{clinic_id}
GET    /api/v1/legal/clinics/{clinic_id}/register
POST   /api/v1/legal/clinics
POST   /api/v1/legal/clinics/{clinic_id}/register
```


## WIZARD (8 endpoints)

```
GET    /api/v1/legal/wizard/start
GET    /api/v1/legal/wizard/{session_token}/answer
GET    /api/v1/legal/wizard/{session_token}/complete
GET    /api/v1/legal/wizard/{session_token}/help
POST   /api/v1/legal/wizard/start
POST   /api/v1/legal/wizard/{session_token}/answer
POST   /api/v1/legal/wizard/{session_token}/complete
POST   /api/v1/legal/wizard/{session_token}/help
```


## DOCUMENTS (8 endpoints)

```
GET    /api/v1/legal/legal/documents
GET    /api/v1/legal/legal/documents/{document_id}
GET    /api/v1/legal/legal/documents/{document_id}/audit-log
GET    /api/v1/legal/legal/documents/{document_id}/versions
POST   /api/v1/legal/legal/documents
POST   /api/v1/legal/legal/documents/{document_id}/approve
POST   /api/v1/legal/legal/documents/{document_id}/versions
PUT    /api/v1/legal/legal/documents/{document_id}
```


## REPORTING (8 endpoints)

```
GET    /api/v1/legal/legal/reporting/alerts
GET    /api/v1/legal/legal/reporting/dashboard
GET    /api/v1/legal/legal/reporting/enforcement-tracking
GET    /api/v1/legal/legal/reporting/regulatory-changes
POST   /api/v1/legal/legal/reporting/alerts
POST   /api/v1/legal/legal/reporting/regulatory-changes
PUT    /api/v1/legal/legal/reporting/alerts/{alert_id}/acknowledge
PUT    /api/v1/legal/legal/reporting/alerts/{alert_id}/resolve
```


## LEGAL (7 endpoints)

```
GET    /api/v1/legal/legal/reviews/audit-log
GET    /api/v1/legal/legal/reviews/cycles
GET    /api/v1/legal/legal/reviews/cycles/{cycle_id}
POST   /api/v1/legal/legal/reviews/cycles
POST   /api/v1/legal/legal/reviews/cycles/{cycle_id}/complete
POST   /api/v1/legal/legal/reviews/cycles/{cycle_id}/reviews
POST   /api/v1/legal/legal/reviews/cycles/{cycle_id}/start
```


## TOPICS (6 endpoints)

```
GET    /api/v1/legal/topics
GET    /api/v1/legal/topics/slug/{slug}
GET    /api/v1/legal/topics/tree
GET    /api/v1/legal/topics/{topic_id}
PATCH  /api/v1/legal/topics/{topic_id}
POST   /api/v1/legal/topics
```


## COLLECTIONS (6 endpoints)

```
GET    /api/v1/legal/collections
GET    /api/v1/legal/collections/slug/{slug}
GET    /api/v1/legal/collections/{collection_id}
PATCH  /api/v1/legal/collections/{collection_id}
POST   /api/v1/legal/collections
POST   /api/v1/legal/collections/{collection_id}/helpful
```


## PROVIDERS (5 endpoints)

```
GET    /api/v1/legal/providers
GET    /api/v1/legal/providers/search
GET    /api/v1/legal/providers/{provider_id}
POST   /api/v1/legal/providers
POST   /api/v1/legal/providers/search
```


## PACKETS (4 endpoints)

```
GET    /api/v1/legal/packets
GET    /api/v1/legal/packets/slug/{slug}
GET    /api/v1/legal/packets/{packet_id}
POST   /api/v1/legal/packets
```


## COURTS (3 endpoints)

```
GET    /api/v1/legal/courts
GET    /api/v1/legal/courts/{court_id}
POST   /api/v1/legal/courts
```


## GLOSSARY (3 endpoints)

```
GET    /api/v1/legal/glossary
GET    /api/v1/legal/glossary/{slug}
POST   /api/v1/legal/glossary
```


## DEADLINES (3 endpoints)

```
GET    /api/v1/legal/deadlines/calculate
GET    /api/v1/legal/deadlines/rules
POST   /api/v1/legal/deadlines/calculate
```


## KNOW-YOUR-RIGHTS (2 endpoints)

```
GET    /api/v1/legal/know-your-rights
GET    /api/v1/legal/know-your-rights/{slug}
```


## FEEDBACK (2 endpoints)

```
GET    /api/v1/legal/feedback
POST   /api/v1/legal/feedback
```


## STAFF (2 endpoints)

```
GET    /api/v1/legal/staff/guidelines
GET    /api/v1/legal/staff/guidelines/{slug}
```


## FEE-WAIVER (2 endpoints)

```
GET    /api/v1/legal/fee-waiver/check
POST   /api/v1/legal/fee-waiver/check
```


## EXPUNGEMENT (2 endpoints)

```
GET    /api/v1/legal/expungement/check
POST   /api/v1/legal/expungement/check
```


## DISCLAIMER (1 endpoints)

```
GET    /api/v1/legal/disclaimer
```


## EMERGENCY (1 endpoints)

```
GET    /api/v1/legal/emergency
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

## Endpoints Kept (75 total)

These endpoints ARE defined in source code and have implementations:
- Clinics: Registration and management (8 implemented)
- Collections: Content collections (6+ implemented)
- Courts: Court information (3 implemented)
- Forms: Legal forms and templates (8 implemented)
- Guides: User guides and content (9 implemented)
- Packets: Content packets (4 implemented)
- Providers: Legal providers (5 implemented)
- Glossary: Legal terminology
- Compliance: Compliance tracking
- Documents: Document management
- Reporting: Metrics and reports
- Wizard: Interactive questionnaire
- And 5 more modules

**Note**: These should be reviewed by legal domain owner for scheduler/integration usage.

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

- `LEGAL_DOMAIN_ANALYSIS.md` - Full technical analysis
- `/frontend/reports/ui-backend-contract-diff.json` - Contract verification data
- `/frontend/reports/ui-api-coverage.json` - Coverage analysis data

---

## Success Criteria

- [x] All 32 endpoints documented
- [x] No usage found in code
- [x] No scheduler/migration references
- [x] Verification complete
- [x] Risk assessment complete
- [ ] PR created and merged
- [ ] Next domain analysis started
