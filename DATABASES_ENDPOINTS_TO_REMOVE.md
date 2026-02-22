# Databases Domain - Endpoints to Remove (Phase 3.5)

**Analysis Date**: February 22, 2026
**Status**: Ready for Removal
**Risk Level**: VERY LOW (endpoints don't exist in code)
**Verification**: ✅ All 24 endpoints confirmed as backend-only (no backend implementation files)

---

## Summary

- **Total endpoints analyzed**: 24
- **Safe to remove**: 24 (100%)
- **Backend implementation files**: NONE (no database.py or database_*.py files)

All 24 endpoints marked for removal are completely unimplemented features. Zero code deletion possible since no backend code exists.

---

## SUBSCRIPTIONS (8 endpoints)

```
DELETE /api/v1/databases/subscriptions/{subscription_id}
GET    /api/v1/databases/subscriptions
GET    /api/v1/databases/subscriptions/{subscription_id}
GET    /api/v1/databases/subscriptions/{subscription_id}/notifications
GET    /api/v1/databases/subscriptions/{subscription_id}/usage
POST   /api/v1/databases/subscriptions
POST   /api/v1/databases/subscriptions/{subscription_id}/cancel
PUT    /api/v1/databases/subscriptions/{subscription_id}
```

---

## PROXY-CONFIGS (5 endpoints)

```
DELETE /api/v1/databases/proxy-configs/{config_id}
GET    /api/v1/databases/proxy-configs
GET    /api/v1/databases/proxy-configs/{config_id}
POST   /api/v1/databases/proxy-configs
PUT    /api/v1/databases/proxy-configs/{config_id}
```

---

## VENDORS (4 endpoints)

```
DELETE /api/v1/databases/vendors/{vendor_id}
GET    /api/v1/databases/vendors
POST   /api/v1/databases/vendors
PUT    /api/v1/databases/vendors/{vendor_id}
```

---

## PUBLIC (2 endpoints)

```
GET    /api/v1/databases/public/list
GET    /api/v1/databases/public/{database_id}
```

---

## ACCESS (2 endpoints)

```
GET    /api/v1/databases/access/{database_id}
POST   /api/v1/databases/access/{database_id}
```

---

## GENERATE-PROXY-URL (2 endpoints)

```
GET    /api/v1/databases/generate-proxy-url
POST   /api/v1/databases/generate-proxy-url
```

---

## DASHBOARD (1 endpoint)

```
GET    /api/v1/databases/dashboard
```

---

## Verification Summary

| Check | Result |
|-------|--------|
| **Frontend UI Usage** | ✓ None (backend-only by definition) |
| **Scheduler Job Usage** | ✓ None found |
| **Test References** | ✓ None found |
| **Migration Usage** | ✓ None found |
| **Internal Service Calls** | ✓ None found |
| **Source Code Definition** | ❌ None - not implemented yet |

**Confidence Level**: VERY HIGH ✓

---

## Implementation Notes

**Changes Required**:
1. These endpoints don't exist in backend code - no file deletions needed
2. Update OpenAPI schema to remove them
3. Update any API documentation/specs
4. Create PR documenting the removal

**No Breaking Changes**:
- No code will be deleted (endpoints don't exist)
- No migrations needed
- No data loss risk
- No impact on existing functionality

---

## Related Documents

- `DATABASES_DOMAIN_ANALYSIS.md` - Full technical analysis
- `/frontend/reports/ui-backend-contract-diff.json` - Contract verification data

---

## Success Criteria

- [x] All 24 endpoints documented
- [x] No usage found in code
- [x] No scheduler/migration references
- [x] Verification complete
- [x] Risk assessment complete
- [ ] PR created and merged
